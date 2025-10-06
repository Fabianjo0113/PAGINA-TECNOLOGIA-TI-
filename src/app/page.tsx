
"use client";

import { getActas, getEntregaRetiroActas, getPrestamosEquipos, getViaticos, getOrders, getRemisiones, getPendingOrdersCount, getUpcomingMaintenanceCount, getPendingRemisionesCount, getPendingPrestamosCount, getPendingViaticosCount } from '@/lib/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { FileText, Package, AlertTriangle, Database, Handshake, Plane, Truck, ShoppingCart, X, User } from 'lucide-react';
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
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

const formatCurrency = (value: number | undefined | null) => {
  if (value === undefined || value === null) return '$ 0';
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};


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
  Mantenimiento: { label: "Mantenimiento", color: "hsl(var(--chart-1))" },
  "Entrega/Retiro": { label: "Entrega/Retiro", color: "hsl(var(--chart-2))" },
  ok: { label: "OK", color: "hsl(var(--chart-2))" },
  proximo: { label: "Próximo", color: "hsl(var(--chart-4))" },
  vencido: { label: "Vencido", color: "hsl(var(--chart-5))" },
} satisfies ChartConfig;

type ViewType = 'general' | 'maintenance' | 'delivery' | 'prestamos' | 'viaticos' | 'remisiones' | 'orders';

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [selectedView, setSelectedView] = useState<ViewType>('general');

  const [stats, setStats] = useState({
    totalMaintenance: 0, totalDelivery: 0, totalPrestamos: 0, totalViaticos: 0, totalRemisiones: 0, totalOrders: 0,
    pendingMaintenance: 0, pendingPrestamos: 0, pendingViaticos: 0, pendingRemisiones: 0, pendingOrders: 0,
  });
  
  const [allViaticosData, setAllViaticosData] = useState<ViaticosData[]>([]);

  const [chartData, setChartData] = useState<{
      activity: any[], maintenanceStatus: any[], prestamosStatus: any[],
      viaticosStatus: any[], ordersStatus: any[], remisionesStatus: any[],
  }>({
    activity: [], maintenanceStatus: [], prestamosStatus: [],
    viaticosStatus: [], ordersStatus: [], remisionesStatus: [],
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
    
    setAllViaticosData(viaticosData);
    
    setStats({
      totalMaintenance: maintenanceData.length, totalDelivery: deliveryData.length, totalPrestamos: prestamosData.length,
      totalViaticos: viaticosData.length, totalRemisiones: remisionesData.length, totalOrders: ordersData.length,
      pendingMaintenance, pendingPrestamos, pendingViaticos, pendingRemisiones, pendingOrders,
    });
    
    const activity = Array.from({ length: 30 }).map((_, i) => {
        const date = subDays(new Date(), i);
        return {
            date: format(date, 'dd MMM', { locale: es }),
            Mantenimiento: maintenanceData.filter(a => a.fechaCreacion && isSameDay(new Date(a.fechaCreacion), date)).length,
            "Entrega/Retiro": deliveryData.filter(a => a.fechaCreacion && isSameDay(new Date(a.fechaCreacion), date)).length,
        };
    }).reverse();

    const maintenanceStatus = { ok: 0, proximo: 0, vencido: 0 };
    maintenanceData.forEach(acta => {
        if (!acta.fechaCreacion) return;
        const proximo = addMonths(new Date(acta.fechaCreacion), 6);
        if (isPast(proximo)) maintenanceStatus.vencido++;
        else if (differenceInDays(proximo, new Date()) <= 30) maintenanceStatus.proximo++;
        else maintenanceStatus.ok++;
    });

    const processStatusCounts = (data: any[], statusField: string) => Object.entries(data.reduce((acc, item) => {
        const status = item[statusField] || 'Indefinido';
        acc[status] = (acc[status] || 0) + 1;
        return acc;
    }, {} as Record<string, number>)).map(([name, value], i) => ({ name, value, fill: COLORS[i % COLORS.length] }));
    
    setChartData({
      activity,
      maintenanceStatus: [
        { name: 'OK', value: maintenanceStatus.ok, fill: 'hsl(var(--chart-2))' },
        { name: 'Próximo', value: maintenanceStatus.proximo, fill: 'hsl(var(--chart-4))' },
        { name: 'Vencido', value: maintenanceStatus.vencido, fill: 'hsl(var(--chart-5))' },
      ],
      prestamosStatus: processStatusCounts(prestamosData, 'status'),
      viaticosStatus: processStatusCounts(viaticosData, 'status'),
      ordersStatus: processStatusCounts(ordersData, 'status'),
      remisionesStatus: processStatusCounts(remisionesData, 'estado'),
    });

    setLoading(false);
  }, []);
  
  const topViaticosRequesters = useMemo(() => {
    const requesters = allViaticosData.reduce((acc, viatico) => {
        const name = viatico.nombreTrabajador || 'Desconocido';
        if (!acc[name]) {
            acc[name] = { count: 0, totalAmount: 0 };
        }
        acc[name].count++;
        const viaticoTotal = (viatico.items || []).reduce((sum, item) => sum + (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0), 0);
        acc[name].totalAmount += viaticoTotal;
        return acc;
    }, {} as Record<string, { count: number, totalAmount: number }>);

    return Object.entries(requesters)
        .map(([name, data]) => ({ name, ...data }))
        .sort((a, b) => b.totalAmount - a.totalAmount)
        .slice(0, 5);
  }, [allViaticosData]);


  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const viewConfig: Record<ViewType, { title: string; data: any[] }> = {
    general: { title: 'Actividad Reciente', data: chartData.activity },
    maintenance: { title: 'Estado de Mantenimientos', data: chartData.maintenanceStatus },
    delivery: { title: 'Actividad de Entrega/Retiro', data: chartData.activity },
    prestamos: { title: 'Estado de Préstamos', data: chartData.prestamosStatus },
    viaticos: { title: 'Estado de Viáticos', data: chartData.viaticosStatus },
    remisiones: { title: 'Estado de Remisiones', data: chartData.remisionesStatus },
    orders: { title: 'Estado de Pedidos e-lab', data: chartData.ordersStatus },
  };
  
  const currentView = viewConfig[selectedView];

  if (loading) {
    return <DashboardLoading />;
  }

  return (
    <div className="w-full space-y-6">
      <header>
        <h1 className="text-3xl font-bold">Dashboard de Operaciones</h1>
        <p className="text-muted-foreground">Vista general de la actividad del portal.</p>
      </header>

      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
        <Card onClick={() => setSelectedView('maintenance')} className={cn("cursor-pointer transition-all hover:shadow-lg", selectedView === 'maintenance' && 'ring-2 ring-primary')}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Actas de Mantenimiento</CardTitle><FileText className="h-4 w-4 text-muted-foreground" /></CardHeader>
            <CardContent><div className="text-2xl font-bold">{stats.totalMaintenance}</div><p className="text-xs text-muted-foreground">{stats.pendingMaintenance} vencidos</p></CardContent>
        </Card>
        <Card onClick={() => setSelectedView('delivery')} className={cn("cursor-pointer transition-all hover:shadow-lg", selectedView === 'delivery' && 'ring-2 ring-primary')}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Actas de Entrega/Retiro</CardTitle><Handshake className="h-4 w-4 text-muted-foreground" /></CardHeader>
            <CardContent><div className="text-2xl font-bold">{stats.totalDelivery}</div><p className="text-xs text-muted-foreground">Movimientos de equipos</p></CardContent>
        </Card>
        <Card onClick={() => setSelectedView('prestamos')} className={cn("cursor-pointer transition-all hover:shadow-lg", selectedView === 'prestamos' && 'ring-2 ring-primary')}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Préstamos de Equipos</CardTitle><Package className="h-4 w-4 text-muted-foreground" /></CardHeader>
            <CardContent><div className="text-2xl font-bold">{stats.totalPrestamos}</div><p className="text-xs text-muted-foreground">{stats.pendingPrestamos} pendientes</p></CardContent>
        </Card>
        <Card onClick={() => setSelectedView('viaticos')} className={cn("cursor-pointer transition-all hover:shadow-lg", selectedView === 'viaticos' && 'ring-2 ring-primary')}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Solicitudes de Viáticos</CardTitle><Plane className="h-4 w-4 text-muted-foreground" /></CardHeader>
            <CardContent><div className="text-2xl font-bold">{stats.totalViaticos}</div><p className="text-xs text-muted-foreground">{stats.pendingViaticos} pendientes</p></CardContent>
        </Card>
        <Card onClick={() => setSelectedView('remisiones')} className={cn("cursor-pointer transition-all hover:shadow-lg", selectedView === 'remisiones' && 'ring-2 ring-primary')}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Remisiones</CardTitle><Truck className="h-4 w-4 text-muted-foreground" /></CardHeader>
            <CardContent><div className="text-2xl font-bold">{stats.totalRemisiones}</div><p className="text-xs text-muted-foreground">{stats.pendingRemisiones} pendientes</p></CardContent>
        </Card>
        <Card onClick={() => setSelectedView('orders')} className={cn("cursor-pointer transition-all hover:shadow-lg", selectedView === 'orders' && 'ring-2 ring-primary')}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Pedidos e-lab</CardTitle><ShoppingCart className="h-4 w-4 text-muted-foreground" /></CardHeader>
            <CardContent><div className="text-2xl font-bold">{stats.totalOrders}</div><p className="text-xs text-muted-foreground">{stats.pendingOrders} pendientes</p></CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{currentView.title}</CardTitle>
          {selectedView !== 'general' && (
            <Button variant="ghost" size="sm" className="absolute top-4 right-4" onClick={() => setSelectedView('general')}>
              <X className="h-4 w-4 mr-2" />
              Ver Resumen General
            </Button>
          )}
        </CardHeader>
        <CardContent>
          <ChartContainer config={chartConfig} className="w-full h-[350px]">
            {selectedView === 'general' || selectedView === 'delivery' ? (
              <AreaChart data={chartData.activity} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                <defs><linearGradient id="colorMantenimiento" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.8}/><stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0}/></linearGradient><linearGradient id="colorEntrega" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.8}/><stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0}/></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tick={{fontSize: 12}} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
                <YAxis tick={{fontSize: 12}} allowDecimals={false} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Legend />
                <Area type="monotone" dataKey="Mantenimiento" stroke="hsl(var(--chart-1))" fill="url(#colorMantenimiento)" />
                <Area type="monotone" dataKey="Entrega/Retiro" stroke="hsl(var(--chart-2))" fill="url(#colorEntrega)" />
              </AreaChart>
            ) : selectedView === 'orders' ? (
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel />} />
                <Pie data={chartData.ordersStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={120} labelLine={false} label={renderCustomizedLabel}>
                    {chartData.ordersStatus.map((entry, index) => (<Cell key={`cell-${index}`} fill={entry.fill} />))}
                </Pie>
                <Legend />
              </PieChart>
            ) : (
              <BarChart data={currentView.data} layout="vertical" margin={{ left: 50 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="value" name="Total" radius={[0, 4, 4, 0]}>
                  {currentView.data.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            )}
          </ChartContainer>
        </CardContent>
      </Card>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {(selectedView === 'general' || selectedView === 'viaticos') &&
            <Card className="col-span-1 md:col-span-2">
                <CardHeader>
                    <CardTitle>Top 5 Solicitantes de Viáticos</CardTitle>
                    <CardDescription>Usuarios con el mayor monto total solicitado en viáticos.</CardDescription>
                </CardHeader>
                <CardContent className="h-[350px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <ChartTooltip 
                                content={({ active, payload }) => {
                                    if (active && payload && payload.length) {
                                        return (
                                            <div className="p-2 bg-background/90 border rounded-lg shadow-lg">
                                                <p className="font-bold">{payload[0].name}</p>
                                                <p style={{ color: payload[0].payload.fill }}>{`Monto: ${formatCurrency(payload[0].value as number)}`}</p>
                                                <p className="text-muted-foreground">{`Solicitudes: ${payload[0].payload.payload.count}`}</p>
                                            </div>
                                        );
                                    }
                                    return null;
                                }}
                            />
                            <Pie
                                data={topViaticosRequesters}
                                dataKey="totalAmount"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                outerRadius={120}
                                labelLine={false}
                                label={renderCustomizedLabel}
                            >
                                {topViaticosRequesters.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
        }
        {(selectedView === 'general' || selectedView === 'prestamos') && 
          <Card><CardHeader><CardTitle>Estado de Préstamos</CardTitle></CardHeader><CardContent><ChartContainer config={chartConfig}><PieChart><ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel />} /><Pie data={chartData.prestamosStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} labelLine={false} label={renderCustomizedLabel}>{chartData.prestamosStatus.map((entry: any, index) => (<Cell key={entry.name} fill={entry.fill} />))}</Pie><Legend /></PieChart></ChartContainer></CardContent></Card>}
        {(selectedView === 'general' || selectedView === 'orders') && 
          <Card><CardHeader><CardTitle>Estado de Pedidos (e-lab)</CardTitle></CardHeader><CardContent><ChartContainer config={chartConfig}><PieChart><ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel />} /><Pie data={chartData.ordersStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} labelLine={false} label={renderCustomizedLabel}>{chartData.ordersStatus.map((entry: any, index) => (<Cell key={entry.name} fill={entry.fill} />))}</Pie><Legend /></PieChart></ChartContainer></CardContent></Card>}
        {(selectedView === 'general' || selectedView === 'remisiones') && 
          <Card><CardHeader><CardTitle>Estado de Remisiones</CardTitle></CardHeader><CardContent><ChartContainer config={chartConfig}><PieChart><ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel />} /><Pie data={chartData.remisionesStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} labelLine={false} label={renderCustomizedLabel}>{chartData.remisionesStatus.map((entry: any, index) => (<Cell key={entry.name} fill={entry.fill} />))}</Pie><Legend /></PieChart></ChartContainer></CardContent></Card>}
      </div>
    </div>
  );
}
