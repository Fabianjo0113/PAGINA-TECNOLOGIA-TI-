
"use client";

import { getInformesTecnicos } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Eye, FilePlus, Search, Info, MoreHorizontal } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, useMemo } from 'react';
import { type InformeTecnicoData } from '@/lib/schema';
import InformeTecnicoLoading from './loading';
import { type ColumnDef, type SortingState, type ColumnFiltersState, type VisibilityState, getCoreRowModel, getFilteredRowModel, getSortedRowModel, useReactTable, flexRender } from '@tanstack/react-table';
import { Input } from '@/components/ui/input';
import { DataTableViewOptions } from '@/components/data-table-view-options';
import { DataTableColumnHeader } from '@/components/data-table-column-header';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  DialogTrigger,
} from "@/components/ui/dialog";

export default function HistorialInformesPage() {
  const [informes, setInformes] = useState<(InformeTecnicoData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);

  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [globalFilter, setGlobalFilter] = useState('');

  const fetchInformes = async () => {
    setLoading(true);
    const data = await getInformesTecnicos();
    setInformes(data);
    setLoading(false);
  }

  useEffect(() => {
    fetchInformes();
  }, []);

  const columns = useMemo<ColumnDef<InformeTecnicoData & { id: string }>[]>(() => [
    { accessorKey: 'consecutivo', header: ({ column }) => <DataTableColumnHeader column={column} title="Consecutivo" />, cell: ({ row }) => <div className="font-medium">{row.getValue('consecutivo') || 'N/A'}</div> },
    { accessorKey: 'fechaInforme', header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha Informe" />, cell: ({ row }) => {
        const fecha = row.getValue('fechaInforme') as string;
        return fecha ? format(new Date(fecha), 'dd/MM/yyyy') : 'N/A';
      }
    },
    { accessorKey: 'nombreTrabajador', header: ({ column }) => <DataTableColumnHeader column={column} title="Trabajador" />, cell: ({ row }) => <div>{row.getValue('nombreTrabajador') || 'N/A'}</div> },
    { accessorKey: 'documentoIdentidad', header: ({ column }) => <DataTableColumnHeader column={column} title="Cédula" />, cell: ({ row }) => <div>{row.getValue('documentoIdentidad') || 'N/A'}</div> },
    { accessorKey: 'lugarEvento', header: ({ column }) => <DataTableColumnHeader column={column} title="Lugar Evento" />, cell: ({ row }) => <div>{row.getValue('lugarEvento') || 'N/A'}</div> },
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
                <Link href={`/gestion-actas/informe-tecnico/${row.original.id}`}>
                  <Eye className="mr-2 h-4 w-4" /> Ver
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ], []);

  const table = useReactTable({
    data: informes,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onGlobalFilterChange: setGlobalFilter,
    state: { sorting, columnFilters, columnVisibility, globalFilter }
  });

  if (loading) {
    return <InformeTecnicoLoading />;
  }

  return (
    <div className="w-full space-y-6">
       <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold tracking-tight">Historial de Informes Técnicos</h1>
          <Dialog>
            <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                    <Info className="h-5 w-5 text-muted-foreground" />
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Historial de Informes</DialogTitle>
                    <DialogDescription>
                        Consulta todos los informes técnicos generados por el equipo de soporte.
                    </DialogDescription>
                </DialogHeader>
                 <DialogFooter>
                    <DialogClose asChild>
                        <Button type="button">Cerrar</Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
        <Button asChild>
          <Link href="/gestion-actas/informe-tecnico">
            <FilePlus className="mr-2 h-4 w-4" /> Nuevo Informe
          </Link>
        </Button>
      </header>

      <Card>
        <CardHeader>
           <div className="flex items-center justify-between">
                <Input
                    placeholder="Filtrar registros..."
                    value={globalFilter ?? ''}
                    onChange={(event) => setGlobalFilter(String(event.target.value))}
                    className="max-w-sm"
                />
                <DataTableViewOptions table={table} />
            </div>
        </CardHeader>
        <CardContent>
             <div className="rounded-md border">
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
                    {table.getRowModel().rows?.length ? (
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
                {table.getFilteredSelectedRowModel().rows.length} de{" "}
                {table.getFilteredRowModel().rows.length} fila(s) seleccionadas.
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
    </div>
  );
}
