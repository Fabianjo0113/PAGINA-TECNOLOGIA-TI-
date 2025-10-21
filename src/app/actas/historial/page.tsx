"use client";

import { getActas, findActas } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from '@/components/ui/card';
import { Eye, Loader2, Search } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect, useMemo } from 'react';
import type { ActaData } from '@/lib/schema';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { type ColumnDef, getCoreRowModel, useReactTable, flexRender } from '@tanstack/react-table';
import { Input } from '@/components/ui/input';
import { format, addMonths, isPast, differenceInDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { DataTableColumnHeader } from '@/components/data-table-column-header';

export default function ActasHistorialPage() {
  const [allActas, setAllActas] = useState<(ActaData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalFilter, setGlobalFilter] = useState('');

  useEffect(() => {
    async function fetchAllActas() {
      setLoading(true);
      const actas = await getActas();
      setAllActas(actas);
      setLoading(false);
    }
    fetchAllActas();
  }, []);

  const getStatus = (fechaCreacion?: Date | string) => {
    if (!fechaCreacion) return { text: 'N/A', variant: 'default' as const, date: 'N/A' };
    const fecha = new Date(fechaCreacion);
    const proximoMantenimiento = addMonths(fecha, 6);
    const hoy = new Date();
    const diasParaVencer = differenceInDays(proximoMantenimiento, hoy);
    const proximoMantenimientoStr = format(proximoMantenimiento, 'dd/MM/yyyy');

    if (isPast(proximoMantenimiento)) {
      return { text: 'VENCIDA', variant: 'destructive' as const, date: proximoMantenimientoStr };
    }
    if (diasParaVencer <= 30) {
      return { text: 'PRÓXIMA', variant: 'secondary' as const, date: proximoMantenimientoStr };
    }
    return { text: 'OK', variant: 'outline' as const, date: proximoMantenimientoStr };
  };

  const statusClassMap: Record<'destructive' | 'secondary' | 'outline' | 'default', string> = {
    destructive: 'bg-red-100 text-red-700',
    secondary: 'bg-yellow-100 text-yellow-700',
    outline: 'bg-green-100 text-green-700',
    default: '',
  };

  const columns = useMemo<ColumnDef<ActaData & { id: string }>[]>(() => [
    { accessorKey: 'consecutivo', header: ({ column }) => <DataTableColumnHeader column={column} title="Consecutivo" /> },
    { accessorKey: 'fechaCreacion', header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha Creación" />, cell: ({ row }) => row.original.fechaCreacion ? format(new Date(row.original.fechaCreacion), 'dd/MM/yyyy HH:mm') : 'N/A' },
    { id: 'proximoMant', header: 'Próximo Mant.', cell: ({ row }) => {
        const status = getStatus(row.original.fechaCreacion);
        return <Badge className={cn("font-bold", statusClassMap[status.variant])}>{status.date} {status.text}</Badge>
    }},
    { accessorKey: 'nombreUsuario', header: ({ column }) => <DataTableColumnHeader column={column} title="Usuario" /> },
    { accessorKey: 'cedula', header: ({ column }) => <DataTableColumnHeader column={column} title="Cédula" /> },
    { accessorKey: 'sede', header: ({ column }) => <DataTableColumnHeader column={column} title="Sede" /> },
    { id: 'actions', cell: ({ row }) => (
        <Button size="sm" variant="outline" asChild>
            <Link href={`/actas/${row.original.id}`}><Eye className="mr-2 h-4 w-4"/>Ver</Link>
        </Button>
    )},
  ], []);

  const filteredData = useMemo(() => {
    if (!globalFilter) return allActas;
    const lowercasedFilter = globalFilter.toLowerCase();
    return allActas.filter(acta => 
        Object.values(acta).some(value => 
            String(value).toLowerCase().includes(lowercasedFilter)
        )
    );
  }, [allActas, globalFilter]);

  const table = useReactTable({
    data: filteredData,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="w-full space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Historial de Actas de Mantenimiento</CardTitle>
          <CardDescription>Consulta todas las actas generadas.</CardDescription>
        </CardHeader>
        <CardContent>
            <div className="flex justify-end mb-4">
                <div className="relative w-full max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                      placeholder="Filtrar registros..." 
                      value={globalFilter} 
                      onChange={(e) => setGlobalFilter(e.target.value)} 
                      className="pl-10 h-10"
                    />
                </div>
            </div>
            {loading ? (
                 <div className="text-center p-8 text-muted-foreground flex items-center justify-center h-64">
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Cargando actas...
                </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                    <TableHeader>
                      {table.getHeaderGroups().map((headerGroup) => (
                        <TableRow key={headerGroup.id}>
                          {headerGroup.headers.map((header) => (
                            <TableHead key={header.id} className="text-center">
                              {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                            </TableHead>
                          ))}
                        </TableRow>
                      ))}
                    </TableHeader>
                    <TableBody>
                        {table.getRowModel().rows?.length ? (
                          table.getRowModel().rows.map((row) => (
                            <TableRow key={row.id}>
                              {row.getVisibleCells().map((cell) => (
                                <TableCell key={cell.id} className="text-center">
                                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                </TableCell>
                              ))}
                            </TableRow>
                          ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={columns.length} className="h-24 text-center">No se encontraron actas.</TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
              </div>
            )}
        </CardContent>
      </Card>
    </div>
  );
}
