
"use client";

import { getActas, getEntregaRetiroActas, getPrestamosEquipos, getViaticos, getOrders, getRemisiones, getPendingOrdersCount, getUpcomingMaintenanceCount, getPendingRemisionesCount, getPendingPrestamosCount, getPendingViaticosCount } from '@/lib/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { FileText, Package, AlertTriangle, Database, Handshake, Plane, Truck, ShoppingCart } from 'lucide-react';
import { useEffect, useState, useMemo, useCallback } from 'react';
import type { ActaData, EntregaRetiroActaData, PrestamoEquipoData, ViaticosData, OrderData, RemisionData } from '@/lib/schema';
import { 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  BarChart, 
  AreaChart, 
  Area, 
  PieChart, 
  Pie,
  Cell,
  ResponsiveContainer,
  Legend
} from 'recharts';
import { addMonths, isPast, differenceInDays, format, subDays, isSameDay } from 'date-fns';
import { es } from 'date-fns/locale';
import DashboardLoading from './dashboard/loading';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';

const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * (Math.PI / 180));
    const y = cy + radius * Math.sin(-midAngle * (Math.PI / 180));

    if (percent < 0.05) return null; // Don't render label for small slices

    return (
        <text x={x} y={y} fill="white" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" className="text-xs font-bold">
            {`${(percent * 100).toFixed(0)}%`}
        </text>
    );
};

const chartConfig = {
  Mantenimiento: {
    label: "Mantenimiento",
    color: "hsl(var(--chart-1))",
  },
  "Entrega/Retiro": {
    label: "Entrega/Retiro",
    color: "hsl(var(--chart-2))",
  },
  ok: {
    label: "OK",
    color: "hsl(var(--chart-2))",
  },
  proximo: {
    label: "Próximo",
    color: "hsl(var(--chart-4))",
  },
  vencido: {
    label: "Vencido",
    color: "hsl(var(--chart-5))",
  },
} satisfies ChartConfig;


export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalMaintenance: 0,
    totalDelivery: 0,
    totalPrestamos: 0,
    totalViaticos: 0,
    totalRemisiones: 0,
    totalOrders: 0,
    pendingMaintenance: 0,
    pendingPrestamos: 0,
    pendingViaticos: 0,
    pendingRemisiones: 0,
    pendingOrders: 0,
  });

  const [chartData, setChartData] = useState<{
      activity: any[],
      maintenanceStatus: any[],
      prestamosStatus: any[],
      viaticosStatus: any[],
      ordersStatus: any[],
  }>({
    activity: [],
    maintenanceStatus: [],
    prestamosStatus: [],
    viaticosStatus: [],
    ordersStatus: [],
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    const [
        maintenanceData, deliveryData, prestamosData, viaticosData, ordersData, remisionesData,
        pendingOrders, pendingMaintenance, pendingRemisiones, pendingPrestamos, pendingViaticos
    ] = await Promise.all([
        getActas(), getEntregaRetiroActas(), getPrestamosEquipos(), getViaticos(), getOrders(), getRemisiones(),
        getPendingOrdersCount(), getUpcomingMaintenanceCount(), getPendingRemisionesCount(), getPendingPrestamosCount(), getPendingViaticosCount()
    ]);
    
    setStats({
      totalMaintenance: maintenanceData.length,
      totalDelivery: deliveryData.length,
      totalPrestamos: prestamosData.length,
      totalViaticos: viaticosData.length,
      totalRemisiones: remisionesData.length,
      totalOrders: ordersData.length,
      pendingMaintenance,
      pendingPrestamos,
      pendingViaticos,
      pendingRemisiones,
      pendingOrders,
    });
    
    const activity = Array.from({ length: 30 }).map((_, i) => {
        const date = subDays(new Date(), i);
        const dateString = format(date, 'dd MMM', { locale: es });
        const maintenanceCount = maintenanceData.filter(a => a.fechaCreacion && isSameDay(new Date(a.fechaCreacion), date)).length;
        const deliveryCount = deliveryData.filter(a => a.fechaCreacion && isSameDay(new Date(a.fechaCreacion), date)).length;
        return { date: dateString, Mantenimiento: maintenanceCount, "Entrega/Retiro": deliveryCount };
    }).reverse();

    const maintenanceStatus = { ok: 0, proximo: 0, vencido: 0 };
    maintenanceData.forEach(acta => {
        if (!acta.fechaCreacion) return;
        const proximo = addMonths(new Date(acta.fechaCreacion), 6);
        if (isPast(proximo)) maintenanceStatus.vencido++;
        else if (differenceInDays(proximo, new Date()) <= 30) maintenanceStatus.proximo++;
        else maintenanceStatus.ok++;
    });

    const processStatusCounts = (data: any[], statusField: string) => {
        return data.reduce((acc, item) => {
            const status = item[statusField] || 'Indefinido';
            acc[status] = (acc[status] || 0) + 1;
            return acc;
        }, {});
    };
    
    const prestamosStatusCounts = processStatusCounts(prestamosData, 'status');
    const viaticosStatusCounts = processStatusCounts(viaticosData, 'status');
    const ordersStatusCounts = processStatusCounts(ordersData, 'status');

    setChartData({
      activity,
      maintenanceStatus: [
        { name: 'OK', value: maintenanceStatus.ok, fill: 'hsl(var(--chart-2))' },
        { name: 'Próximo', value: maintenanceStatus.proximo, fill: 'hsl(var(--chart-4))' },
        { name: 'Vencido', value: maintenanceStatus.vencido, fill: 'hsl(var(--chart-5))' },
      ],
      prestamosStatus: Object.entries(prestamosStatusCounts).map(([name, value], i) => ({ name, value, fill: COLORS[i % COLORS.length] })),
      viaticosStatus: Object.entries(viaticosStatusCounts).map(([name, value], i) => ({ name, value, fill: COLORS[i % COLORS.length] })),
      ordersStatus: Object.entries(ordersStatusCounts).map(([name, value], i) => ({ name, value, fill: COLORS[i % COLORS.length] })),
    });

    setLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);


  if (loading) {
    return <DashboardLoading />;
  }

  return (
    <div className="w-full space-y-6">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="space-y-1">
                <h1 className="text-2xl md:text-3xl font-bold">Dashboard de Operaciones</h1>
                <p className="text-muted-foreground">Una vista general de la actividad y el inventario.</p>
            </div>
        </header>

        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
            <Card className="col-span-1"><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Actas de Mantenimiento</CardTitle><FileText className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{stats.totalMaintenance}</div><p className="text-xs text-muted-foreground">{stats.pendingMaintenance} mantenimientos vencidos</p></CardContent></Card>
            <Card className="col-span-1"><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Actas de Entrega/Retiro</CardTitle><Handshake className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{stats.totalDelivery}</div><p className="text-xs text-muted-foreground">Movimientos de equipos</p></CardContent></Card>
            <Card className="col-span-1"><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Préstamos de Equipos</CardTitle><Package className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{stats.totalPrestamos}</div><p className="text-xs text-muted-foreground">{stats.pendingPrestamos} pendientes de acción</p></CardContent></Card>
            <Card className="col-span-1"><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Solicitudes de Viáticos</CardTitle><Plane className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{stats.totalViaticos}</div><p className="text-xs text-muted-foreground">{stats.pendingViaticos} pendientes de aprobación</p></CardContent></Card>
            <Card className="col-span-1"><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Remisiones</CardTitle><Truck className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{stats.totalRemisiones}</div><p className="text-xs text-muted-foreground">{stats.pendingRemisiones} pendientes de recepción</p></CardContent></Card>
            <Card className="col-span-1"><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Pedidos e-lab</CardTitle><ShoppingCart className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{stats.totalOrders}</div><p className="text-xs text-muted-foreground">{stats.pendingOrders} pendientes</p></CardContent></Card>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
                 <CardHeader>
                    <CardTitle>Actividad Reciente</CardTitle>
                    <CardDescription>Volumen de actas creadas en los últimos 30 días.</CardDescription>
                </CardHeader>
                <CardContent>
                    <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
                        <AreaChart data={chartData.activity} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                            <defs>
                                <linearGradient id="colorMantenimiento" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.8}/>
                                    <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0}/>
                                </linearGradient>
                                <linearGradient id="colorEntrega" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.8}/>
                                    <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                            <XAxis dataKey="date" tick={{fontSize: 12}} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
                            <YAxis tick={{fontSize: 12}} allowDecimals={false} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
                            <ChartTooltip content={<ChartTooltipContent />} />
                            <Legend />
                            <Area type="monotone" dataKey="Mantenimiento" stroke="hsl(var(--chart-1))" fillOpacity={1} fill="url(#colorMantenimiento)" strokeWidth={2} />
                            <Area type="monotone" dataKey="Entrega/Retiro" stroke="hsl(var(--chart-2))" fillOpacity={1} fill="url(#colorEntrega)" strokeWidth={2} />
                        </AreaChart>
                    </ChartContainer>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Estado de Mantenimientos</CardTitle>
                    <CardDescription>Clasificación del ciclo de vida de los equipos.</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-center">
                   <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
                        <BarChart data={chartData.maintenanceStatus} layout="vertical" margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                            <XAxis type="number" hide />
                            <YAxis dataKey="name" type="category" tickLine={false} axisLine={false} tick={{fontSize: 12}} width={60} stroke="hsl(var(--muted-foreground))" />
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                            <ChartTooltip content={<ChartTooltipContent />} />
                            <Bar dataKey="value" name="Actas" radius={[0, 8, 8, 0]} barSize={35}>
                                 {chartData.maintenanceStatus.map((entry: any, index: number) => (
                                    <Cell key={`cell-${index}`} fill={entry.fill} />
                                 ))}
                            </Bar>
                        </BarChart>
                    </ChartContainer>
                </CardContent>
            </Card>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card><CardHeader><CardTitle>Estado de Préstamos</CardTitle></CardHeader><CardContent><ChartContainer config={chartConfig}><PieChart><ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel />} /><Pie data={chartData.prestamosStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} labelLine={false} label={renderCustomizedLabel}>{chartData.prestamosStatus.map((entry: any) => (<Cell key={entry.name} fill={entry.fill} />))}</Pie><Legend /></PieChart></ChartContainer></CardContent></Card>
            <Card><CardHeader><CardTitle>Estado de Viáticos</CardTitle></CardHeader><CardContent><ChartContainer config={chartConfig}><PieChart><ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel />} /><Pie data={chartData.viaticosStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} labelLine={false} label={renderCustomizedLabel}>{chartData.viaticosStatus.map((entry: any) => (<Cell key={entry.name} fill={entry.fill} />))}</Pie><Legend /></PieChart></ChartContainer></CardContent></Card>
            <Card><CardHeader><CardTitle>Estado de Pedidos (e-lab)</CardTitle></CardHeader><CardContent><ChartContainer config={chartConfig}><PieChart><ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel />} /><Pie data={chartData.ordersStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} labelLine={false} label={renderCustomizedLabel}>{chartData.ordersStatus.map((entry: any) => (<Cell key={entry.name} fill={entry.fill} />))}</Pie><Legend /></PieChart></ChartContainer></CardContent></Card>
        </div>
    </div>
  );
}
