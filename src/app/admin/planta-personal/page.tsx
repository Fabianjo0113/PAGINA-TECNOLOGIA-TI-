
"use client";

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { getPlantaPersonal, deletePlantaPersonal, type PlantaPersonalData } from '@/lib/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Eye, Pencil, Trash2, FilePlus, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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
import { type ColumnDef, type SortingState, type ColumnFiltersState, type VisibilityState, getCoreRowModel, getFilteredRowModel, getSortedRowModel, getPaginationRowModel, useReactTable, flexRender } from '@tanstack/react-table';
import { Input } from '@/components/ui/input';
import { DataTableViewOptions } from '@/components/data-table-view-options';
import { DataTableColumnHeader } from '@/components/data-table-column-header';
import { PageHeader } from '@/components/page-header';

export default function PlantaPersonalPage() {
    const [personal, setPersonal] = useState<(PlantaPersonalData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [itemToDelete, setItemToDelete] = useState<PlantaPersonalData | null>(null);
    const { toast } = useToast();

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
                    <Button>
                        <FilePlus className="mr-2 h-4 w-4"/>
                        Importar desde CSV
                    </Button>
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
        </div>
    );
}
