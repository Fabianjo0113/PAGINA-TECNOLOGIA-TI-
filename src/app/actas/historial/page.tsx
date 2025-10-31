
"use client";

import { useEffect, useState, useMemo } from 'react';
import { getActas } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { Eye, FileText, FilePlus, Pencil, Loader2, Info, MoreHorizontal } from 'lucide-react';
import Link from 'next/link';
import type { ActaData } from '@/lib/schema';
import { type ColumnDef, type SortingState, getCoreRowModel, getSortedRowModel, getPaginationRowModel, useReactTable, flexRender } from '@tanstack/react-table';
import { DataTableColumnHeader } from '@/components/data-table-column-header';
import { Input } from '@/components/ui/input';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";


export default function ActasHistorialPage() {
  const [actas, setActas] = useState<(ActaData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);

  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');

  const fetchActas = async () => {
    setLoading(true);
    const data = await getActas();
    setActas(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchActas();
  }, []);
  
  const columns = useMemo<ColumnDef<ActaData & { id: string }>[]>(() => [
    { accessorKey: 'consecutivo', header: ({ column }) => <DataTableColumnHeader column={column} title="Consecutivo" />, cell: ({ row }) => <div>{row.getValue('consecutivo')}</div> },
    { 
      accessorKey: 'fechaCreacion', 
      header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha Creación" />, 
      cell: ({ row }) => {
        const fecha = row.getValue('fechaCreacion');
        return fecha ? format(new Date(fecha as string), 'dd/MM/yyyy HH:mm') : 'N/A';
      },
      enableSorting: true
    },
    { accessorKey: 'nombreUsuario', header: ({ column }) => <DataTableColumnHeader column={column} title="Usuario" />, cell: ({ row }) => <div>{row.getValue('nombreUsuario')}</div> },
    { accessorKey: 'cedula', header: ({ column }) => <DataTableColumnHeader column={column} title="Cédula" />, cell: ({ row }) => <div>{row.getValue('cedula')}</div> },
    { accessorKey: 'sede', header: ({ column }) => <DataTableColumnHeader column={column} title="Sede" />, cell: ({ row }) => <div>{row.getValue('sede')}</div> },
    { accessorKey: 'status', header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />, cell: ({ row }) => <div className="capitalize">{row.getValue('status')}</div> },
    {
      id: 'actions',
      enableHiding: false,
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-2">
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="h-8 w-8 p-0">
                        <span className="sr-only">Abrir menú</span>
                        <MoreHorizontal className="h-4 w-4" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                        <Link href={`/actas/${row.original.id}`}>
                            <Eye className="mr-2 h-4 w-4" /> Ver
                        </Link>
                    </DropdownMenuItem>
                    {row.original.status === 'Borrador' && (
                        <DropdownMenuItem asChild>
                            <Link href={`/crear-acta?editId=${row.original.id}`}>
                                <Pencil className="mr-2 h-4 w-4" /> Editar Borrador
                            </Link>
                        </DropdownMenuItem>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
      ),
    },
  ], []);
  
  const filteredData = useMemo(() => {
    if (!globalFilter) return actas;
    const lowercasedFilter = globalFilter.toLowerCase();
    return actas.filter(acta =>
      Object.values(acta).some(value => 
        String(value).toLowerCase().includes(lowercasedFilter)
      )
    );
  }, [actas, globalFilter]);

  const table = useReactTable({
    data: filteredData,
    columns,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    state: {
      sorting,
    },
  });

  return (
    <div className="w-full space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold tracking-tight">Historial de Actas de Mantenimiento</h1>
            <Dialog>
                <DialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                        <Info className="h-5 w-5 text-muted-foreground" />
                    </Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Historial de Actas</DialogTitle>
                        <DialogDescription>
                            Aquí puedes ver, buscar y gestionar todas las actas de mantenimiento preventivo.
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
          <Link href="/crear-acta">
            <FilePlus className="mr-2 h-4 w-4" /> Nueva Acta
          </Link>
        </Button>
      </header>

      <Card>
        <CardHeader>
           <Input
                placeholder="Filtrar registros..."
                value={globalFilter}
                onChange={(event) => setGlobalFilter(event.target.value)}
                className="max-w-sm"
            />
        </CardHeader>
        <CardContent className="p-0">
          <div className="rounded-md border">
            <Table>
                <TableHeader>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id}>
                      {headerGroup.headers.map((header) => (
                        <TableHead key={header.id}>
                          {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                        </TableHead>
                      ))}
                    </TableRow>
                  ))}
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={columns.length} className="h-24 text-center">
                        <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                      </TableCell>
                    </TableRow>
                  ) : table.getRowModel().rows?.length ? (
                    table.getRowModel().rows.map((row) => (
                      <TableRow key={row.id} data-state={row.getIsSelected() && "selected"}>
                        {row.getVisibleCells().map((cell) => (
                          <TableCell key={cell.id}>
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={columns.length} className="h-24 text-center">No se encontraron resultados.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
            </Table>
          </div>
        </CardContent>
         <CardFooter className="flex items-center justify-end space-x-2 py-4">
            <div className="flex-1 text-sm text-muted-foreground">
                {table.getFilteredRowModel().rows.length} de {actas.length} acta(s).
            </div>
            <div className="space-x-2">
                <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>Anterior</Button>
                <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>Siguiente</Button>
            </div>
        </CardFooter>
      </Card>
    </div>
  );
}
