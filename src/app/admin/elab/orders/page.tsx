
"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { getOrders } from '@/lib/actions/elab-orders';
import type { OrderData } from '@/lib/schema';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Eye, Search, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { formatCurrency } from '@/lib/utils';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  useReactTable,
  type SortingState,
  type ColumnFiltersState,
  type RowSelectionState,
  type VisibilityState,
} from '@tanstack/react-table';
import { DataTableColumnHeader } from '@/components/data-table-column-header';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { DataTableViewOptions } from '@/components/data-table-view-options';
import { AppShell } from '@/components/app-shell';


const statusColors: { [key in OrderData['status']]: string } = {
    pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    processing: 'bg-blue-100 text-blue-800 border-blue-200',
    shipped: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    delivered: 'bg-green-100 text-green-800 border-green-200',
    cancelled: 'bg-red-100 text-red-800 border-red-200',
};

const statusLabels: { [key in OrderData['status']]: string } = {
    pending: 'Pendiente',
    processing: 'Procesando',
    shipped: 'Enviado',
    delivered: 'Entregado',
    cancelled: 'Cancelado',
};
const statusOptions = Object.entries(statusLabels).map(([value, label]) => ({ value, label }));

function AdminOrdersPageComponent() {
  const [orders, setOrders] = useState<(OrderData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const data = await getOrders();
      setOrders(data);
      setLoading(false);
    }
    fetchData();
  }, []);

  const columns: ColumnDef<OrderData & { id: string }>[] = useMemo(() => [
    { accessorKey: 'orderNumber', header: ({ column }) => <DataTableColumnHeader column={column} title="N° Pedido" /> },
    { accessorKey: 'userEmail', header: ({ column }) => <DataTableColumnHeader column={column} title="Cliente (Email)" /> },
    { 
      accessorKey: 'createdAt', 
      header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha" />,
      cell: ({ row }) => row.original.createdAt ? format(new Date(row.original.createdAt!), "dd MMM, yyyy", { locale: es }) : 'N/A'
    },
    { 
      accessorKey: 'totalPrice', 
      header: ({ column }) => <DataTableColumnHeader column={column} title="Total" />,
      cell: ({ row }) => formatCurrency(row.original.totalPrice)
    },
    { 
      accessorKey: 'status', 
      header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />,
      cell: ({ row }) => (
        <Badge variant="outline" className={statusColors[row.original.status]}>
            {statusLabels[row.original.status]}
        </Badge>
      ),
      filterFn: (row, id, value) => {
        return value === "all" ? true : row.getValue(id) === value
      },
    },
    {
      id: 'actions',
      cell: ({ row }) => (
        <Button asChild variant="outline" size="sm">
          <Link href={`/admin/elab/orders/${row.original.id}`}>
            <Eye className="mr-2 h-4 w-4" />Ver
          </Link>
        </Button>
      ),
    },
  ], []);

  const table = useReactTable({
    data: orders,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onGlobalFilterChange: setGlobalFilter,
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: setColumnVisibility,
    state: { sorting, columnFilters, globalFilter, rowSelection, columnVisibility },
  });

  return (
    <div className="w-full space-y-6">
      <PageHeader title="Historial de Pedidos" description="Administra y consulta todos los pedidos realizados en la tienda e-lab." />
      
      <Card>
        <CardHeader className="p-4">
           <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px] sm:min-w-[250px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Buscar por N° de pedido, cliente..."
                      value={globalFilter}
                      onChange={(event) => setGlobalFilter(event.target.value)}
                      className="pl-10 h-9 w-full"
                    />
                </div>
                <div className="w-auto min-w-[150px]">
                    <Select
                        value={(table.getColumn('status')?.getFilterValue() as string) ?? 'all'}
                        onValueChange={(value) => table.getColumn('status')?.setFilterValue(value === 'all' ? null : value)}
                    >
                        <SelectTrigger className="h-9">
                            <SelectValue placeholder="Filtrar por estado..." />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Todos los Estados</SelectItem>
                            {statusOptions.map((option) => (
                                <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="ml-auto">
                    <DataTableViewOptions table={table} />
                </div>
            </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="table-responsive">
            <Table>
              <TableHeader>{table.getHeaderGroups().map((headerGroup) => (<TableRow key={headerGroup.id}>{headerGroup.headers.map((header) => (<TableHead key={header.id}>{header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}</TableHead>))}</TableRow>))}</TableHeader>
              <TableBody>
                {loading ? (
                    <TableRow><TableCell colSpan={columns.length} className="h-24 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin"/></TableCell></TableRow>
                ) : table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => (<TableRow key={row.id} data-state={row.getIsSelected() && "selected"}>{row.getVisibleCells().map((cell) => (<TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>))}</TableRow>))
                ) : (
                  <TableRow><TableCell colSpan={columns.length} className="h-24 text-center">No se encontraron pedidos.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
        <CardFooter className="flex items-center justify-between py-4">
            <div className="text-sm text-muted-foreground">
                {table.getFilteredSelectedRowModel().rows.length} de{" "}
                {table.getFilteredRowModel().rows.length} fila(s) seleccionadas.
            </div>
            <div className="flex items-center space-x-2">
                 <Select
                    value={`${table.getState().pagination.pageSize}`}
                    onValueChange={(value) => {
                      table.setPageSize(Number(value))
                    }}
                  >
                    <SelectTrigger className="h-8 w-[120px]">
                      <SelectValue placeholder={`${table.getState().pagination.pageSize} por página`} />
                    </SelectTrigger>
                    <SelectContent side="top">
                      {[10, 25, 50, 100].map((pageSize) => (
                        <SelectItem key={pageSize} value={`${pageSize}`}>
                          {`${pageSize} por página`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                 <div className="text-sm text-muted-foreground">
                   Página {table.getState().pagination.pageIndex + 1} de {table.getPageCount()}
                </div>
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

export default function AdminOrdersPage() {
  return (
    <AppShell>
      <AdminOrdersPageComponent />
    </AppShell>
  );
}
