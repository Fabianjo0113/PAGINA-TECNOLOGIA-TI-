
"use client";

import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { getPlantaPersonal, deletePlantaPersonal, type PlantaPersonalData, importPlantaPersonal, savePlantaPersonal, updatePlantaPersonal, deleteMultipleInventarioEquipos } from '@/lib/actions/planta-personal';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Eye, Pencil, Trash2, FilePlus, UserPlus, FileUp, Loader2, FileDown, PlusCircle, Filter } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { type ColumnDef, type SortingState, type ColumnFiltersState, type VisibilityState, getCoreRowModel, getFilteredRowModel, getSortedRowModel, getPaginationRowModel, useReactTable, flexRender } from '@tanstack/react-table';
import { Input } from '@/components/ui/input';
import { DataTableViewOptions } from '@/components/data-table-view-options';
import { DataTableColumnHeader } from '@/components/data-table-column-header';
import { PageHeader } from '@/components/page-header';
import Papa from 'papaparse';
import { saveAs } from 'file-saver';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter as DialogModalFooter, DialogClose } from '@/components/ui/dialog';
import { PersonalForm } from '@/components/personal-form';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Search } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import type { UserProfileData } from '@/lib/schema';
import { AppShell } from '@/components/app-shell';
import { Save } from 'lucide-react';

function PlantaPersonalPageComponent() {
    const [personal, setPersonal] = useState<(PlantaPersonalData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [itemToDelete, setItemToDelete] = useState<(PlantaPersonalData & { id: string }) | null>(null);
    const { toast } = useToast();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isImporting, setIsImporting] = useState(false);
    const [importProgress, setImportProgress] = useState(0);
    const [importFileName, setImportFileName] = useState("");
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingPersonal, setEditingPersonal] = useState<(PlantaPersonalData & { id: string }) | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    
    // State for import preview
    const [previewData, setPreviewData] = useState<PlantaPersonalData[]>([]);
    const [isImportPreviewOpen, setIsImportPreviewOpen] = useState(false);

    const [sorting, setSorting] = useState<SortingState>([]);
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
    const [globalFilter, setGlobalFilter] = useState('');
    const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

    const tableRef = useRef<{ getFilteredData: () => UserProfileData[] }>(null);

    const fetchPersonal = useCallback(async () => {
        setLoading(true);
        const data = await getPlantaPersonal();
        if (Array.isArray(data)) {
            setPersonal(data);
        } else {
            console.error("Received non-array data from getPlantaPersonal:", data);
            setPersonal([]); // Ensure `personal` is always an array
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchPersonal();
    }, [fetchPersonal]);

    const handleFormSubmit = async (data: PlantaPersonalData) => {
        setIsSaving(true);
        
        let result;
        if (editingPersonal && editingPersonal.id) {
            result = await savePlantaPersonal(data, editingPersonal.id);
        } else {
            result = await savePlantaPersonal(data);
        }
        
        setIsSaving(false);

        if (result.success && result.id) {
            toast({
                title: `Funcionario ${editingPersonal ? 'Actualizado' : 'Registrado'}`,
                description: `El funcionario ha sido guardado correctamente.`,
            });
            setIsFormOpen(false);
            setEditingPersonal(null);
            fetchPersonal(); // Refresh the table
        } else {
            toast({
                title: "Error al Guardar",
                description: result.error || "No se pudo registrar el funcionario.",
                variant: "destructive",
            });
        }
    };

    const handleDelete = async () => {
        if (!itemToDelete) return;
        
        setIsSaving(true);
        if(itemToDelete.id === 'multiple' && Object.keys(rowSelection).length > 0) {
            // This function needs to be adapted for your API or removed if not applicable
            // await handleDeleteMultiple(); 
        } else {
            const result = await deletePlantaPersonal(itemToDelete.id!);
            if (result.success) {
                toast({ title: "Registro Eliminado", description: `El registro de ${itemToDelete.nombres} ha sido eliminado.` });
                fetchPersonal();
            } else {
                toast({ title: "Error", description: result.error || "No se pudo eliminar el registro.", variant: "destructive" });
            }
        }
        setIsSaving(false);
        setItemToDelete(null);
    };

     const handleDeleteMultiple = async () => {
        // This function would need a corresponding API endpoint e.g., apiClient.post('/planta-personal/delete-multiple', { ids });
        console.warn("Delete multiple not implemented for API backend yet.");
        // const idsToDelete = Object.keys(rowSelection);
        // const result = await deleteMultipleInventarioEquipos(idsToDelete);
        // if (result.success) {
        //     toast({ title: "Registros Eliminados", description: `${result.deletedCount} registros han sido eliminados.` });
        //     fetchPersonal();
        //     setRowSelection({});
        // } else {
        //     toast({ title: "Error", description: result.error || "No se pudieron eliminar los registros.", variant: "destructive" });
        // }
    };


    const handleImportClick = () => {
        fileInputRef.current?.click();
    };
    
    const handleExport = () => {
      const dataToExport = table.getFilteredRowModel().rows.map(row => row.original);
      const csv = Papa.unparse(dataToExport, {
        quotes: true,
        delimiter: ";",
        header: true,
      });

      const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
      saveAs(blob, 'planta_de_personal.csv');
    };
    
    const handleConfirmImport = async () => {
        if (previewData.length === 0) return;
        
        setIsImportPreviewOpen(false);
        setIsImporting(true);
        setImportProgress(0);

        try {
            const result = await importPlantaPersonal(previewData);
            setImportProgress(100);

            if (result && result.success) {
                let description = 'Proceso de importación finalizado.';
                if ((result.createdCount || 0) > 0 && (result.updatedCount || 0) > 0) {
                    description = `Se crearon ${result.createdCount} nuevos registros y se actualizaron ${result.updatedCount}.`;
                } else if ((result.createdCount || 0) > 0) {
                    description = `${result.createdCount} nuevos registros fueron importados.`;
                } else if ((result.updatedCount || 0) > 0) {
                    description = `${result.updatedCount} registros existentes fueron actualizados.`;
                } else {
                    description = 'No se realizaron cambios. Los datos pueden estar ya actualizados.';
                }
                toast({ title: "Importación Completa", description });
                fetchPersonal();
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
                const dataToImport: PlantaPersonalData[] = results.data.map(row => ({
                    identificacion: row['Identificación'] || '',
                    nombres: row['Nombres'] || '',
                    apellidos: row['Apellidos'] || '',
                    descripcion_cargo: row['Cargo'] || '',
                    nombre_centro_costo: row['Dependencia/área'] || '',
                    correo: row['Correo'] || '',
                }));
                setPreviewData(dataToImport);
                setIsImportPreviewOpen(true);
            },
            error: (error: Error) => {
                toast({ title: "Error al leer archivo", description: error.message, variant: "destructive" });
            }
        });

        if (event.target) event.target.value = '';
    };

    const openEditDialog = (personal: PlantaPersonalData & { id: string }) => {
        setEditingPersonal(personal);
        setIsFormOpen(true);
    };

    const columns = useMemo<ColumnDef<PlantaPersonalData & { id: string }>[]>(() => [
        { id: 'select', header: ({ table }) => <Checkbox checked={table.getIsAllPageRowsSelected()} onCheckedChange={table.toggleAllPageRowsSelected} aria-label="Select all"/>, cell: ({ row }) => <Checkbox checked={row.getIsSelected()} onCheckedChange={row.toggleSelected} aria-label="Select row"/>, enableSorting: false, enableHiding: false },
        { accessorKey: 'identificacion', header: ({ column }) => <DataTableColumnHeader column={column} title="Identificación" /> },
        { accessorKey: 'nombres', header: ({ column }) => <DataTableColumnHeader column={column} title="Nombres" /> },
        { accessorKey: 'apellidos', header: ({ column }) => <DataTableColumnHeader column={column} title="Apellidos" /> },
        { accessorKey: 'descripcion_cargo', header: ({ column }) => <DataTableColumnHeader column={column} title="Cargo" /> },
        { accessorKey: 'correo', header: ({ column }) => <DataTableColumnHeader column={column} title="Correo" /> },
        { accessorKey: 'nombre_centro_costo', header: ({ column }) => <DataTableColumnHeader column={column} title="Dependencia" /> },
        { id: 'actions', enableHiding: false, cell: ({ row }) => (
            <div className="text-right">
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><span className="sr-only">Abrir menú</span><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => openEditDialog(row.original)}><Pencil className="mr-2 h-4 w-4" /> Editar</DropdownMenuItem>
                  <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setItemToDelete(row.original)}><Trash2 className="mr-2 h-4 w-4" /> Eliminar</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ),
        },
    ], [fetchPersonal]);

    const table = useReactTable({
        data: personal,
        columns,
        onSortingChange: setSorting,
        onColumnFiltersChange: setColumnFilters,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        getSortedRowModel: getSortedRowModel(),
        onColumnVisibilityChange: setColumnVisibility,
        onRowSelectionChange: setRowSelection,
        onGlobalFilterChange: setGlobalFilter,
        state: { sorting, columnFilters, columnVisibility, rowSelection, globalFilter }
    });
    
    const uniqueValues = useMemo(() => {
        const personalData = Array.isArray(personal) ? personal : [];
        const dependencias = [...new Set(personalData.map(p => p.nombre_centro_costo).filter(Boolean))].sort().map(d => ({label: d, value: d}));
        return { dependencias };
    }, [personal]);

    return (
        <TooltipProvider>
            <div className="w-full space-y-6">
                <PageHeader 
                    title="Planta de Personal"
                    description="Administra los registros de todos los empleados de la organización."
                >
                    <div className="flex items-center gap-2">
                        {Object.keys(rowSelection).length > 0 && (
                             <Button variant="destructive" size="sm" onClick={() => setItemToDelete({ id: 'multiple' } as any)}>
                                <Trash2 className="mr-2 h-4 w-4" /> Eliminar ({Object.keys(rowSelection).length})
                            </Button>
                        )}
                        <Button variant="outline" size="sm" onClick={handleImportClick}><FileUp className="mr-2 h-4 w-4"/>Importar</Button>
                        <Button variant="outline" size="sm" onClick={handleExport}><FileDown className="mr-2 h-4 w-4" />Exportar</Button>
                        <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".csv" />
                        <Button variant="outline" onClick={() => { setEditingPersonal(null); setIsFormOpen(true); }}><PlusCircle className="mr-2 h-4 w-4" />Nuevo Funcionario</Button>
                    </div>
                </PageHeader>
                
                <Card>
                     <CardHeader>
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="relative flex-1 min-w-[200px] sm:min-w-[250px]">
                                 <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Buscar..."
                                    value={globalFilter}
                                    onChange={(event) => setGlobalFilter(event.target.value)}
                                    className="pl-10 h-9 w-full"
                                />
                            </div>
                            <Select
                                value={(table.getColumn('nombre_centro_costo')?.getFilterValue() as string) ?? ''}
                                onValueChange={(value) => table.getColumn('nombre_centro_costo')?.setFilterValue(value === 'Todas' ? null : value) }
                            >
                                <SelectTrigger className="h-9 w-auto min-w-[200px]">
                                    <SelectValue placeholder="Filtrar por Dependencia..." />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Todas">Todas las Dependencias</SelectItem>
                                    {uniqueValues.dependencias.map(option => (
                                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <div className="ml-auto">
                                <DataTableViewOptions table={table} />
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    {table.getHeaderGroups().map(headerGroup => (
                                        <TableRow key={headerGroup.id}>
                                        {headerGroup.headers.map(header => (
                                            <TableHead key={header.id}>
                                            {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                                            </TableHead>
                                        ))}
                                        </TableRow>
                                    ))}
                                </TableHeader>
                                <TableBody>
                                    {loading ? (
                                        <TableRow><TableCell colSpan={columns.length} className="h-24 text-center">Cargando datos...</TableCell></TableRow>
                                    ) : table.getRowModel() && table.getRowModel().rows?.length ? (
                                        table.getRowModel().rows.map((row) => (
                                        <TableRow key={row.id} data-state={row.getIsSelected() && "selected"}>
                                            {row.getVisibleCells().map(cell => (
                                            <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                                            ))}
                                        </TableRow>
                                        ))
                                    ) : (
                                        <TableRow>
                                        <TableCell colSpan={columns.length} className="h-24 text-center">
                                            No se encontraron resultados.
                                        </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                     <CardFooter className="flex items-center justify-between py-4">
                        <div className="text-sm text-muted-foreground">
                            {table.getFilteredSelectedRowModel().rows.length} de {table.getFilteredRowModel().rows.length} fila(s) seleccionadas.
                        </div>
                         <div className="flex items-center space-x-2">
                             <Select
                                value={`${table.getState().pagination.pageSize}`}
                                onValueChange={(value) => table.setPageSize(Number(value))}
                             >
                                <SelectTrigger className="h-8 w-[70px]"><SelectValue placeholder={table.getState().pagination.pageSize} /></SelectTrigger>
                                <SelectContent side="top">{[10, 25, 50, 100].map((pageSize) => (<SelectItem key={pageSize} value={`${pageSize}`}>{pageSize}</SelectItem>))}
                                </SelectContent>
                             </Select>
                            <div className="text-sm text-muted-foreground">Página {table.getState().pagination.pageIndex + 1} de {table.getPageCount()}</div>
                            <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>Anterior</Button>
                            <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>Siguiente</Button>
                        </div>
                    </CardFooter>
                </Card>

                <AlertDialog open={!!itemToDelete} onOpenChange={(open) => !open && setItemToDelete(null)}>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                      <AlertDialogDescription>
                          {itemToDelete?.id === 'multiple'
                             ? `Esta acción eliminará permanentemente ${Object.keys(rowSelection).length} registros.`
                             : `Esta acción eliminará permanentemente el registro de <strong>${itemToDelete?.nombres} ${itemToDelete?.apellidos}</strong>.`
                          }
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
                
                <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                    <DialogContent className="max-w-2xl">
                        <DialogHeader>
                            <DialogTitle>{editingPersonal ? 'Editar Funcionario' : 'Añadir Nuevo Funcionario'}</DialogTitle>
                            <DialogDescription>
                                {editingPersonal ? 'Modifica los datos del funcionario.' : 'Completa los datos para registrar un nuevo empleado en la planta de personal.'}
                            </DialogDescription>
                        </DialogHeader>
                        <PersonalForm 
                            onSubmit={handleFormSubmit}
                            initialData={editingPersonal || undefined}
                            isLoading={isSaving}
                            className="py-4"
                        />
                         <DialogModalFooter>
                            <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>Cancelar</Button>
                            <Button type="submit" form="personal-form" disabled={isSaving}>
                                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                {editingPersonal ? 'Guardar Cambios' : 'Crear Funcionario'}
                            </Button>
                        </DialogModalFooter>
                    </DialogContent>
                </Dialog>

                <Dialog open={isImporting}>
                  <DialogContent onInteractOutside={(e) => e.preventDefault()} hideCloseButton>
                    <DialogHeader>
                      <DialogTitle>Importando Archivo</DialogTitle>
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

                {/* Import Preview Dialog */}
                <Dialog open={isImportPreviewOpen} onOpenChange={setIsImportPreviewOpen}>
                    <DialogContent className="max-w-4xl">
                        <DialogHeader>
                            <DialogTitle>Vista Previa de Importación</DialogTitle>
                            <DialogDescription>
                                Se encontraron {previewData.length} registros en &quot;{importFileName}&quot;. Por favor, revisa los datos a continuación antes de confirmar.
                            </DialogDescription>
                        </DialogHeader>
                        <ScrollArea className="max-h-[60vh] my-4">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Identificación</TableHead>
                                        <TableHead>Nombres</TableHead>
                                        <TableHead>Apellidos</TableHead>
                                        <TableHead>Cargo</TableHead>
                                        <TableHead>Correo</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {previewData.slice(0, 5).map((item, index) => (
                                        <TableRow key={index}>
                                            <TableCell>{item.identificacion}</TableCell>
                                            <TableCell>{item.nombres}</TableCell>
                                            <TableCell>{item.apellidos}</TableCell>
                                            <TableCell>{item.descripcion_cargo}</TableCell>
                                            <TableCell>{item.correo}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                             {previewData.length > 5 && (
                                <p className="text-sm text-muted-foreground text-center mt-2">... y {previewData.length - 5} más registros.</p>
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

export default function PlantaPersonalPage() {
    return (
        <AppShell>
            <PlantaPersonalPageComponent />
        </AppShell>
    )
}
