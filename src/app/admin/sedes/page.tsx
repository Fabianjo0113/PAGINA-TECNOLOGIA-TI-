
"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
  type ColumnFiltersState,
  type RowSelectionState,
  type VisibilityState,
} from '@tanstack/react-table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Edit, Trash2, PlusCircle, Search, Loader2, FileDown, FileUp, Phone, MapPin, Building, Hash, LayoutGrid, List, Pencil } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { type SedeData, saveSede, getSedes, deleteSede, importSedes, deleteMultipleSedes } from '@/lib/actions/sedes';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter as DialogModalFooter, DialogClose } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from '@/components/ui/input';
import { SedeForm } from '@/components/sede-form';
import Papa from 'papaparse';
import { saveAs } from 'file-saver';
import { AppShell } from '@/components/app-shell';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from '@/components/ui/checkbox';
import { DataTableColumnHeader } from '@/components/data-table-column-header';
import { DataTableViewOptions } from '@/components/ui/data-table-view-options';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';


function GestionSedesPageComponent() {
    const [sedes, setSedes] = useState<(SedeData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [editingSede, setEditingSede] = useState<(SedeData & { id: string }) | null>(null);
    const [sedeToDelete, setSedeToDelete] = useState<(SedeData & { id: string | 'multiple' }) | null>(null);
    const { toast } = useToast();
    const [selectedSede, setSelectedSede] = useState<(SedeData & { id: string }) | null>(null);

    // Table states
    const [sorting, setSorting] = useState<SortingState>([]);
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [globalFilter, setGlobalFilter] = useState('');
    const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
    const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

    // Import states
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isImporting, setIsImporting] = useState(false);
    const [importProgress, setImportProgress] = useState(0);
    const [importFileName, setImportFileName] = useState("");
    const [previewData, setPreviewData] = useState<SedeData[]>([]);
    const [isImportPreviewOpen, setIsImportPreviewOpen] = useState(false);

    const fetchSedes = useCallback(async () => {
        setLoading(true);
        const data = await getSedes();
        setSedes(data);
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchSedes();
    }, [fetchSedes]);

    const handleSave = async (data: SedeData) => {
        setIsSaving(true);
        const result = await saveSede(data, editingSede?.id);
        setIsSaving(false);

        if (result.success) {
            toast({ title: `Sede ${editingSede ? 'Actualizada' : 'Creada'}`, description: `La sede "${data.municipio}" ha sido guardada.` });
            handleCloseForm();
            fetchSedes();
        } else {
            toast({ title: "Error", description: result.error || "No se pudo guardar la sede.", variant: "destructive" });
        }
    };

    const handleDelete = async () => {
        if (!sedeToDelete || sedeToDelete.id === 'multiple') return;
        const result = await deleteSede(sedeToDelete.id);
        if (result.success) {
            toast({ title: "Sede Eliminada", description: `La sede "${sedeToDelete.municipio}" ha sido eliminada.` });
            fetchSedes();
        } else {
            toast({ title: "Error", description: result.error || "No se pudo eliminar la sede.", variant: "destructive" });
        }
        setSedeToDelete(null);
    };

    const handleDeleteMultiple = async () => {
      const idsToDelete = table.getSelectedRowModel().rows.map(row => row.original.id);
      if (idsToDelete.length === 0) {
        toast({ title: 'No hay sedes seleccionadas', description: 'Por favor, selecciona al menos una sede para eliminar.', variant: 'destructive'});
        setSedeToDelete(null);
        return;
      }
      const result = await deleteMultipleSedes(idsToDelete);
      if (result.success) {
        toast({ title: 'Sedes Eliminadas', description: `${result.deletedCount} sedes han sido eliminadas.` });
        fetchSedes();
        setRowSelection({});
      } else {
        toast({ title: 'Error', description: result.error, variant: 'destructive' });
      }
      setSedeToDelete(null);
    };

    const handleOpenForm = (sede: (SedeData & { id: string }) | null = null) => {
        setEditingSede(sede);
        setIsFormOpen(true);
    };

    const handleCloseForm = () => {
        setEditingSede(null);
        setIsFormOpen(false);
    };

    const handleExport = () => {
        const dataToExport = table.getFilteredRowModel().rows.map(row => row.original);
        
        if (dataToExport.length === 0) {
            toast({ title: "No hay datos", description: "No hay sedes en la vista actual para exportar.", variant: 'default' });
            return;
        }

        const csvData = dataToExport.map(s => ({
            regional: s.regional,
            municipio: s.municipio,
            direccion: s.direccion || '',
            telefono: s.telefono || '',
            celular: s.celular || '',
            codigo: s.codigo || ''
        }));

        const csv = Papa.unparse(csvData, { header: true, delimiter: ';' });
        const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
        saveAs(blob, "sedes_export.csv");
        toast({ title: "Exportación Completa", description: `${dataToExport.length} sedes han sido exportadas.` });
    };

    const handleExportTemplate = () => {
        const templateHeaders = ['regional', 'municipio', 'direccion', 'telefono', 'celular', 'codigo'];
        const csv = Papa.unparse({ fields: templateHeaders, data: [] });
        const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
        saveAs(blob, "plantilla_importacion_sedes.csv");
        toast({ title: "Plantilla Descargada", description: "Completa el archivo CSV y úsalo para importar masivamente." });
    };

    const handleImportClick = () => { fileInputRef.current?.click(); };
    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setImportFileName(file.name);

        Papa.parse<any>(file, {
            header: true,
            skipEmptyLines: true,
            delimiter: ';',
            complete: (results) => {
                if (results.errors.length) {
                    const errorMessage = `Error en la fila ${results.errors[0].row}: ${results.errors[0].message}`;
                    toast({ title: "Error de Lectura de CSV", description: errorMessage, variant: "destructive" });
                    return;
                }
                
                const findKey = (obj: any, key: string) => Object.keys(obj).find(k => k.trim().toLowerCase() === key.toLowerCase());

                const dataToImport: SedeData[] = results.data.map(row => {
                    const regionalKey = findKey(row, 'regional');
                    const municipioKey = findKey(row, 'municipio');
                    const direccionKey = findKey(row, 'direccion');
                    const telefonoKey = findKey(row, 'telefono');
                    const celularKey = findKey(row, 'celular');
                    const codigoKey = findKey(row, 'codigo');

                    return {
                        regional: regionalKey ? row[regionalKey] || '' : '',
                        municipio: municipioKey ? row[municipioKey] || '' : '',
                        direccion: direccionKey ? row[direccionKey] || '' : '',
                        telefono: telefonoKey ? row[telefonoKey] || '' : '',
                        celular: celularKey ? row[celularKey] || '' : '',
                        codigo: codigoKey ? row[codigoKey] || '' : ''
                    };
                });
                
                setPreviewData(dataToImport);
                setIsImportPreviewOpen(true);
            },
            error: (error: Error) => { toast({ title: "Error al leer archivo", description: error.message, variant: "destructive" }); }
        });

        if (event.target) event.target.value = '';
    };
    
     const handleConfirmImport = async () => {
        if (previewData.length === 0) return;
        
        setIsImportPreviewOpen(false);
        setIsImporting(true);
        setImportProgress(0);

        try {
            const result = await importSedes(previewData);
            setImportProgress(100);

            if (result && result.success) {
                toast({ title: "Importación Completa", description: `Se crearon ${result.createdCount} nuevas sedes y se actualizaron ${result.updatedCount}. Omitidas: ${result.skippedCount}.` });
                fetchSedes();
            } else {
                toast({ title: "Error de Importación", description: result?.error || "No se pudo procesar el archivo.", variant: "destructive" });
            }
        } catch (error: any) {
             toast({ title: "Error de Importación", description: error.message || "No se pudo procesar el archivo.", variant: "destructive" });
        } finally {
             setTimeout(() => { setIsImporting(false); setImportProgress(0); }, 1500);
            setPreviewData([]);
        }
    };
    
    const columns: ColumnDef<SedeData & { id: string }>[] = useMemo(() => [
        { id: 'select', header: ({ table }) => <Checkbox checked={table.getIsAllPageRowsSelected()} onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)} aria-label="Select all"/>, cell: ({ row }) => <Checkbox checked={row.getIsSelected()} onCheckedChange={(value) => row.toggleSelected(!!value)} aria-label="Select row"/>, enableSorting: false, enableHiding: false },
        { accessorKey: 'municipio', header: ({ column }) => <DataTableColumnHeader column={column} title="Municipio" /> },
        { accessorKey: 'regional', header: ({ column }) => <DataTableColumnHeader column={column} title="Regional" /> },
        { accessorKey: 'direccion', header: ({ column }) => <DataTableColumnHeader column={column} title="Dirección" /> },
        { accessorKey: 'telefono', header: ({ column }) => <DataTableColumnHeader column={column} title="Teléfono" /> },
        { accessorKey: 'codigo', header: ({ column }) => <DataTableColumnHeader column={column} title="Código" /> },
        { id: 'actions', enableHiding: false, cell: ({ row }) => (
            <div className="text-right">
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => handleOpenForm(row.original)}><Edit className="mr-2 h-4 w-4" /> Editar</DropdownMenuItem>
                  <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10" onClick={() => setSedeToDelete(row.original)}><Trash2 className="mr-2 h-4 w-4" /> Eliminar</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ),
        },
    ], [fetchSedes]);

    const table = useReactTable({
        data: sedes,
        columns,
        state: { sorting, columnFilters, globalFilter, rowSelection, columnVisibility },
        onSortingChange: setSorting,
        onColumnFiltersChange: setColumnFilters,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        getSortedRowModel: getSortedRowModel(),
        onGlobalFilterChange: setGlobalFilter,
        onRowSelectionChange: setRowSelection,
        onColumnVisibilityChange: setColumnVisibility,
    });


    return (
        <div className="w-full space-y-6">
             <PageHeader
                title="Gestión de Sedes"
                description="Administra todas las oficinas y sedes de la organización."
             >
                <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={handleImportClick}><FileUp className="mr-2 h-4 w-4"/>Importar</Button>
                    <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".csv" />
                    <Button variant="outline" size="sm" onClick={handleExportTemplate}><FileDown className="mr-2 h-4 w-4"/>Plantilla</Button>
                    <Button variant="outline" size="sm" onClick={handleExport}><FileDown className="mr-2 h-4 w-4"/>Exportar Vista</Button>
                     <Button size="sm" onClick={() => handleOpenForm()} className="bg-[#2a2a2a] text-white hover:bg-gray-700">
                         <PlusCircle className="mr-2 h-4 w-4" />Agregar Sede
                    </Button>
                </div>
            </PageHeader>
            
            <Tabs defaultValue="grid" value={viewMode} onValueChange={(value) => setViewMode(value as any)}>
                <div className="flex justify-between items-center mb-4">
                    <div className="relative w-full max-w-sm">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Buscar por regional o municipio..." className="pl-10 h-10" value={globalFilter} onChange={(e) => setGlobalFilter(e.target.value)} />
                    </div>
                    <TabsList>
                        <TabsTrigger value="grid"><LayoutGrid className="h-4 w-4" /></TabsTrigger>
                        <TabsTrigger value="table"><List className="h-4 w-4" /></TabsTrigger>
                    </TabsList>
                </div>
                <TabsContent value="grid">
                    <Card>
                        <CardContent className="pt-6">
                            <ScrollArea className="h-[65vh]">
                                <div className="pr-4">
                                    {loading ? (
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                            {Array.from({ length: 12 }).map((_, i) => ( <Card key={i} className="animate-pulse h-48"><CardHeader><Skeleton className="h-6 w-3/4" /></CardHeader><CardContent><Skeleton className="h-16 w-full" /></CardContent></Card> ))}
                                        </div>
                                    ) : table.getRowModel().rows.length > 0 ? (
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                        {table.getRowModel().rows.map(row => {
                                            const sede = row.original;
                                            return (
                                                <div key={sede.id} className="card-standard flex flex-col" onClick={() => setSelectedSede(row.original)}>
                                                    <div className="flex justify-between items-start p-4">
                                                    <div>
                                                        <h3 className="font-bold text-lg uppercase text-gray-800">{sede.municipio}</h3>
                                                        <p className="text-sm text-gray-500 uppercase">{sede.regional}</p>
                                                    </div>
                                                    <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 -mt-2 -mr-2"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger><DropdownMenuContent><DropdownMenuItem onClick={() => handleOpenForm(sede)}><Edit className="mr-2 h-4 w-4" /> Editar</DropdownMenuItem><DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10" onClick={() => setSedeToDelete(sede)}><Trash2 className="mr-2 h-4 w-4" /> Eliminar</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
                                                    </div>
                                                    <div className="p-4 pt-0 space-y-3 text-sm text-gray-600 flex-grow">
                                                    <div className="flex items-start gap-2"><MapPin className="h-4 w-4 mt-0.5 text-gray-400"/><p>{sede.direccion || 'N/A'}</p></div>
                                                    <div className="flex items-start gap-2"><Phone className="h-4 w-4 mt-0.5 text-gray-400"/><p>{sede.telefono || 'N/A'}</p></div>
                                                    </div>
                                                    {sede.codigo && <div className="mt-auto p-4 pt-2 border-t border-gray-100 flex items-center gap-2 text-xs font-mono text-gray-400"><Hash className="h-3 w-3"/>{sede.codigo}</div>}
                                                </div>
                                            )
                                        })}
                                        </div>
                                    ) : ( <div className="text-center py-16 text-gray-500"><p>No se encontraron sedes que coincidan con la búsqueda.</p></div> )}
                                </div>
                            </ScrollArea>
                        </CardContent>
                        <CardFooter className="flex items-center justify-between py-4 border-t">
                             <div className="text-sm text-muted-foreground">
                                {table.getFilteredSelectedRowModel().rows.length} de {table.getFilteredRowModel().rows.length} sede(s) seleccionadas.
                            </div>
                            <div className="flex items-center space-x-2">
                                <Select value={`${table.getState().pagination.pageSize}`} onValueChange={(value) => { table.setPageSize(Number(value)) }}>
                                    <SelectTrigger className="h-8 w-[70px]"><SelectValue placeholder={table.getState().pagination.pageSize} /></SelectTrigger>
                                    <SelectContent side="top">
                                        {[12, 24, 48, 96, 500, 1000].map((pageSize) => ( <SelectItem key={pageSize} value={`${pageSize}`}>{pageSize}</SelectItem> ))}
                                    </SelectContent>
                                </Select>
                                <div className="text-sm text-muted-foreground">Página {table.getState().pagination.pageIndex + 1} de {table.getPageCount()}</div>
                                <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>Anterior</Button>
                                <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>Siguiente</Button>
                            </div>
                        </CardFooter>
                    </Card>
                </TabsContent>
                <TabsContent value="table">
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <div>
                                {Object.keys(rowSelection).length > 0 && (
                                    <Button variant="destructive" size="sm" onClick={() => setSedeToDelete({ id: 'multiple' } as any)}><Trash2 className="mr-2 h-4 w-4" /> Eliminar ({Object.keys(rowSelection).length})</Button>
                                )}
                                </div>
                                <DataTableViewOptions table={table} />
                            </div>
                        </CardHeader>
                        <CardContent className="p-0">
                           <ScrollArea className="h-[65vh]">
                               <div className="table-responsive">
                                   <Table>
                                     <TableHeader>{table.getHeaderGroups().map(headerGroup => (<TableRow key={headerGroup.id}>{headerGroup.headers.map(header => (<TableHead key={header.id}>{header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}</TableHead>))}</TableRow>))}</TableHeader>
                                     <TableBody>{table.getRowModel().rows.length > 0 ? (table.getRowModel().rows.map(row => (<TableRow key={row.id}>{row.getVisibleCells().map(cell => (<TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>))}</TableRow>))) : (<TableRow><TableCell colSpan={columns.length} className="h-24 text-center">No hay sedes que coincidan.</TableCell></TableRow>)}</TableBody>
                                   </Table>
                               </div>
                           </ScrollArea>
                        </CardContent>
                         <CardFooter className="flex items-center justify-between py-4">
                            <div className="text-sm text-muted-foreground">
                                {table.getFilteredSelectedRowModel().rows.length} de {table.getFilteredRowModel().rows.length} fila(s) seleccionadas.
                            </div>
                            <div className="flex items-center space-x-2">
                                <Select value={`${table.getState().pagination.pageSize}`} onValueChange={(value) => { table.setPageSize(Number(value)) }}>
                                    <SelectTrigger className="h-8 w-[70px]"><SelectValue placeholder={table.getState().pagination.pageSize} /></SelectTrigger>
                                    <SelectContent side="top">
                                        {[10, 30, 50, 100, 500, 1000].map((pageSize) => ( <SelectItem key={pageSize} value={`${pageSize}`}>{pageSize}</SelectItem> ))}
                                    </SelectContent>
                                </Select>
                                <div className="text-sm text-muted-foreground">Página {table.getState().pagination.pageIndex + 1} de {table.getPageCount()}</div>
                                <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>Anterior</Button>
                                <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>Siguiente</Button>
                            </div>
                        </CardFooter>
                    </Card>
                </TabsContent>
            </Tabs>
            
            <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}><DialogContent><SedeForm sede={editingSede} onSave={handleSave} onCancel={handleCloseForm} isSaving={isSaving} /></DialogContent></Dialog>
            <Dialog open={!!selectedSede} onOpenChange={(open) => !open && setSelectedSede(null)}>
                <DialogContent className="max-w-md">
                    {selectedSede && (
                        <>
                            <DialogHeader>
                                <DialogTitle>{selectedSede.municipio}</DialogTitle>
                                <DialogDescription>{selectedSede.regional}</DialogDescription>
                            </DialogHeader>
                            <div className="py-4 space-y-4 text-sm">
                                <div>
                                    <Label className="text-xs font-semibold text-muted-foreground">DIRECCIÓN</Label>
                                    <p>{selectedSede.direccion || 'No registrada'}</p>
                                </div>
                                <div>
                                    <Label className="text-xs font-semibold text-muted-foreground">TELÉFONO</Label>
                                    <p>{selectedSede.telefono || 'No registrado'}</p>
                                </div>
                                <div>
                                    <Label className="text-xs font-semibold text-muted-foreground">CELULAR</Label>
                                    <p>{selectedSede.celular || 'No registrado'}</p>
                                </div>
                                <div>
                                    <Label className="text-xs font-semibold text-muted-foreground">CÓDIGO</Label>
                                    <p className="font-mono">{selectedSede.codigo || 'N/A'}</p>
                                </div>
                            </div>
                            <DialogModalFooter className="gap-2">
                                <Button variant="outline" onClick={() => setSelectedSede(null)}>Cerrar</Button>
                                <Button onClick={() => {
                                    handleOpenForm(selectedSede);
                                    setSelectedSede(null);
                                }}>
                                    <Pencil className="mr-2 h-4 w-4" /> Editar
                                </Button>
                            </DialogModalFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>
            <AlertDialog open={!!sedeToDelete} onOpenChange={(open) => !open && setSedeToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                        <AlertDialogDescription>
                            {sedeToDelete?.id === 'multiple'
                             ? `Esta acción eliminará permanentemente ${table.getFilteredSelectedRowModel().rows.length} sedes.`
                             : `Esta acción eliminará permanentemente la sede "${sedeToDelete?.municipio}".`}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={sedeToDelete?.id === 'multiple' ? handleDeleteMultiple : handleDelete} className="bg-destructive hover:bg-destructive/90">Confirmar Eliminación</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            <Dialog open={isImporting}>
              <DialogContent onInteractOutside={(e) => e.preventDefault()} hideCloseButton>
                <DialogHeader><DialogTitle>Importando Sedes</DialogTitle><DialogDescription>Procesando <span className="font-semibold text-primary">{importFileName}</span>... por favor espere.</DialogDescription></DialogHeader>
                <div className="space-y-2 py-4"><Progress value={importProgress} className="w-full" /><p className="text-sm text-muted-foreground text-center">{Math.round(importProgress)}%</p></div>
              </DialogContent>
            </Dialog>
            <Dialog open={isImportPreviewOpen} onOpenChange={setIsImportPreviewOpen}>
                <DialogContent className="max-w-4xl">
                    <DialogHeader><DialogTitle>Vista Previa de Importación</DialogTitle><DialogDescription>Se encontraron {previewData.length} sedes en &quot;{importFileName}&quot;. Revisa los datos antes de confirmar.</DialogDescription></DialogHeader>
                    <ScrollArea className="max-h-[60vh] my-4">
                        <Table>
                            <TableHeader><TableRow><TableHead>Regional</TableHead><TableHead>Municipio</TableHead><TableHead>Dirección</TableHead></TableRow></TableHeader>
                            <TableBody>{previewData.slice(0, 10).map((item, index) => (<TableRow key={index}><TableCell>{item.regional}</TableCell><TableCell>{item.municipio}</TableCell><TableCell>{item.direccion}</TableCell></TableRow>))}</TableBody>
                        </Table>
                         {previewData.length > 10 && ( <p className="text-sm text-muted-foreground text-center mt-2">... y {previewData.length - 10} más registros.</p> )}
                    </ScrollArea>
                    <DialogModalFooter><Button variant="outline" onClick={() => setIsImportPreviewOpen(false)}>Cancelar</Button><Button onClick={handleConfirmImport}>Confirmar Importación</Button></DialogModalFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default function GestionSedesPage() {
    return (
        <AppShell>
            <GestionSedesPageComponent />
        </AppShell>
    );
}

