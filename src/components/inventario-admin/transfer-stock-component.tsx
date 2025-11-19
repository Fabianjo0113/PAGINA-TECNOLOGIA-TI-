
"use client";

import { useInventory } from "@/contexts/inventory-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeftRight, Search, Loader2, X, PlusCircle } from "lucide-react";
import { useState, useMemo } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import type { InventarioProductoData } from "@/lib/schema";
import { Combobox } from "@/components/ui/combobox";

interface TransferItem {
    productId: string;
    productName: string;
    productCode?: string;
    quantity: number;
}

interface ProductWithQuantity extends InventarioProductoData {
  id: string;
  quantity: number;
}

const warehouseOptions = [
    { value: 'bodega_principal', label: 'Bodega Principal' },
    { value: 'bodega_cartagena', label: 'Bodega Cartagena' },
    { value: 'bodega_barranquilla', label: 'Bodega Barranquilla' },
    // Add other warehouses/locations here
];

export default function TransferStockComponent() {
    const { products, addStockMovement, movements } = useInventory();
    const { toast } = useToast();
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [transferItems, setTransferItems] = useState<TransferItem[]>([]);
    const [productSearchTerm, setProductSearchTerm] = useState('');
    const [sourceWarehouse, setSourceWarehouse] = useState('bodega_principal');
    const [destinationWarehouse, setDestinationWarehouse] = useState('');
    const [transferReason, setTransferReason] = useState('');

    const transferMovements = useMemo(() => {
        const outs = movements.filter(m => m.type === 'out' && m.observaciones?.startsWith('Transferencia desde'));
        const ins = movements.filter(m => m.type === 'in' && m.observaciones?.startsWith('Transferencia hacia'));
        // This is a simplified view. A real app would link these via a transfer ID.
        return [...outs, ...ins]
            .map(m => ({ ...m, productName: products.find(p => p.id === m.productId)?.nombre || 'Producto no encontrado' }))
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [movements, products]);
    
    const handleAddProductToTransfer = (product: ProductWithQuantity) => {
        if (!product.stock || product.stock <= 0) {
            toast({ title: 'Sin Stock', description: 'No puedes transferir un producto sin stock.', variant: 'destructive'});
            return;
        }
        setTransferItems(prev => {
            const existingItemIndex = prev.findIndex(item => item.productId === product.id);
            if (existingItemIndex > -1) {
                const updatedItems = [...prev];
                if (updatedItems[existingItemIndex].quantity < product.stock) {
                    updatedItems[existingItemIndex].quantity += 1;
                } else {
                     toast({ title: 'Stock Máximo', description: 'No puedes transferir más de lo que hay.', variant: 'destructive'});
                }
                return updatedItems;
            } else {
                return [...prev, { productId: product.id, productName: product.nombre || '', productCode: product.codigo, quantity: 1 }];
            }
        });
    };

    const handleFinalizeTransfer = () => {
        const fromLabel = warehouseOptions.find(w => w.value === sourceWarehouse)?.label;
        const toLabel = warehouseOptions.find(w => w.value === destinationWarehouse)?.label;

        if (!fromLabel || !toLabel) {
            toast({ title: 'Información incompleta', description: 'Selecciona bodega de origen y destino.', variant: 'destructive' });
            return;
        }
        if (fromLabel === toLabel) {
             toast({ title: 'Transferencia inválida', description: 'Las bodegas de origen y destino no pueden ser la misma.', variant: 'destructive' });
            return;
        }
        if (transferItems.length === 0) {
            toast({ title: 'Sin productos', description: 'Agrega al menos un producto.', variant: 'destructive' });
            return;
        }

        const date = new Date().toISOString();
        transferItems.forEach(item => {
            const product = products.find(p => p.id === item.productId);
            if (!product || item.quantity > (product.stock || 0)) {
                 toast({ title: 'Stock insuficiente', description: `Stock insuficiente para ${item.productName}.`, variant: 'destructive'});
                return;
            }
            // Movement Out
            addStockMovement({ productId: item.productId, type: 'out', quantity: item.quantity, observaciones: `Transferencia desde ${fromLabel} a ${toLabel}. Motivo: ${transferReason || 'N/A'}.`, date });
            // Movement In
            addStockMovement({ productId: item.productId, type: 'in', quantity: item.quantity, observaciones: `Transferencia hacia ${toLabel} desde ${fromLabel}. Motivo: ${transferReason || 'N/A'}.`, date });
        });
        
        toast({ title: "Transferencia Registrada", description: `Se ha registrado la transferencia de ${transferItems.length} ítem(s).` });
        
        setIsModalOpen(false);
        setTransferItems([]);
    };
    
    const filteredProductsForSearch = useMemo(() => {
        if (!productSearchTerm) return products;
        return products.filter(p => (p.nombre || '').toLowerCase().includes(productSearchTerm.toLowerCase()));
    }, [products, productSearchTerm]);

    return (
        <div className="space-y-8">
             <header>
                <h1 className="text-2xl font-bold tracking-tight">Transferencia Entre Bodegas</h1>
                <p className="text-muted-foreground">Mueve stock de repuestos entre diferentes sedes o bodegas.</p>
            </header>
            
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogTrigger asChild>
                     <Button size="lg"><ArrowLeftRight className="mr-2 h-5 w-5"/> Registrar Transferencia</Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl h-[80vh] flex flex-col">
                    <DialogHeader>
                        <DialogTitle>Registrar Transferencia</DialogTitle>
                        <DialogDescription>Selecciona origen, destino y los productos a transferir.</DialogDescription>
                    </DialogHeader>
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
                        <div className="space-y-1">
                            <Label>Desde Bodega</Label>
                            <Combobox options={warehouseOptions} value={sourceWarehouse} onChange={setSourceWarehouse} placeholder="Origen..."/>
                        </div>
                         <div className="space-y-1">
                            <Label>Hacia Bodega</Label>
                            <Combobox options={warehouseOptions} value={destinationWarehouse} onChange={setDestinationWarehouse} placeholder="Destino..."/>
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="transfer-reason">Motivo</Label>
                            <Input id="transfer-reason" placeholder="Ej: Stock para sede Cartagena" value={transferReason} onChange={e => setTransferReason(e.target.value)} />
                        </div>
                    </div>
                     <div className="flex-grow grid md:grid-cols-2 gap-6 overflow-hidden pt-4">
                        <div className="flex flex-col gap-4 overflow-hidden">
                           <h4 className="font-semibold">Buscar y Añadir Productos</h4>
                           <div className="relative">
                               <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                               <Input placeholder="Buscar producto..." value={productSearchTerm} onChange={e => setProductSearchTerm(e.target.value)} className="pl-8"/>
                           </div>
                           <ScrollArea className="border rounded-md flex-grow">
                               <div className="p-1">
                                   {filteredProductsForSearch.map(p => (
                                       <div key={p.id} className="flex items-center justify-between p-2 hover:bg-muted/50 text-sm border-b cursor-pointer" onClick={() => handleAddProductToTransfer(p as ProductWithQuantity)}>
                                           <div><p className="font-semibold">{p.nombre}</p></div>
                                           <Badge variant={(p.stock || 0) > 0 ? "secondary" : "destructive"}>{p.stock} en stock</Badge>
                                       </div>
                                   ))}
                               </div>
                           </ScrollArea>
                        </div>
                        <div className="flex flex-col gap-2 overflow-hidden">
                            <h4 className="font-semibold">Productos en esta Transferencia</h4>
                            <ScrollArea className="border rounded-md flex-grow">
                               <Table>
                                    <TableHeader><TableRow><TableHead>Producto</TableHead><TableHead className="w-24 text-center">Cant.</TableHead><TableHead className="w-8"></TableHead></TableRow></TableHeader>
                                    <TableBody>
                                        {transferItems.length === 0 ? <TableRow><TableCell colSpan={3} className="h-24 text-center text-sm text-muted-foreground">Agrega productos.</TableCell></TableRow> : transferItems.map((item, index) => (
                                            <TableRow key={item.productId}>
                                                <TableCell className="font-medium text-xs py-1">{item.productName}</TableCell>
                                                <TableCell className="text-center py-1"><Input type="number" min="1" value={item.quantity} onChange={(e) => setTransferItems(prev => prev.map((pi, i) => i === index ? {...pi, quantity: parseInt(e.target.value, 10) || 1} : pi))} className="h-8 text-center"/></TableCell>
                                                <TableCell className="py-1"><Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setTransferItems(p => p.filter((_, i) => i !== index))}><X className="h-4 w-4"/></Button></TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </ScrollArea>
                        </div>
                     </div>
                    <DialogFooter className="pt-4">
                        <Button variant="outline" onClick={() => setIsModalOpen(false)}>Cancelar</Button>
                        <Button onClick={handleFinalizeTransfer}>Confirmar Transferencia</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <Card>
                <CardHeader>
                    <CardTitle>Historial de Transferencias</CardTitle>
                    <CardDescription>Movimientos de entrada y salida por transferencias entre bodegas.</CardDescription>
                </CardHeader>
                <CardContent>
                   <Table>
                        <TableHeader><TableRow><TableHead>Fecha</TableHead><TableHead>Producto</TableHead><TableHead>Tipo</TableHead><TableHead>Observaciones</TableHead><TableHead className="text-right">Cantidad</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {transferMovements.length > 0 ? (
                                transferMovements.map(mov => (
                                <TableRow key={mov.id}>
                                    <TableCell>{format(new Date(mov.date), "dd/MM/yyyy HH:mm")}</TableCell>
                                    <TableCell className="font-medium">{mov.productName}</TableCell>
                                    <TableCell>
                                         <Badge variant={mov.type === 'in' ? 'secondary' : 'destructive'} className={mov.type === 'in' ? "text-green-600 bg-green-100" : "text-red-600 bg-red-100"}>
                                            {mov.type === 'in' ? 'Entrada' : 'Salida'}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-xs text-muted-foreground">{mov.observaciones}</TableCell>
                                    <TableCell className="text-right font-semibold">{mov.quantity}</TableCell>
                                </TableRow>
                                ))
                            ) : ( <TableRow><TableCell colSpan={5} className="h-24 text-center">No hay transferencias registradas.</TableCell></TableRow> )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
