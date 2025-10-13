"use client";

import { useEffect, useMemo, useState } from 'react';
import { getEntregaRetiroActas } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { Eye, PackageOpenIcon, Pencil, Loader2, Info, Search } from 'lucide-react';
import Link from 'next/link';
import type { EntregaRetiroActaData } from '@/lib/schema';
import { type ColumnDef, type SortingState, getCoreRowModel, getSortedRowModel, useReactTable, flexRender } from '@tanstack/react-table';
import { DataTableColumnHeader } from '@/components/data-table-column-header';
import { Input } from '@/components/ui/input';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter as DialogModalFooter,
  DialogClose,
  DialogTrigger,
} from "@/components/ui/dialog";

export default function ActasEntregaRetiroListPage() {
  const [actas, setActas] = useState<(EntregaRetiroActaData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);

  const [sorting, setSorting] = useState<SortingState>([]);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchActas = async () => {
    setLoading(true);
    const data = await getEntregaRetiroActas();
    setActas(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchActas();
  }, []);

  const filteredActas = useMemo(() => {
    if (!searchTerm) return actas;
    const lowercasedTerm = searchTerm.toLowerCase();
    return actas.filter(acta =>
      acta.consecutivo?.toLowerCase().includes(lowercasedTerm) ||
      acta.nombreUsuario?.toLowerCase().includes(lowercasedTerm) ||
      acta.cedulaUsuario?.includes(lowercasedTerm) ||
      acta.tipoActa?.toLowerCase().includes(lowercasedTerm)
    );
  }, [actas, searchTerm]);

  const sortedActas = useMemo(() => {
    const sortableItems = [...filteredActas];
    if (sorting.length > 0) {
      const sortConfig = sorting[0];
      sortableItems.sort((a, b) => {
        const aValue = (a as any)[sortConfig.id];
        const bValue = (b as any)[sortConfig.id];
        if (aValue === null || aValue === undefined) return 1;
        if (bValue === null || bValue === undefined) return -1;
        
        let comparison = 0;
        if (typeof aValue === 'string' && typeof bValue === 'string') {
            comparison = aValue.localeCompare(bValue);
        } else if (aValue instanceof Date && bValue instanceof Date) {
            comparison = aValue.getTime() - bValue.getTime();
        }

        return sortConfig.desc ? -comparison : comparison;
      });
    }
    return sortableItems;
  }, [filteredActas, sorting]);

  const columns = useMemo<ColumnDef<EntregaRetiroActaData & { id: string }>[]>(() => [
    { accessorKey: 'consecutivo', header: ({ column }) => <DataTableColumnHeader column={column} title="Consecutivo" />, cell: ({ row }) => <div>{row.getValue('consecutivo')}</div>, enableSorting: true },
    { 
      accessorKey: 'fechaCreacion', 
      header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha Creación" />, 
      cell: ({ row }) => {
        const fecha = row.getValue('fechaCreacion');
        return fecha ? format(new Date(fecha as string), 'dd/MM/yyyy HH:mm') : 'N/A';
      },
      enableSorting: true
    },
    { accessorKey: 'nombreUsuario', header: ({ column }) => <DataTableColumnHeader column={column} title="Usuario" />, cell: ({ row }) => <div>{row.getValue('nombreUsuario')}</div>, enableSorting: true },
    { accessorKey: 'cedulaUsuario', header: ({ column }) => <DataTableColumnHeader column={column} title="Cédula" />, cell: ({ row }) => <div>{row.getValue('cedulaUsuario')}</div>, enableSorting: true },
    { accessorKey: 'tipoActa', header: ({ column }) => <DataTableColumnHeader column={column} title="Tipo Acta" />, cell: ({ row }) => <div className="capitalize">{row.getValue('tipoActa')}</div>, enableSorting: true },
    {
      id: 'actions',
      enableHiding: false,
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href={`/actas-entrega-retiro/${row.original.id}`}>
              <Eye className="mr-2 h-4 w-4" /> Ver
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link href={`/actas-entrega-retiro/${row.original.id}/edit`}>
              <Pencil className="mr-2 h-4 w-4" /> Editar
            </Link>
          </Button>
        </div>
      ),
    },
  ], []);

  const table = useReactTable({
    data: sortedActas,
    columns,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    state: {
      sorting,
    },
  });

  return (
    <div className="w-full space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">
              Historial de Actas (Entrega/Retiro)
            </h1>
            <Dialog>
            <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                    <Info className="h-5 w-5 text-muted-foreground" />
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Historial de Actas (Entrega/Retiro)</DialogTitle>
                    <DialogDescription>
                        Consulta el registro de todos los movimientos de equipos.
                    </DialogDescription>
                </DialogHeader>
                 <DialogModalFooter>
                    <DialogClose asChild>
                        <Button type="button">Cerrar</Button>
                    </DialogClose>
                </DialogModalFooter>
            </DialogContent>
          </Dialog>
        </div>
        <Button asChild>
          <Link href="/entrega-retiro-equipos">
            <PackageOpenIcon className="mr-2 h-4 w-4" /> Nueva Acta
          </Link>
        </Button>
      </header>

      <Card>
        <CardHeader>
           <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Filtrar registros..."
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    className="pl-8 max-w-sm"
                />
            </div>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="w-full whitespace-nowrap">
            <div className="max-h-[60vh] overflow-y-auto">
              <Table className="min-w-full table-fixed">
                <TableHeader className="sticky top-0 bg-card z-10">
                  {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id}>
                      {headerGroup.headers.map((header, index) => (
                        <TableHead key={header.id} className={cn(index === columns.length -1 && "sticky right-0 bg-card z-20")}>
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext()
                              )}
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
                      <TableRow
                        key={row.id}
                        data-state={row.getIsSelected() && "selected"}
                      >
                        {row.getVisibleCells().map((cell, index) => (
                          <TableCell key={cell.id} className={cn(index === columns.length -1 && "sticky right-0 bg-card z-10")}>
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext()
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={columns.length}
                        className="h-24 text-center"
                      >
                        No se encontraron resultados.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
             <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
