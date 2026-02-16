

"use client";

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { getViaticos, exportCsv, calculateTotalViatico } from '@/lib/actions/viaticos';
import type { ViaticosData } from '@/lib/schema';
import { WidgetsBoard } from '@/components/viaticos/WidgetsBoard';
import { ReportBuilder } from '@/components/viaticos/ReportBuilder';
import { useToast } from '@/hooks/use-toast';
import { PageHeader } from '@/components/page-header';
import { useAuth } from '@/hooks/use-auth';
import { AppShell } from '@/components/app-shell';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Eye, Search, FileDown, FileText } from 'lucide-react';
import { DataTableViewOptions } from '@/components/ui/data-table-view-options';
import { DataTableColumnHeader } from '@/components/data-table-column-header';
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
import { Badge } from '@/components/ui/badge';
import { cn, formatCurrency } from '@/lib/utils';
import type { DateRange } from 'react-day-picker';
import Link from 'next/link';
import { format, startOfDay, endOfDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { regions } from '@/lib/regional-data';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import type { UserOptions } from 'jspdf-autotable';

const statusColors: Record<string, string> = {
  'Pendiente': 'bg-yellow-100 text-yellow-800 border-yellow-200',
  'Aprobado (Pendiente)': 'bg-orange-100 text-orange-800 border-orange-200',
  'Aprobado por Lider': 'bg-blue-100 text-blue-800 border-blue-200',
  'Aprobado por Gerencia': 'bg-sky-100 text-sky-800 border-sky-200',
  'Rechazado': 'bg-red-100 text-red-800 border-red-200',
  'Programado': 'bg-purple-100 text-purple-800 border-purple-200',
  'Pagado': 'bg-green-100 text-green-800 border-green-200',
};

const statusLabels: Record<string, string> = {
  'Pendiente': 'Pendiente',
  'Aprobado (Pendiente)': 'Aprobado (Pendiente)',
  'Aprobado por Lider': 'Aprobado por Líder',
  'Aprobado por Gerencia': 'Aprobado por Gerencia',
  'Rechazado': 'Rechazado',
  'Programado': 'Programado',
  'Pagado': 'Pagado',
};

const uniqueRegionales = ['Todos', ...regions.flatMap(r => r.subRegions ? r.subRegions.map(s => s.name) : r.name).filter(name => name && name !== 'General')];

interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: UserOptions) => jsPDF;
}

function DashboardTable({ rows, onFilterChange, onExportCsv, onOpenReport }: { rows: (ViaticosData & { id: string })[], onFilterChange: (filters: { estado: string, regional: string, q: string }) => void, onExportCsv: () => void, onOpenReport: () => void }) {
    const { toast } = useToast();
    const [globalFilter, setGlobalFilter] = useState('');
    const [dateRange, setDateRange] = useState<DateRange | undefined>();

    const [sorting, setSorting] = useState<SortingState>([]);
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

    const filteredByDateData = useMemo(() => {
        let data = rows;
        if (dateRange?.from) {
            const from = startOfDay(dateRange.from);
            data = data.filter(v => new Date(v.fecha as string) >= from);
        }
        if (dateRange?.to) {
            const to = endOfDay(dateRange.to);
            data = data.filter(v => new Date(v.fecha as string) <= to);
        }
        return data;
    }, [rows, dateRange]);

    const columns: ColumnDef<ViaticosData & { id: string }>[] = useMemo(() => [
        { accessorKey: 'consecutivo', header: ({ column }) => <DataTableColumnHeader column={column} title="Consecutivo" /> },
        { accessorKey: 'fecha', header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha" />, cell: ({ row }) => row.original.fecha ? format(new Date(row.original.fecha), "dd MMM, yyyy", { locale: es }) : 'N/A' },
        { accessorKey: 'nombreTrabajador', header: ({ column }) => <DataTableColumnHeader column={column} title="Solicitante" /> },
        { accessorKey: 'regional', header: ({ column }) => <DataTableColumnHeader column={column} title="Regional" /> },
        { id: 'total', header: ({ column }) => <DataTableColumnHeader column={column} title="Total" />, cell: ({ row }) => formatCurrency(calculateTotalViatico(row.original.items)) },
        { accessorKey: 'status', header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />, cell: ({ row }) => <Badge variant="outline" className={cn(statusColors[row.original.status!])}>{statusLabels[row.original.status!]}</Badge> },
        { id: 'actions', cell: ({ row }) => <Button asChild variant="outline" size="sm"><Link href={`/financiera/viaticos/${row.original.id}`}><Eye className="mr-2 h-4 w-4" />Ver</Link></Button> },
    ], []);

    const table = useReactTable({
        data: filteredByDateData,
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
    
    useEffect(() => {
        const estado = table.getColumn('status')?.getFilterValue() as string || '';
        const regional = table.getColumn('regional')?.getFilterValue() as string || '';
        onFilterChange({ estado, regional, q: globalFilter });
    }, [globalFilter, table.getColumn('status')?.getFilterValue(), table.getColumn('regional')?.getFilterValue(), onFilterChange]);


    const handleExportPdf = () => {
        const doc = new jsPDF() as jsPDFWithAutoTable;
        const tableData = table.getFilteredRowModel().rows.map(row => ({
            consecutivo: row.original.consecutivo || '',
            fecha: row.original.fecha ? format(new Date(row.original.fecha), 'yyyy-MM-dd') : '',
            solicitante: row.original.nombreTrabajador || '',
            regional: row.original.regional || '',
            total: formatCurrency(calculateTotalViatico(row.original.items)),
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

    return (
        <Card>
             <CardHeader className="p-4">
                <div className="flex flex-col md:flex-row gap-2 justify-between">
                     <div>
                        <CardTitle>Reporte Detallado de Viáticos</CardTitle>
                     </div>
                     <div className="flex items-center gap-2">
                         <Button onClick={onExportCsv} variant="outline" size="sm"><FileDown className="mr-2 h-4 w-4" />Exportar a CSV</Button>
                        <Button onClick={handleExportPdf} variant="outline" size="sm"><FileText className="mr-2 h-4 w-4" />Exportar a PDF</Button>
                        <Button onClick={onOpenReport} variant="outline" size="sm"><FileText className="mr-2 h-4 w-4" />Crear Reporte</Button>
                     </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-4">
                    <div className="relative flex-1 min-w-[200px] sm:min-w-[250px]"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Buscar por consecutivo, solicitante..." value={globalFilter} onChange={(event) => setGlobalFilter(event.target.value)} className="pl-10 h-9 w-full" /></div>
                    <DateRangePicker date={dateRange} setDate={setDateRange} />
                    <Select onValueChange={(value) => table.getColumn('status')?.setFilterValue(value === 'Todos' ? null : value)}><SelectTrigger className="h-9 w-auto min-w-[120px]"><SelectValue placeholder="Estado" /></SelectTrigger><SelectContent>{['Todos', ...Object.keys(statusLabels)].map(s => <SelectItem key={s} value={s}>{statusLabels[s] || s}</SelectItem>)}</SelectContent></Select>
                    <Select onValueChange={(value) => table.getColumn('regional')?.setFilterValue(value === 'Todos' ? null : value)}><SelectTrigger className="h-9 w-auto min-w-[120px]"><SelectValue placeholder="Regional" /></SelectTrigger><SelectContent>{uniqueRegionales.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select>
                    <div className="ml-auto"><DataTableViewOptions table={table} /></div>
                </div>
            </CardHeader>
            <CardContent className="p-0">
                <div className="table-responsive">
                    <Table>
                        <TableHeader>{table.getHeaderGroups().map((headerGroup) => (<TableRow key={headerGroup.id}>{headerGroup.headers.map((header) => (<TableHead key={header.id}>{header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}</TableHead>))}</TableRow>))}</TableHeader>
                        <TableBody>
                            {table.getRowModel().rows?.length ? (
                                table.getRowModel().rows.map((row) => (
                                    <TableRow key={row.id}>
                                        {row.getVisibleCells().map((cell) => (
                                            <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                                        ))}
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={columns.length} className="h-24 text-center">
                                        No se encontraron solicitudes.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
            <CardFooter className="flex items-center justify-between py-4">
                <div className="text-sm text-muted-foreground">{table.getFilteredSelectedRowModel().rows.length} de {table.getFilteredRowModel().rows.length} fila(s) seleccionadas.</div>
                <div className="flex items-center space-x-2">
                    <Select value={`${table.getState().pagination.pageSize}`} onValueChange={(value) => { table.setPageSize(Number(value)) }}><SelectTrigger className="h-8 w-[70px]"><SelectValue placeholder={table.getState().pagination.pageSize} /></SelectTrigger><SelectContent side="top">{[10, 25, 50, 100].map((pageSize) => (<SelectItem key={pageSize} value={`${pageSize}`}>{pageSize}</SelectItem>))}</SelectContent></Select>
                    <div className="text-sm text-muted-foreground">Página {table.getState().pagination.pageIndex + 1} de {table.getPageCount()}</div>
                    <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>Anterior</Button>
                    <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>Siguiente</Button>
                </div>
            </CardFooter>
        </Card>
    );
}

function ViaticosDashboardPageComponent(){
  const [rows, setRows] = useState<(ViaticosData & { id: string })[]>([]);
  const [filters, setFilters] = useState({estado:'', regional:'', q:''});
  const [openReport, setOpenReport] = useState(false);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { user, userProfile } = useAuth();

  const fetchViaticos = useCallback(async () => {
    if (!user || !userProfile) return;
    setLoading(true);
    const data = await getViaticos({
        userId: user.uid,
        userRoles: Array.isArray(userProfile.role) ? userProfile.role : [userProfile.role || 'usuario'],
        userName: userProfile.displayName || ''
    });
    setRows(data);
    setLoading(false);
  }, [user, userProfile]);

  useEffect(() => {
    if(user && userProfile) {
        fetchViaticos();
    }
  }, [user, userProfile, fetchViaticos]);

  const handleExport = async ()=>{
    toast({ title: "Exportando...", description: "Generando archivo CSV." });
    const csv = await exportCsv(filters);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'reporte_viaticos.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
        <PageHeader 
            title="Dashboard de Viáticos"
            description="Analiza y gestiona todas las solicitudes de viáticos desde un solo lugar."
        />
        <WidgetsBoard rows={rows} />
        <DashboardTable rows={rows} onFilterChange={setFilters} onExportCsv={handleExport} onOpenReport={()=>setOpenReport(true)} />
        {openReport && <ReportBuilder rows={rows} onClose={()=>setOpenReport(false)} />}
    </div>
  );
}

export default function ViaticosPage() {
  return (
    <AppShell>
      <ViaticosDashboardPageComponent />
    </AppShell>
  );
}
