

"use client";

import React, { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/skeleton';
import { InventoryProvider } from "@/contexts/inventory-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { PlusCircle, Search, ArrowLeftRight, Loader2, X, Info, Building, FileDown, Barcode, BadgeHelp, Save, HardHat } from "lucide-react";
import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import type { InventarioProductoData, RemisionData, SupplierData } from "@/lib/schema";
import { getUserProfile } from "@/lib/actions/users";
import { saveRemision } from '@/lib/actions/remisiones';
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/page-header';
import { regions } from '@/lib/regional-data';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  useReactTable,
  type SortingState,
  type ColumnFiltersState,
  type RowSelectionState,
  type VisibilityState,
} from '@tanstack/react-table';
import { DataTableColumnHeader } from "@/components/data-table-column-header";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DataTableViewOptions } from "@/components/ui/data-table-view-options";
import { findInventarioByIdentifier } from "@/lib/actions/inventory";
import { DatePicker } from "@/components/ui/date-picker";
import { useInventory } from '@/contexts/inventory-context';
import { AppShell } from '@/components/app-shell';


const BarcodeScanner = dynamic(
    () => import('@/components/barcode-scanner').then(mod => mod.BarcodeScanner),
    { ssr: false, loading: () => <div className="flex items-center justify-center h-48"><Loader2 className="h-8 w-8 animate-spin"/></div> }
);


interface TransferItem {
    productId: string;
    productName: string;
    productCode?: string;
    quantity: number;
    stockEnOrigen: number;
}

function NewTransferDialogContent({ onClose }: { onClose: () => void }) {
    const { products, addStockMovement, loading } = useInventory();
    const { toast } = useToast();
    const router = useRouter();

    const [transferItems, setTransferItems] = useState<TransferItem[]>([]);
    const [productSearchTerm, setProductSearchTerm] = useState('');
    const [sourceWarehouse, setSourceWarehouse] = useState('bodega_principal');
    const [destination, setDestination] = useState('');
    const [transferDate, setTransferDate] = useState<Date | undefined>(new Date());
    const [observaciones, setObservaciones] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [isSearching, setIsSearching] = useState(false);
    const [technicianName, setTechnicianName] = useState('');
    const [mainEquipmentSerial, setMainEquipmentSerial] = useState('');
    const [foundAssetId, setFoundAssetId] = useState<string | null>(null);

    const warehouseOptions = useMemo(() => {
        const baseWarehouses = [{ label: "Bodega Principal", value: "bodega_principal" }, { label: "Tienda e-lab", value: "bodega_elab" }];
        const regionalWarehouses = regions.filter(r => r.slug !== 'general').flatMap(region => region.subRegions ? region.subRegions.map(sub => ({ label: `Bodega ${sub.name}`, value: `bodega_${sub.slug}` })) : [{ label: `Bodega ${region.name}`, value: `bodega_${region.slug}` }]);
        return [...baseWarehouses, ...regionalWarehouses.sort((a, b) => a.label.localeCompare(b.label))];
    }, []);

    const handleAddProductToTransfer = (product: InventarioProductoData & { id: string }) => {
        const stockInSource = 0; // Simplified
        if (stockInSource <= 0) {
            toast({ title: 'Sin Stock', description: `No hay stock de este producto en la bodega de origen.`, variant: 'destructive' });
            return;
        }

        setTransferItems(prev => {
            const existingItem = prev.find(item => item.productId === product.id);
            if (existingItem) {
                toast({ title: 'Producto ya añadido', variant: 'default' });
                return prev;
            }
            return [...prev, {
                productId: product.id,
                productName: product.nombre || '',
                productCode: product.codigo,
                quantity: 1,
                stockEnOrigen: stockInSource
            }];
        });
    };

    const handleFinalize = async () => {
        if (!sourceWarehouse || !destination) {
            toast({ title: 'Información Incompleta', description: 'Debes seleccionar una bodega de origen y un destino.', variant: 'destructive' });
            return;
        }
        if (transferItems.length === 0) {
            toast({ title: 'Sin Productos', description: 'Agrega al menos un producto.', variant: 'destructive' });
            return;
        }
        setIsSaving(true);
        try {
            const sourceLabel = warehouseOptions.find(w => w.value === sourceWarehouse)?.label || sourceWarehouse;
            const isTransfer = warehouseOptions.some(w => w.value === destination);
            const destinationLabel = isTransfer ? (warehouseOptions.find(w => w.value === destination)?.label || destination) : destination;
            const fullReason = mainEquipmentSerial ? `para equipo con serial ${mainEquipmentSerial}. ${observaciones}` : observaciones;

            for (const item of transferItems) {
                // Common movement out from source
                await addStockMovement({
                    productId: item.productId, type: 'out', quantity: item.quantity, bodega: sourceWarehouse,
                    observaciones: isTransfer ? `Transferencia a ${destinationLabel}. ${observaciones}` : `Salida por mantenimiento para activo ${foundAssetId || mainEquipmentSerial}. ${fullReason}`,
                    date: (transferDate || new Date()).toISOString(), responsable: technicianName,
                    assetId: foundAssetId || undefined,
                });
                
                // If it's a transfer, create a corresponding movement in
                if (isTransfer) {
                    await addStockMovement({
                        productId: item.productId, type: 'in', quantity: item.quantity, bodega: destination,
                        observaciones: `Transferencia desde ${sourceLabel}. ${observaciones}`, date: (transferDate || new Date()).toISOString(), responsable: technicianName,
                    });
                }
            }

            toast({ title: "Movimiento Registrado", description: `Se ha registrado el movimiento de stock correctamente.` });
            
            // Generate Remision if it's a transfer OR a stock exit for maintenance
             const remisionData = {
              origen: sourceLabel,
              destino: destinationLabel,
              elementos: JSON.stringify(transferItems.map(item => ({
                  serial: item.productCode || item.productId, cantidad: item.quantity, descripcion: item.productName,
              }))),
              observaciones: `Movimiento de stock. ${fullReason}`,
              entregaNombre: technicianName,
            };
            const queryParams = new URLSearchParams(remisionData);
            router.push(`/remisiones?${queryParams.toString()}`);

            onClose();
        } catch (error: any) {
            toast({ title: "Error al registrar movimiento", description: error.message, variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    };
    
    const handleSearchMainEquipment = async () => {
        if (!mainEquipmentSerial) {
            toast({ title: 'Serial requerido', description: 'Por favor, ingresa el serial del equipo principal.', variant: 'destructive'});
            return;
        }
        setIsSearching(true);
        const equipment = await findInventarioByIdentifier(mainEquipmentSerial);
        setIsSearching(false);
        if (equipment) {
            toast({ title: 'Equipo Encontrado', description: `Asignado a: ${equipment.usuarioAsignado}`});
            setTechnicianName(equipment.usuarioAsignado || '');
            setFoundAssetId(equipment.id);
        } else {
            toast({ title: 'No Encontrado', description: 'No se encontró ningún equipo con ese serial en el inventario.', variant: 'destructive'});
            setFoundAssetId(null);
        }
    }

    const handleScan = (code: string) => {
        const product = products.find(p => p.codigo?.toLowerCase() === code.toLowerCase());
        if (product) {
            handleAddProductToTransfer(product);
            toast({title: "Producto Añadido", description: product.nombre});
        } else {
           setMainEquipmentSerial(code);
           toast({title: "Serial de Equipo Principal Escaneado", description: "Busca los repuestos a asociar."});
        }
        setIsScannerOpen(false);
    };

    const filteredProductsForSearch = useMemo(() => {
        const lowercasedFilter = productSearchTerm.toLowerCase();
        return products.filter(product =>
            (product.nombre || '').toLowerCase().includes(lowercasedFilter) ||
            (product.codigo || '').toLowerCase().includes(lowercasedFilter)
        );
    }, [products, productSearchTerm]);

    return (
        <>
            <DialogHeader className="bg-primary text-primary-foreground p-4 rounded-t-lg">
                <DialogTitle className="text-xl">Nueva Salida o Transferencia</DialogTitle>
                <DialogDescription className="text-primary-foreground/80 text-sm">Registra la salida de repuestos para mantenimiento o transfiérelos entre bodegas.</DialogDescription>
            </DialogHeader>
            <div className="flex-grow space-y-4 overflow-auto p-6">
                 <Card>
                    <CardHeader><CardTitle className="text-base">Información de Salida</CardTitle></CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
                       <div className="space-y-1"><Label className="text-xs">Bodega Origen</Label><Select value={sourceWarehouse} onValueChange={setSourceWarehouse}><SelectTrigger className="h-9"><SelectValue placeholder="Origen..." /></SelectTrigger><SelectContent>{warehouseOptions.map(w => <SelectItem key={`orig-${w.value}`} value={w.value}>{w.label}</SelectItem>)}</SelectContent></Select></div>
                       <div className="space-y-1"><Label className="text-xs">Destino</Label><Select value={destination} onValueChange={setDestination}><SelectTrigger className="h-9"><SelectValue placeholder="Destino..." /></SelectTrigger><SelectContent>{warehouseOptions.map(w => <SelectItem key={`dest-${w.value}`} value={w.value}>{w.label}</SelectItem>)}</SelectContent></Select></div>
                       <div className="space-y-1"><Label className="text-xs">Fecha</Label><DatePicker date={transferDate} setDate={setTransferDate} /></div>
                       <div className="space-y-1"><Label className="text-xs">Técnico/Responsable</Label><Input value={technicianName} onChange={e => setTechnicianName(e.target.value)} placeholder="Nombre del técnico" /></div>
                        <div className="space-y-1"><Label className="text-xs">Serial Equipo Principal (Opcional)</Label><div className="flex items-center gap-2"><Input value={mainEquipmentSerial} onChange={e => setMainEquipmentSerial(e.target.value)} placeholder="Para asociar repuesto" /><Button type="button" variant="outline" size="icon" onClick={handleSearchMainEquipment} disabled={isSearching}>{isSearching ? <Loader2 className="h-4 w-4 animate-spin"/> : <Search className="h-4 w-4"/>}</Button></div></div>
                       <div className="md:col-span-full space-y-1"><Label className="text-xs">Observaciones/Justificación</Label><Textarea value={observaciones} onChange={e => setObservaciones(e.target.value)} placeholder="Motivo del movimiento..." className="h-20"/></div>
                    </CardContent>
                </Card>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 h-full">
                   <Card className="h-full flex flex-col">
                        <CardHeader><CardTitle className="text-base">Buscar y Añadir Productos</CardTitle></CardHeader>
                        <CardContent className="flex-grow flex flex-col gap-2">
                           <div className="flex items-center gap-2"><div className="relative flex-grow"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input placeholder="Buscar producto o escanear serial" value={productSearchTerm} onChange={e => setProductSearchTerm(e.target.value)} className="pl-8 h-9" disabled={!sourceWarehouse} /></div>
                            <Button type="button" variant="outline" size="icon" className="h-9 w-9" onClick={() => setIsScannerOpen(true)}><BarcodeIcon className="h-4 w-4" /></Button></div>
                            <ScrollArea className="border rounded-md flex-grow"><div className="p-1">{!sourceWarehouse ? (<div className="p-8 text-center text-sm text-muted-foreground">Selecciona bodega origen.</div>) : loading ? (<div className="p-8 text-center text-sm text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin inline mr-2"/>Cargando...</div>) : filteredProductsForSearch.length > 0 ? (filteredProductsForSearch.map(p => (<div key={p.id} className="flex items-center justify-between p-2 hover:bg-muted/50 text-sm border-b cursor-pointer" onClick={() => handleAddProductToTransfer(p as InventarioProductoData & { id: string })}><div><p className="font-semibold">{p.nombre}</p><p className="text-xs text-muted-foreground">{p.codigo}</p></div><Badge variant={(p.stock || 0) > 0 ? "secondary" : "destructive"}>{(p.stock || 0)} en stock</Badge></div>))) : (<div className="p-4 text-center text-sm text-muted-foreground">No se encontraron productos.</div>)}</div></ScrollArea>
                        </CardContent>
                    </Card>
                    <Card className="h-full flex flex-col">
                        <CardHeader><CardTitle className="text-base">Productos a Mover</CardTitle><CardDescription className="text-xs">{transferItems.reduce((acc, item) => acc + item.quantity, 0)} ítem(s) en total.</CardDescription></CardHeader>
                        <CardContent className="flex-grow"><ScrollArea className="border rounded-md h-full"><Table><TableHeader><TableRow><TableHead>Producto</TableHead><TableHead className="w-24 text-center">Cant.</TableHead><TableHead className="w-8"></TableHead></TableRow></TableHeader><TableBody>{transferItems.length === 0 ? (<TableRow><TableCell colSpan={3} className="h-24 text-center text-sm text-muted-foreground">Agrega productos.</TableCell></TableRow>) : (transferItems.map((item, index) => (<TableRow key={item.productId}><TableCell className="font-medium text-xs py-1 align-top">{item.productName}</TableCell><TableCell className="text-center py-1 align-top"><Input type="number" min="1" max={item.stockEnOrigen} value={item.quantity} onChange={(e) => setTransferItems(prev => prev.map((pi, i) => i === index ? {...pi, quantity: Math.min(item.stockEnOrigen, parseInt(e.target.value, 10) || 1)} : pi))} className="h-8 text-center"/><span className="text-xs text-muted-foreground">/ {item.stockEnOrigen}</span></TableCell><TableCell className="py-1 align-top"><Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setTransferItems(p => p.filter((_, i) => i !== index))}><X className="h-4 w-4"/></Button></TableCell></TableRow>)))}</TableBody></Table></ScrollArea></CardContent>
                    </Card>
                </div>
            </div>
             <DialogFooter className="flex justify-end gap-2 p-4 border-t"><Button type="button" variant="outline" onClick={onClose}>Cancelar</Button><Button onClick={handleFinalize} disabled={isSaving}>{isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <ArrowLeftRight className="mr-2 h-4 w-4"/>}Confirmar y Registrar</Button></DialogFooter>
             <Dialog open={isScannerOpen} onOpenChange={setIsScannerOpen}><DialogContent><BarcodeScanner onScan={handleScan} /></DialogContent></Dialog>
        </>
    );
}

function TransferenciasPageComponent() {
    const { products, movements } = useInventory();
    const [isModalOpen, setIsModalOpen] = useState(false);
    
    const [sorting, setSorting] = useState<SortingState>([]);
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [globalFilter, setGlobalFilter] = useState('');
    const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

    const warehouseOptions = useMemo(() => {
      const baseWarehouses = [
        { label: "Bodega Principal", value: "bodega_principal" },
        { label: "Tienda e-lab", value: "bodega_elab" },
      ];
      const regionalWarehouses = regions.filter(r => r.slug !== 'general').flatMap(region => 
          region.subRegions 
            ? region.subRegions.map(sub => ({ label: `Bodega ${sub.name}`, value: `bodega_${sub.slug}` })) 
            : [{ label: `Bodega ${region.name}`, value: `bodega_${region.slug}` }]
        );
      return [...baseWarehouses, ...regionalWarehouses.sort((a,b) => a.label.localeCompare(b.label))];
    }, []);

    const transferMovements = useMemo(() => {
        const allMovements = movements || [];
        const combined = allMovements.map(m => {
            const isOut = m.type === 'out';
            const fromMatch = m.observaciones?.match(/desde (Bodega .*?)\\./);
            const toMatch = m.observaciones?.match(/a (Bodega .*?)\\./);
            const maintenanceMatch = m.observaciones?.match(/Salida por mantenimiento/);
            
            let bodegaOrigen = isOut ? m.bodega : 'N/A';
            let bodegaDestino = 'N/A';

            if (isOut) {
                if(toMatch) bodegaDestino = toMatch[1];
                else if(maintenanceMatch) bodegaDestino = "Mantenimiento";
            } else {
                if(fromMatch) bodegaOrigen = fromMatch[1];
                bodegaDestino = m.bodega || 'N/A';
            }


            return {
                ...m,
                productName: products.find(p => p.id === m.productId)?.nombre || 'Desconocido',
                bodegaOrigen,
                bodegaDestino,
            };
        });

        return combined.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [movements, products, warehouseOptions]);
    
     const columns: ColumnDef<typeof transferMovements[0]>[] = useMemo(() => [
        { accessorKey: 'date', header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha" />, cell: ({ row }) => format(new Date(row.original.date), 'dd/MM/yyyy HH:mm') },
        { accessorKey: 'productName', header: ({ column }) => <DataTableColumnHeader column={column} title="Producto" /> },
        { accessorKey: 'type', header: ({ column }) => <DataTableColumnHeader column={column} title="Tipo" />, cell: ({ row }) => <Badge variant={row.original.type === 'in' ? 'default' : 'secondary'} className={cn(row.original.type === 'in' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800')}>{row.original.type === 'in' ? 'Entrada' : 'Salida'}</Badge> },
        { accessorKey: 'bodegaOrigen', header: ({ column }) => <DataTableColumnHeader column={column} title="Bodega Origen" /> },
        { accessorKey: 'bodegaDestino', header: ({ column }) => <DataTableColumnHeader column={column} title="Bodega Destino" /> },
        { accessorKey: 'quantity', header: ({ column }) => <DataTableColumnHeader column={column} title="Cantidad" />, cell: ({ row }) => <div className="text-center font-bold">{row.original.quantity}</div> },
    ], []);

    const table = useReactTable({
        data: transferMovements,
        columns,
        onSortingChange: setSorting,
        onColumnFiltersChange: setColumnFilters,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        onGlobalFilterChange: setGlobalFilter,
        onRowSelectionChange: setRowSelection,
        onColumnVisibilityChange: setColumnVisibility,
        state: { sorting, columnFilters, globalFilter, rowSelection, columnVisibility },
    });

    return (
        <div className="space-y-6">
            <PageHeader
                title="Transferencias y Salidas"
                description="Consulta y gestiona todos los movimientos de repuestos."
            >
                <Dialog open={isModalOpen} onOpenChange={(isOpen) => {
                    if (!isOpen) {
                        setDispatchItems([]);
                        setProductSearchTerm('');
                        setSelectedTechnician('');
                        setDispatchReason('');
                        setFoundAssetId(null);
                        setMainEquipmentSerial('');
                    }
                    setIsModalOpen(isOpen)
                }}>
                    <DialogTrigger asChild>
                        <Button variant="outline" size="lg">
                            <ArrowLeftRight className="mr-2 h-5 w-5" />
                            Nuevo Movimiento
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-7xl h-auto max-h-[85vh] flex flex-col p-0">
                        <NewTransferDialogContent onClose={() => setIsModalOpen(false)} />
                    </DialogContent>
                </Dialog>
            </PageHeader>
            
            <Card>
                <CardHeader className="p-4">
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="relative flex-1 min-w-[200px] sm:min-w-[250px]"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Buscar..." value={globalFilter} onChange={(event) => setGlobalFilter(event.target.value)} className="pl-10 h-9 w-full" /></div>
                        <Select onValueChange={(value) => table.getColumn('bodegaOrigen')?.setFilterValue(value === 'Todos' ? null : value)}><SelectTrigger className="h-9 w-auto min-w-[120px]"><SelectValue placeholder="Bodega Origen" /></SelectTrigger><SelectContent><SelectItem value="Todos">Todas</SelectItem>{warehouseOptions.map(w => <SelectItem key={`orig-${w.value}`} value={w.label}>{w.label}</SelectItem>)}</SelectContent></Select>
                        <Select onValueChange={(value) => table.getColumn('bodegaDestino')?.setFilterValue(value === 'Todos' ? null : value)}><SelectTrigger className="h-9 w-auto min-w-[120px]"><SelectValue placeholder="Bodega Destino" /></SelectTrigger><SelectContent><SelectItem value="Todos">Todas</SelectItem>{[...warehouseOptions, {label: 'Mantenimiento', value: 'Mantenimiento'}].map(w => <SelectItem key={`dest-${w.value}`} value={w.label}>{w.label}</SelectItem>)}</SelectContent></Select>
                        <div className="ml-auto"><DataTableViewOptions table={table} /></div>
                    </div>
                </CardHeader>
                <CardContent className="p-0"><div className="rounded-b-lg border-t"><Table><TableHeader>{table.getHeaderGroups().map((headerGroup) => (<TableRow key={headerGroup.id}>{headerGroup.headers.map((header) => (<TableHead key={header.id}>{header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}</TableHead>))}</TableRow>))}</TableHeader><TableBody>{table.getRowModel().rows?.length ? (table.getRowModel().rows.map(row => (<TableRow key={row.id}>{row.getVisibleCells().map(cell => (<TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>))}</TableRow>))) : (<TableRow><TableCell colSpan={columns.length} className="h-24 text-center">No hay transferencias registradas.</TableCell></TableRow>)}</TableBody></Table></div></CardContent>
                <CardFooter className="flex items-center justify-between py-4"><div className="text-sm text-muted-foreground">{table.getFilteredSelectedRowModel().rows.length} de {table.getFilteredRowModel().rows.length} fila(s) seleccionadas.</div><div className="flex items-center space-x-2"><Select value={`${table.getState().pagination.pageSize}`} onValueChange={(value) => { table.setPageSize(Number(value)) }}><SelectTrigger className="h-8 w-[70px]"><SelectValue placeholder={table.getState().pagination.pageSize} /></SelectTrigger><SelectContent side="top">{[10, 25, 50, 100].map((pageSize) => (<SelectItem key={pageSize} value={`${pageSize}`}>{pageSize}</SelectItem>))}</SelectContent></Select><div className="text-sm text-muted-foreground">Página {table.getState().pagination.pageIndex + 1} de {table.getPageCount()}</div><Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>Anterior</Button><Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>Siguiente</Button></div></CardFooter>
            </Card>
        </div>
    );
}

function TransferenciasLoadingSkeleton() {
    return (
        <div className="space-y-4">
            <Skeleton className="h-12 w-1/3" />
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-[400px] w-full" />
        </div>
    );
}

export default function TransferenciasPage() {
    return (
        <AppShell>
            <InventoryProvider>
                 <Suspense fallback={<TransferenciasLoadingSkeleton />}>
                    <TransferenciasPageComponent />
                 </Suspense>
            </InventoryProvider>
        </AppShell>
    );
}

    
