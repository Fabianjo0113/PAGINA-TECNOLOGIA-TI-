
"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Edit, Trash2, PlusCircle, Search, Loader2, FileDown, FileUp, Phone, MapPin, Building, Hash } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { type SedeData, saveSede, getSedes, deleteSede, importSedes } from '@/lib/actions/sedes';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter as DialogModalFooter, DialogClose } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { SedeForm } from '@/components/sede-form';
import Papa from 'papaparse';
import { saveAs } from 'file-saver';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { AppShell } from '@/components/app-shell';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  getFilteredRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';

function GestionSedesPageComponent() {
    const [sedes, setSedes] = useState<(SedeData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [globalFilter, setGlobalFilter] = useState('');
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [editingSede, setEditingSede] = useState<(SedeData & { id: string }) | null>(null);
    const [sedeToDelete, setSedeToDelete] = useState<(SedeData & { id: string }) | null>(null);
    const { toast } = useToast();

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
        if (data.length === 0) {
            const seedResult = await seedSedesFromRegionalData();
            if (seedResult?.success) {
                toast({ title: "Base de Datos de Sedes Inicializada", description: seedResult.message });
                const newData = await getSedes();
                setSedes(newData);
            } else if (seedResult) {
                 toast({ title: "Error", description: seedResult.message, variant: 'destructive' });
            }
        } else {
            setSedes(data);
        }
        setLoading(false);
    }, [toast]);

    useEffect(() => {
        fetchSedes();
    }, [fetchSedes]);

    const columns = useMemo<ColumnDef<SedeData & { id: string }>[]>(() => [
        { accessorKey: 'municipio', id: 'municipio' },
        { accessorKey: 'regional', id: 'regional' },
        { accessorKey: 'direccion', id: 'direccion' },
        { accessorKey: 'codigo', id: 'codigo' },
    ], []);

    const table = useReactTable({
        data: sedes,
        columns,
        state: {
            globalFilter,
        },
        onGlobalFilterChange: setGlobalFilter,
        getCoreRowModel: getCoreRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
    });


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
        if (!sedeToDelete) return;
        const result = await deleteSede(sedeToDelete.id);
        if (result.success) {
            toast({ title: "Sede Eliminada", description: `La sede "${sedeToDelete.municipio}" ha sido eliminada.` });
            setSedeToDelete(null);
            fetchSedes();
        } else {
            toast({ title: "Error", description: result.error || "No se pudo eliminar la sede.", variant: "destructive" });
        }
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
        const templateHeaders = [
            'regional', 'municipio', 'direccion', 'telefono', 'celular', 'codigo'
        ];
        const csv = Papa.unparse({
            fields: templateHeaders,
            data: [],
        });
        const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
        saveAs(blob, "plantilla_importacion_sedes.csv");
        toast({ title: "Plantilla Descargada", description: "Completa el archivo CSV y úsalo para importar masivamente." });
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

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
            error: (error: Error) => {
                toast({ title: "Error al leer archivo", description: error.message, variant: "destructive" });
            }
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
             setTimeout(() => {
                setIsImporting(false);
                setImportProgress(0);
            }, 1500);
            setPreviewData([]);
        }
    };


    return (
        <TooltipProvider>
            <div className="w-full space-y-6">
                 <PageHeader
                    title="Gestión de Sedes"
                    description="Administra todas las oficinas y sedes de la organización."
                 >
                    <div className="flex items-center gap-2">
                        <div className="relative w-full max-w-sm hidden sm:block">
                             <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Buscar por regional o municipio..."
                                className="pl-10 h-10"
                                value={globalFilter}
                                onChange={(e) => setGlobalFilter(e.target.value)}
                            />
                        </div>
                        <Button variant="outline" onClick={handleImportClick} className="h-10">
                            <FileUp className="mr-2 h-4 w-4"/> Importar
                        </Button>
                        <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".csv" />
                        <Button variant="outline" onClick={handleExportTemplate} className="h-10">
                            <FileDown className="mr-2 h-4 w-4"/>
                            Plantilla
                        </Button>
                        <Button variant="outline" onClick={handleExport} className="h-10">
                            <FileDown className="mr-2 h-4 w-4"/>
                            Exportar Vista
                        </Button>
                         <Button onClick={() => handleOpenForm()} className="bg-[#2a2a2a] text-white hover:bg-gray-700 h-10">
                             <PlusCircle className="mr-2 h-4 w-4" />Agregar Sede
                        </Button>
                    </div>
                </PageHeader>
                 <div className="relative w-full sm:hidden">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Buscar..."
                        className="pl-10"
                        value={globalFilter}
                        onChange={(e) => setGlobalFilter(e.target.value)}
                    />
                </div>
                
                 {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {Array.from({ length: 12 }).map((_, i) => (
                             <Card key={i} className="animate-pulse h-48 card-standard">
                                <CardHeader><Skeleton className="h-6 w-3/4" /></CardHeader>
                                <CardContent><Skeleton className="h-16 w-full" /></CardContent>
                            </Card>
                        ))}
                    </div>
                ) : table.getRowModel().rows.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                       {table.getRowModel().rows.map(row => {
                           const sede = row.original;
                           return (
                               <div key={sede.id} className="card-standard flex flex-col">
                                   <div className="flex justify-between items-start p-4">
                                     <div>
                                         <h3 className="font-bold text-lg uppercase text-gray-800">{sede.municipio}</h3>
                                         <p className="text-sm text-gray-500 uppercase">{sede.regional}</p>
                                     </div>
                                      <DropdownMenu>
                                          <DropdownMenuTrigger asChild>
                                              <Button variant="ghost" size="icon" className="h-8 w-8 -mt-2 -mr-2"><MoreHorizontal className="h-4 w-4" /></Button>
                                          </DropdownMenuTrigger>
                                          <DropdownMenuContent>
                                              <DropdownMenuItem onClick={() => handleOpenForm(sede)}><Edit className="mr-2 h-4 w-4" /> Editar</DropdownMenuItem>
                                              <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10" onClick={() => setSedeToDelete(sede)}><Trash2 className="mr-2 h-4 w-4" /> Eliminar</DropdownMenuItem>
                                          </DropdownMenuContent>
                                      </DropdownMenu>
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
                ) : (
                    <div className="text-center py-16 text-gray-500">
                        <p>No se encontraron sedes que coincidan con la búsqueda.</p>
                    </div>
                )}
                 <div className="mt-4 flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                        Mostrando <strong>{table.getRowModel().rows.length}</strong> de <strong>{table.getFilteredRowModel().rows.length}</strong> sedes filtradas ({sedes.length} total).
                    </div>
                    <div className="flex items-center space-x-2">
                        <Select
                            value={`${table.getState().pagination.pageSize}`}
                            onValueChange={(value) => { table.setPageSize(Number(value)) }}
                        >
                            <SelectTrigger className="h-8 w-[70px]"><SelectValue placeholder={table.getState().pagination.pageSize} /></SelectTrigger>
                            <SelectContent side="top">{[12, 24, 48, 96].map((pageSize) => (<SelectItem key={pageSize} value={`${pageSize}`}>{pageSize}</SelectItem>))}</SelectContent>
                        </Select>
                        <div className="text-sm text-muted-foreground">Página {table.getState().pagination.pageIndex + 1} de {table.getPageCount()}</div>
                        <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>Anterior</Button>
                        <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>Siguiente</Button>
                    </div>
                </div>


                <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                    <DialogContent>
                        <SedeForm
                            sede={editingSede}
                            onSave={handleSave}
                            onCancel={handleCloseForm}
                            isSaving={isSaving}
                        />
                    </DialogContent>
                </Dialog>

                <AlertDialog open={!!sedeToDelete} onOpenChange={(open) => !open && setSedeToDelete(null)}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Esta acción eliminará permanentemente la sede <strong>{sedeToDelete?.municipio}</strong>.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
                                Confirmar Eliminación
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
                 <Dialog open={isImporting}>
                  <DialogContent onInteractOutside={(e) => e.preventDefault()} hideCloseButton>
                    <DialogHeader>
                      <DialogTitle>Importando Sedes</DialogTitle>
                      <DialogDescription>
                        Procesando <span className="font-semibold text-primary">{importFileName}</span>... por favor espere.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2 py-4">
                      <Progress value={importProgress} className="w-full" />
                      <p className="text-sm text-muted-foreground text-center">{Math.round(importProgress)}%</p>
                    </div>
                  </DialogContent>
                </Dialog>

                <Dialog open={isImportPreviewOpen} onOpenChange={setIsImportPreviewOpen}>
                    <DialogContent className="max-w-4xl">
                        <DialogHeader>
                            <DialogTitle>Vista Previa de Importación</DialogTitle>
                            <DialogDescription>
                                Se encontraron {previewData.length} sedes en &quot;{importFileName}&quot;. Revisa los datos antes de confirmar.
                            </DialogDescription>
                        </DialogHeader>
                        <ScrollArea className="max-h-[60vh] my-4">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Regional</TableHead>
                                        <TableHead>Municipio</TableHead>
                                        <TableHead>Dirección</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {previewData.slice(0, 10).map((item, index) => (
                                        <TableRow key={index}>
                                            <TableCell>{item.regional}</TableCell>
                                            <TableCell>{item.municipio}</TableCell>
                                            <TableCell>{item.direccion}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                             {previewData.length > 10 && (
                                <p className="text-sm text-muted-foreground text-center mt-2">... y {previewData.length - 10} más registros.</p>
                            )}
                        </ScrollArea>
                        <DialogModalFooter>
                             <Button variant="outline" onClick={() => setIsImportPreviewOpen(false)}>Cancelar</Button>
                             <Button onClick={handleConfirmImport}>Confirmar Importación</Button>
                        </DialogModalFooter>
                    </DialogContent>
                </Dialog>
            </div>
        </TooltipProvider>
    );
}

export default function GestionSedesPage() {
    return (
        <AppShell>
            <GestionSedesPageComponent />
        </AppShell>
    );
}
