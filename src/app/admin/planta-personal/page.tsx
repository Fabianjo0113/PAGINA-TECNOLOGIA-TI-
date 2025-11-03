
"use client";

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { getPlantaPersonal, deletePlantaPersonal, type PlantaPersonalData, importPlantaPersonal } from '@/lib/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Eye, Pencil, Trash2, FilePlus, UserPlus, FileUp, Loader2, FileDown } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { type ColumnDef, type SortingState, type ColumnFiltersState, type VisibilityState, getCoreRowModel, getFilteredRowModel, getSortedRowModel, getPaginationRowModel, useReactTable, flexRender } from '@tanstack/react-table';
import { Input } from '@/components/ui/input';
import { DataTableViewOptions } from '@/components/data-table-view-options';
import { DataTableColumnHeader } from '@/components/data-table-column-header';
import { PageHeader } from '@/components/page-header';
import { useRef } from 'react';
import Papa from 'papaparse';
import { saveAs } from 'file-saver';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export default function PlantaPersonalPage() {
    const [personal, setPersonal] = useState<(PlantaPersonalData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [itemToDelete, setItemToDelete] = useState<(PlantaPersonalData & { id: string }) | null>(null);
    const { toast } = useToast();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isImporting, setIsImporting] = useState(false);
    const [importProgress, setImportProgress] = useState(0);
    const [importFileName, setImportFileName] = useState("");

    const [sorting, setSorting] = useState<SortingState>([]);
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
    const [globalFilter, setGlobalFilter] = useState('');

    const fetchPersonal = useCallback(async () => {
        setLoading(true);
        const data = await getPlantaPersonal();
        setPersonal(data);
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchPersonal();
    }, [fetchPersonal]);

    const handleDelete = async () => {
        if (!itemToDelete || !itemToDelete.id) return;
        const result = await deletePlantaPersonal(itemToDelete.id);
        if (result.success) {
            toast({ title: "Registro Eliminado", description: `El registro de ${itemToDelete.nombres} ha sido eliminado.` });
            await fetchPersonal();
        } else {
            toast({ title: "Error", description: result.error || "No se pudo eliminar el registro.", variant: "destructive" });
        }
        setItemToDelete(null);
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };
    
    const handleExport = () => {
        const dataToExport = personal.map(p => ({
            'identificación': p.identificacion,
            'nombres': p.nombres,
            'apellidos': p.apellidos,
            'tipo_contrato': p.tipoContrato,
            'fecha_contrato': p.fechaContrato ? new Date(p.fechaContrato).toISOString().split('T')[0] : '',
            'fecha_vencimiento': p.fechaVencimiento ? new Date(p.fechaVencimiento).toISOString().split('T')[0] : '',
            'descripcion_cargo': p.descripcionCargo,
            'cargo': p.cargo,
            'centro_costo': p.centroCosto,
            'nombre_centro_costo': p.nombreCentroCosto,
            'correo': p.correo,
        }));

        const csv = Papa.unparse(dataToExport, {
            quotes: true,
            delimiter: ",",
            header: true,
        });

        const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
        saveAs(blob, 'planta_de_personal.csv');
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setImportFileName(file.name);
        setIsImporting(true);
        setImportProgress(0);

        Papa.parse<any>(file, {
            header: true,
            skipEmptyLines: true,
            complete: async (results) => {
                if (results.errors.length) {
                    toast({ title: "Error de Importación", description: `Error al leer CSV: ${results.errors[0].message}`, variant: "destructive" });
                    setIsImporting(false);
                    return;
                }

                try {
                    const dataToImport: PlantaPersonalData[] = results.data.map(row => ({
                        identificacion: row['identificación'] || '', // Corrected field name
                        nombres: row['nombres'] || '',
                        apellidos: row['apellidos'] || '',
                        tipoContrato: row['tipo_contrato'] || '',
                        fechaContrato: row['fecha_contrato'] ? new Date(row['fecha_contrato']) : undefined,
                        fechaVencimiento: row['fecha_vencimiento'] ? new Date(row['fecha_vencimiento']) : undefined,
                        descripcionCargo: row['descripcion_cargo'] || '',
                        cargo: row['cargo'] || '',
                        centroCosto: row['centro_costo'] || '',
                        nombreCentroCosto: row['nombre_centro_costo'] || '',
                        correo: row['correo'] || '',
                    }));

                    const BATCH_SIZE = 100;
                    let createdCount = 0;
                    let updatedCount = 0;

                    for (let i = 0; i < dataToImport.length; i += BATCH_SIZE) {
                        const batchData = dataToImport.slice(i, i + BATCH_SIZE);
                        const result = await importPlantaPersonal(batchData);
                        
                        if (!result.success) {
                            throw new Error(result.error || `Error en el lote que comienza en la fila ${i + 2}.`);
                        }
                        
                        createdCount += result.createdCount || 0;
                        updatedCount += result.updatedCount || 0;
                        setImportProgress(((i + batchData.length) / dataToImport.length) * 100);
                    }

                    let description = '';
                    if (createdCount > 0 && updatedCount > 0) {
                        description = `Se crearon ${createdCount} nuevos registros y se actualizaron ${updatedCount}.`;
                    } else if (createdCount > 0) {
                        description = `${createdCount} nuevos registros fueron importados.`;
                    } else if (updatedCount > 0) {
                        description = `${updatedCount} registros existentes fueron actualizados.`;
                    } else {
                        description = 'No se realizaron cambios. Los datos pueden estar ya actualizados.';
                    }
                    toast({ title: "Importación Completa", description });
                    fetchPersonal();

                } catch (error: any) {
                    toast({ title: "Error de Importación", description: error.message || "No se pudo procesar el archivo.", variant: "destructive" });
                } finally {
                    setTimeout(() => setIsImporting(false), 1500);
                }
            },
            error: (error: Error) => {
                toast({ title: "Error al leer archivo", description: error.message, variant: "destructive" });
                setIsImporting(false);
            }
        });

        if (event.target) event.target.value = '';
    };

    const columns = useMemo<ColumnDef<PlantaPersonalData & { id: string }>[]>(() => [
        { accessorKey: 'identificacion', header: ({ column }) => <DataTableColumnHeader column={column} title="Identificación" /> },
        { accessorKey: 'nombres', header: ({ column }) => <DataTableColumnHeader column={column} title="Nombres" /> },
        { accessorKey: 'apellidos', header: ({ column }) => <DataTableColumnHeader column={column} title="Apellidos" /> },
        { accessorKey: 'cargo', header: ({ column }) => <DataTableColumnHeader column={column} title="Cargo" /> },
        { accessorKey: 'correo', header: ({ column }) => <DataTableColumnHeader column={column} title="Correo" /> },
        {
          id: 'actions',
          enableHiding: false,
          cell: ({ row }) => (
            <div className="text-right">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="h-8 w-8 p-0">
                    <span className="sr-only">Abrir menú</span>
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem asChild>
                    <Link href={`/admin/planta-personal/${row.original.id}/edit`}>
                      <Pencil className="mr-2 h-4 w-4" /> Editar
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setItemToDelete(row.original)}>
                    <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ),
        },
    ], []);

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
        onGlobalFilterChange: setGlobalFilter,
        state: { sorting, columnFilters, columnVisibility, globalFilter }
    });

    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Planta de Personal"
                description="Administra los registros de todos los empleados de la organización."
            />
             <div className="flex justify-between items-center">
                <Input
                    placeholder="Filtrar registros..."
                    value={globalFilter ?? ''}
                    onChange={(event) => setGlobalFilter(String(event.target.value))}
                    className="max-w-sm"
                />
                <div className="flex gap-2">
                    <DataTableViewOptions table={table} />
                    <Button asChild>
                        <Link href="/admin/planta-personal/new">
                            <UserPlus className="mr-2 h-4 w-4"/>
                            Nuevo Funcionario
                        </Link>
                    </Button>
                    <Button variant="outline" onClick={handleImportClick}>
                        <FileUp className="mr-2 h-4 w-4"/>
                        Importar desde CSV
                    </Button>
                     <Button variant="outline" onClick={handleExport}>
                        <FileDown className="mr-2 h-4 w-4" />
                        Exportar a CSV
                    </Button>
                    <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".csv" />
                </div>
            </div>
            
            <Card>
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
                                ) : table.getRowModel().rows?.length ? (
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
                 <CardFooter className="flex items-center justify-end space-x-2 py-4">
                    <div className="flex-1 text-sm text-muted-foreground">
                        {table.getFilteredRowModel().rows.length} registro(s).
                    </div>
                    <div className="space-x-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => table.previousPage()}
                            disabled={!table.getCanPreviousPage()}
                        >
                            Anterior
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => table.nextPage()}
                            disabled={!table.getCanNextPage()}
                        >
                            Siguiente
                        </Button>
                    </div>
                </CardFooter>
            </Card>

            <AlertDialog open={!!itemToDelete} onOpenChange={(open) => !open && setItemToDelete(null)}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta acción eliminará permanentemente el registro de <strong>{itemToDelete?.nombres} {itemToDelete?.apellidos}</strong>.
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

            <Dialog open={isImporting} onOpenChange={setIsImporting}>
              <DialogContent onInteractOutside={(e) => e.preventDefault()}>
                <DialogHeader>
                  <DialogTitle>Importando Archivo</DialogTitle>
                  <DialogDescription>
                    Cargando <span className="font-semibold text-primary">{importFileName}</span>... por favor espere.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-2 py-4">
                  <Progress value={importProgress} className="w-full" />
                  <p className="text-sm text-muted-foreground text-center">{Math.round(importProgress)}%</p>
                </div>
              </DialogContent>
            </Dialog>
        </div>
    );
}
