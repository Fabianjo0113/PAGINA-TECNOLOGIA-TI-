
"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { getViaticos } from '@/lib/actions';
import type { ViaticosData } from '@/lib/schema';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Table } from 'recharts';
import { format, startOfDay, endOfDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { formatCurrency } from '@/lib/utils';
import { DollarSign, Plane, Clock, CheckCircle, Eye, Search, FileDown, FileText, Loader2 } from 'lucide-react';
import ViaticosDashboardLoading from './loading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { DataTableViewOptions } from '@/components/data-table-view-options';
import { DataTableColumnHeader } from '@/components/data-table-column-header';
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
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
import { cn } from '@/lib/utils';
import type { DateRange } from 'react-day-picker';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';
import Papa from 'papaparse';
import { saveAs } from 'file-saver';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import type { UserOptions } from 'jspdf-autotable';
import { regions } from '@/lib/regional-data';


const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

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

const StatCard = ({ title, value, icon: Icon }: { title: string; value: string | number; icon: React.ElementType }) => (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            <Icon className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
            <div className="text-2xl font-bold">{value}</div>
        </CardContent>
    </Card>
);

interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: UserOptions) => jsPDF;
}

const uniqueRegionales = ['Todos', ...regions.flatMap(r => r.subRegions ? r.subRegions.map(s => s.name) : r.name).filter(name => name !== 'General')];


export default function ViaticosDashboardPage() {
    const [viaticos, setViaticos] = useState<(ViaticosData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const { toast } = useToast();

    // Table state
    const [sorting, setSorting] = useState<SortingState>([]);
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [globalFilter, setGlobalFilter] = useState('');
    const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
    const [dateRange, setDateRange] = useState<DateRange | undefined>();

    useEffect(() => {
        async function fetchData() {
            setLoading(true);
            const data = await getViaticos();
            setViaticos(data);
            setLoading(false);
        }
        fetchData();
    }, []);

    const filteredByDateData = useMemo(() => {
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

    const stats = useMemo(() => {
        const approvedOrPaid = viaticos.filter(v => v.status === 'Pagado' || v.status === 'Programado' || v.status === 'Aprobado por Gerencia');
        const totalSpent = approvedOrPaid.reduce((acc, v) => acc + calculateTotal(v.items), 0);
        const pendingCount = viaticos.filter(v => v.status === 'Pendiente' || v.status === 'Aprobado por Lider').length;
        const totalTrips = viaticos.length;
        const completedTrips = viaticos.filter(v => v.status === 'Pagado').length;

        return { totalSpent, pendingCount, totalTrips, completedTrips };
    }, [viaticos]);

    const expensesByRegion = useMemo(() => {
        const regionMap = new Map<string, number>();
        viaticos.forEach(v => {
            if (v.status === 'Pagado' || v.status === 'Programado' || v.status === 'Aprobado por Gerencia') {
                const total = calculateTotal(v.items);
                const region = v.regional || 'No especificada';
                regionMap.set(region, (regionMap.get(region) || 0) + total);
            }
        });
        return Array.from(regionMap.entries()).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value);
    }, [viaticos]);

    const expensesByMonth = useMemo(() => {
        const monthMap = new Map<string, number>();
        viaticos.forEach(v => {
            if (v.fecha && (v.status === 'Pagado' || v.status === 'Programado' || v.status === 'Aprobado por Gerencia')) {
                const date = new Date(v.fecha);
                const monthKey = format(date, 'yyyy-MM');
                const total = calculateTotal(v.items);
                monthMap.set(monthKey, (monthMap.get(monthKey) || 0) + total);
            }
        });
        return Array.from(monthMap.entries()).map(([name, value]) => ({ name, value })).sort((a,b) => a.name.localeCompare(b.name));
    }, [viaticos]);

    if (loading) {
        return <ViaticosDashboardLoading />;
    }

    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Dashboard y Reportes de Viáticos"
                description="Analiza y gestiona todas las solicitudes de viáticos de la organización."
            />
            
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard title="Total Gastado (Aprobado)" value={formatCurrency(stats.totalSpent)} icon={DollarSign} />
                <StatCard title="Solicitudes Pendientes" value={stats.pendingCount} icon={Clock} />
                <StatCard title="Total Viajes Registrados" value={stats.totalTrips} icon={Plane} />
                <StatCard title="Viajes Completados (Pagados)" value={stats.completedTrips} icon={CheckCircle} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                    <CardHeader><CardTitle>Gastos por Regional</CardTitle></CardHeader>
                    <CardContent className="h-[350px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={expensesByRegion}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false}/>
                                <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-45} textAnchor="end" height={60} />
                                <YAxis tickFormatter={(val) => `$${(Number(val) / 1000000).toFixed(1)}M`} tick={{ fontSize: 12 }} />
                                <Tooltip formatter={(value: number) => formatCurrency(value)} />
                                <Bar dataKey="value" name="Gasto" radius={[4, 4, 0, 0]}>
                                {expensesByRegion.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader><CardTitle>Histórico de Gastos Mensuales</CardTitle></CardHeader>
                    <CardContent className="h-[350px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={expensesByMonth}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" tickFormatter={(str) => format(new Date(str), "MMM yy", {locale: es})} tick={{ fontSize: 12 }} />
                                <YAxis tickFormatter={(val) => `$${(Number(val) / 1000000).toFixed(1)}M`} tick={{ fontSize: 12 }} />
                                <Tooltip formatter={(value: number) => formatCurrency(value)} />
                                <Bar dataKey="value" fill="hsl(var(--primary))" name="Total Gastado" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>
            
            <Card>
                 <CardHeader className="p-4">
                    <div className="flex flex-col md:flex-row gap-2 justify-between">
                         <div>
                            <CardTitle>Reporte Detallado de Viáticos</CardTitle>
                         </div>
                         <div className="flex items-center gap-2">
                             <Button onClick={handleExportCsv} variant="outline" size="sm">
                                <FileDown className="mr-2 h-4 w-4" /> Exportar a CSV
                            </Button>
                            <Button onClick={handleExportPdf} variant="outline" size="sm">
                                <FileText className="mr-2 h-4 w-4" /> Exportar a PDF
                            </Button>
                         </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-4">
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

```></content>
  </change>
  <change>
    <file>src/app/financiera/viaticos/reportes/page.tsx</file>
    <content><![CDATA[