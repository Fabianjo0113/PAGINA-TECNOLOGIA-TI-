
"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { getViaticos } from '@/lib/actions';
import type { ViaticosData } from '@/lib/schema';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Eye, Search, Loader2, Download, FileDown, FileText } from 'lucide-react';
import Link from 'next/link';
import { format, startOfDay, endOfDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { formatCurrency } from '@/lib/utils';
import Papa from 'papaparse';
import { saveAs } from 'file-saver';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import type { UserOptions } from 'jspdf-autotable';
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
import { DateRangePicker } from '@/components/ui/date-range-picker';
import type { DateRange } from 'react-day-picker';
import ViaticosReportesLoading from './loading';
import { regions } from '@/lib/regional-data';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';


const statusColors: { [key in NonNullable<ViaticosData['status']>]: string } = {
  'Pendiente': 'bg-yellow-100 text-yellow-800 border-yellow-200',
  'Aprobado (Pendiente)': 'bg-orange-100 text-orange-800 border-orange-200',
  'Aprobado por Lider': 'bg-blue-100 text-blue-800 border-blue-200',
  'Aprobado por Gerencia': 'bg-sky-100 text-sky-800 border-sky-200',
  'Rechazado': 'bg-red-100 text-red-800 border-red-200',
  'Programado': 'bg-purple-100 text-purple-800 border-purple-200',
  'Pagado': 'bg-green-100 text-green-800 border-green-200',
};

const statusLabels: { [key in NonNullable<ViaticosData['status']>]: string } = {
  'Pendiente': 'Pendiente',
  'Aprobado (Pendiente)': 'Aprobado (Pendiente)',
  'Aprobado por Lider': 'Aprobado por Líder',
  'Aprobado por Gerencia': 'Aprobado por Gerencia',
  'Rechazado': 'Rechazado',
  'Programado': 'Programado',
  'Pagado': 'Pagado',
};

const calculateTotal = (items: ViaticosData['items']) => {
    if (!items) return 0;
    return items.reduce((total, item) => total + (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0), 0);
};

const uniqueRegionales = ['Todos', ...regions.flatMap(r => r.subRegions ? r.subRegions.map(s => s.name) : r.name).filter(name => name !== 'General')];

interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: UserOptions) => jsPDF;
}

export default function ViaticosReportesPage() {
  const [viaticos, setViaticos] = useState<(ViaticosData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const { toast } = useToast();

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const data = await getViaticos();
      setViaticos(data);
      setLoading(false);
    }
    fetchData();
  }, []);

  const filteredData = useMemo(() => {
    if (!dateRange || (!dateRange.from && !dateRange.to)) {
      return viaticos;
    }
    const from = dateRange.from ? startOfDay(dateRange.from) : undefined;
    const to = dateRange.to ? endOfDay(dateRange.to) : from ? endOfDay(from) : undefined;
    return viaticos.filter(v => {
      const vDate = new Date(v.fecha as string);
      return (!from || vDate >= from) && (!to || vDate <= to);
    });
  }, [viaticos, dateRange]);

  const columns: ColumnDef<ViaticosData & { id: string }>[] = useMemo(() => [
    { accessorKey: 'consecutivo', header: ({ column }) => <DataTableColumnHeader column={column} title="Consecutivo" /> },
    { accessorKey: 'fecha', header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha" />, cell: ({ row }) => row.original.fecha ? format(new Date(row.original.fecha), "dd MMM, yyyy", { locale: es }) : 'N/A' },
    { accessorKey: 'nombreTrabajador', header: ({ column }) => <DataTableColumnHeader column={column} title="Solicitante" /> },
    { accessorKey: 'regional', header: ({ column }) => <DataTableColumnHeader column={column} title="Regional" /> },
    { accessorKey: 'total', header: ({ column }) => <DataTableColumnHeader column={column} title="Total" />, cell: ({ row }) => formatCurrency(calculateTotal(row.original.items)) },
    { accessorKey: 'status', header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />, cell: ({ row }) => <Badge variant="outline" className={cn(statusColors[row.original.status!])}>{statusLabels[row.original.status!]}</Badge> },
    { id: 'actions', cell: ({ row }) => <Button asChild variant="outline" size="sm"><Link href={`/financiera/viaticos/${row.original.id}`}><Eye className="mr-2 h-4 w-4" />Ver</Link></Button> },
  ], []);

  const table = useReactTable({
    data: filteredData,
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

  const handleExportCsv = () => {
    const dataToExport = table.getFilteredRowModel().rows.map(row => ({
        Consecutivo: row.original.consecutivo,
        Fecha: row.original.fecha ? format(new Date(row.original.fecha), 'yyyy-MM-dd') : '',
        Solicitante: row.original.nombreTrabajador,
        Cedula: row.original.documentoIdentidad,
        Cargo: row.original.cargo,
        Regional: row.original.regional,
        Destinos: row.original.items.map(i => i.destino).join(', '),
        Total: calculateTotal(row.original.items),
        Estado: row.original.status,
    }));
    
    if(dataToExport.length === 0){
        toast({ title: "Sin Datos", description: "No hay datos para exportar con los filtros actuales.", variant: "default" });
        return;
    }

    const csv = Papa.unparse(dataToExport, { header: true, delimiter: ";" });
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, `reporte_viaticos_${format(new Date(), 'yyyy-MM-dd')}.csv`);
  };

  const handleExportPdf = () => {
    const doc = new jsPDF() as jsPDFWithAutoTable;
    const tableData = table.getFilteredRowModel().rows.map(row => ({
        consecutivo: row.original.consecutivo || '',
        fecha: row.original.fecha ? format(new Date(row.original.fecha), 'yyyy-MM-dd') : '',
        solicitante: row.original.nombreTrabajador || '',
        regional: row.original.regional || '',
        total: formatCurrency(calculateTotal(row.original.items)),
        estado: row.original.status || '',
    }));

    if (tableData.length === 0) {
      toast({ title: "Sin Datos", description: "No hay datos para exportar con los filtros actuales.", variant: "default" });
      return;
    }

    doc.text("Reporte de Viáticos", 14, 15);
    doc.autoTable({
        startY: 20,
        head: [['Consecutivo', 'Fecha', 'Solicitante', 'Regional', 'Total', 'Estado']],
        body: tableData.map(Object.values),
    });
    doc.save(`reporte-viaticos-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
  };

  if (loading) {
    return <ViaticosReportesLoading />;
  }

  return (
    <div className="w-full space-y-6">
      <PageHeader title="Reporte de Viáticos" description="Filtra, analiza y exporta los datos de todas las solicitudes de viáticos.">
          <div className="flex gap-2">
            <Button onClick={handleExportCsv} variant="outline">
                <FileDown className="mr-2 h-4 w-4" /> Exportar a CSV
            </Button>
            <Button onClick={handleExportPdf} variant="outline">
                <FileText className="mr-2 h-4 w-4" /> Exportar a PDF
            </Button>
          </div>
      </PageHeader>
      
      <Card>
        <CardHeader className="p-4">
           <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px] sm:min-w-[250px]"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Buscar por consecutivo, solicitante..." value={globalFilter} onChange={(event) => setGlobalFilter(event.target.value)} className="pl-10 h-9 w-full" /></div>
                <DateRangePicker date={dateRange} setDate={setDateRange} />
                <Select onValueChange={(value) => table.getColumn('status')?.setFilterValue(value === 'Todos' ? null : value)}><SelectTrigger className="h-9 w-auto min-w-[120px]"><SelectValue placeholder="Estado" /></SelectTrigger><SelectContent>{['Todos', ...Object.keys(statusLabels)].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
                <Select onValueChange={(value) => table.getColumn('regional')?.setFilterValue(value === 'Todos' ? null : value)}><SelectTrigger className="h-9 w-auto min-w-[120px]"><SelectValue placeholder="Regional" /></SelectTrigger><SelectContent>{uniqueRegionales.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select>
                <div className="ml-auto"><DataTableViewOptions table={table} /></div>
            </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="rounded-b-lg border-t"><Table><TableHeader>{table.getHeaderGroups().map((headerGroup) => (<TableRow key={headerGroup.id}>{headerGroup.headers.map((header) => (<TableHead key={header.id}>{header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}</TableHead>))}</TableRow>))}</TableHeader><TableBody>{table.getRowModel().rows?.length ? (table.getRowModel().rows.map((row) => (<TableRow key={row.id}>{row.getVisibleCells().map((cell) => (<TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>))}</TableRow>))) : (<TableRow><TableCell colSpan={columns.length} className="h-24 text-center">No se encontraron solicitudes.</TableCell></TableRow>)}</TableBody></Table></div>
        </CardContent>
        <CardFooter className="flex items-center justify-between py-4"><div className="text-sm text-muted-foreground">{table.getFilteredSelectedRowModel().rows.length} de {table.getFilteredRowModel().rows.length} fila(s) seleccionadas.</div><div className="flex items-center space-x-2"><Select value={`${table.getState().pagination.pageSize}`} onValueChange={(value) => { table.setPageSize(Number(value)) }}><SelectTrigger className="h-8 w-[70px]"><SelectValue placeholder={table.getState().pagination.pageSize} /></SelectTrigger><SelectContent side="top">{[10, 25, 50, 100].map((pageSize) => (<SelectItem key={pageSize} value={`${pageSize}`}>{pageSize}</SelectItem>))}</SelectContent></Select><div className="text-sm text-muted-foreground">Página {table.getState().pagination.pageIndex + 1} de {table.getPageCount()}</div><Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>Anterior</Button><Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>Siguiente</Button></div></CardFooter>
      </Card>
    </div>
  );
}
