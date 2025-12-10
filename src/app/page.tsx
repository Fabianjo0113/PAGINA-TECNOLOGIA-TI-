
"use client";

import { getActas, getPrestamosEquipos, getViaticos, getOrders, getRemisiones, getPendingOrdersCount, getUpcomingMaintenanceCount, getPendingRemisionesCount, getPendingPrestamosCount, getPendingViaticosCount, getInventarioEquipos, getMantenimientosProgramados } from '@/lib/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { FileText, Package, Plane, Truck, ShoppingCart, User, ArrowRight, Wrench, Clock, Users as UsersIcon, type LucideIcon } from 'lucide-react';
import { useEffect, useState, useMemo, useCallback } from 'react';
import type { ActaData, PrestamoEquipoData, ViaticosData, OrderData, RemisionData, InventarioEquipoData, MantenimientoProgramadoData } from '@/lib/schema';
import { 
  Bar, XAxis, YAxis, CartesianGrid, BarChart, AreaChart, 
  Area, PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip
} from 'recharts';
import { addMonths, isPast, differenceInDays, format, subDays, isSameDay, differenceInCalendarDays, getMonth, getYear, startOfToday, endOfToday, eachMonthOfInterval, startOfYear } from 'date-fns';
import { es } from 'date-fns/locale';
import DashboardLoading from '@/components/dashboard/loading';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from '@/components/page-header';

const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))", "hsl(var(--chart-1))", "hsl(var(--chart-2))"];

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
    if (percent < 0.05) return null;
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
  solicitantes: { label: "Solicitantes", color: "hsl(var(--chart-1))"},
  prestamos: { label: "Préstamos", color: "hsl(var(--chart-1))"},
  mantenimientos: { label: "Mantenimientos", color: "hsl(var(--chart-1))"},
  equipos: { label: "Equipos", color: "hsl(var(--chart-1))"},
} satisfies ChartConfig;


const StatCard = ({ title, value, description, icon: Icon }: { title: string; value: string | number; description: string; icon: LucideIcon }) => (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="flex flex-row items-center justify-between p-3 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent className="p-3 pt-0">
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
);

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="p-2 bg-background/90 backdrop-blur-sm border rounded-lg shadow-lg">
        <p className="label font-bold text-foreground">{`${label}`}</p>
        {payload.map((pld: any, index: number) => (
            <p key={index} style={{ color: pld.stroke || pld.fill }}>{`${pld.name}: ${pld.dataKey === 'Ingresos' ? '$' : ''}${pld.value.toLocaleString('es-CO')}`}</p>
        ))}
      </div>
    );
  }
  return null;
};

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalMaintenance: 0, totalDelivery: 0, totalPrestamos: 0, totalViaticos: 0, totalRemisiones: 0, totalOrders: 0,
    pendingMaintenance: 0, pendingPrestamos: 0, pendingViaticos: 0, pendingRemisiones: 0, pendingOrders: 0,
  });
  
  const [allViaticosData, setAllViaticosData] = useState<ViaticosData[]>([]);
  const [allMaintenanceData, setAllMaintenanceData] = useState<(ActaData & { id: string })[]>([]);
  const [allPrestamosData, setAllPrestamosData] = useState<(PrestamoEquipoData & { id: string })[]>([]);
  const [allInventoryData, setAllInventoryData] = useState<(InventarioEquipoData & { id: string })[]>([]);
  const [allScheduledData, setAllScheduledData] = useState<(MantenimientoProgramadoData & { id: string })[]>([]);
  
  const [chartData, setChartData] = useState<{
      activity: any[], maintenanceStatus: any[], maintenanceByMonth: any[], prestamosStatus: any[],
      viaticosStatus: any[], ordersStatus: any[], remisionesStatus: any[],
      inventoryByType: any[], inventoryByBrand: any[], scheduleStatus: any[],
  }>({
    activity: [], maintenanceStatus: [], maintenanceByMonth: [], prestamosStatus: [],
    viaticosStatus: [], ordersStatus: [], remisionesStatus: [],
    inventoryByType: [], inventoryByBrand: [], scheduleStatus: [],
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    const [
        maintenanceData, prestamosData, viaticosData, ordersData, remisionesData, inventoryData, scheduledData,
        pendingOrders, pendingMaintenance, pendingRemisiones, pendingPrestamos, pendingViaticos
    ] = await Promise.all([
        getActas(), getPrestamosEquipos(), getViaticos(), getOrders(), getRemisiones(), getInventarioEquipos(), getMantenimientosProgramados(),
        getPendingOrdersCount(), getUpcomingMaintenanceCount(), getPendingRemisionesCount(), getPendingPrestamosCount(), getPendingViaticosCount()
    ]);
    
    setAllViaticosData(viaticosData || []);
    setAllMaintenanceData(maintenanceData || []);
    setAllPrestamosData(prestamosData || []);
    setAllInventoryData(inventoryData || []);
    setAllScheduledData(scheduledData || []);
    
    setStats({
      totalMaintenance: maintenanceData?.length || 0, totalDelivery: 0, totalPrestamos: prestamosData?.length || 0,
      totalViaticos: viaticosData?.length || 0, totalRemisiones: remisionesData?.length || 0, totalOrders: ordersData?.length || 0,
      pendingMaintenance, pendingPrestamos, pendingViaticos, pendingRemisiones, pendingOrders,
    });
    
    const activity = Array.from({ length: 30 }).map((_, i) => {
        const date = subDays(startOfToday(), i);
        return {
            date: format(date, 'dd MMM', { locale: es }),
            Mantenimiento: (maintenanceData || []).filter(a => a.fechaCreacion && isSameDay(new Date(a.fechaCreacion), date)).length,
            "Entrega/Retiro": 0,
        };
    }).reverse();

    const maintenanceStatus = { ok: 0, proximo: 0, vencido: 0 };
    (maintenanceData || []).forEach(acta => {
        if (!acta.fechaCreacion) return;
        const proximo = addMonths(new Date(acta.fechaCreacion), 6);
        if (isPast(proximo)) maintenanceStatus.vencido++;
        else if (differenceInDays(proximo, new Date()) <= 30) maintenanceStatus.proximo++;
        else maintenanceStatus.ok++;
    });

    const maintenanceByMonth = eachMonthOfInterval({
        start: startOfYear(new Date()),
        end: endOfToday(),
    }).map(monthStart => {
        const monthName = format(monthStart, 'MMM', { locale: es });
        const count = (maintenanceData || []).filter(acta => {
            const actaDate = acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento) : null;
            return actaDate && getYear(actaDate) === getYear(monthStart) && getMonth(actaDate) === getMonth(monthStart);
        }).length;
        return { name: monthName, mantenimientos: count };
    });

    const processStatusCounts = (data: any[] | null, statusField: string) => {
      if (!Array.isArray(data)) return [];
      return Object.entries(data.reduce((acc, item) => {
        const status = item[statusField] || 'Indefinido';
        acc[status] = (acc[status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>)).map(([name, value], i) => ({ name, value, fill: COLORS[i % COLORS.length] }));
    };

    const processCategoryCounts = (data: any[] | null, categoryField: string) => {
        if (!Array.isArray(data)) return [];
        return Object.entries(data.reduce((acc, item) => {
            const category = item[categoryField] || 'Sin categoría';
            acc[category] = (acc[category] || 0) + 1;
            return acc;
        }, {} as Record<string, number>)).map(([name, value]) => ({ name, value }));
    };
    
    setChartData({
      activity,
      maintenanceStatus: [
        { name: 'OK', value: maintenanceStatus.ok, fill: 'hsl(var(--chart-2))' },
        { name: 'Próximo', value: maintenanceStatus.proximo, fill: 'hsl(var(--chart-4))' },
        { name: 'Vencido', value: maintenanceStatus.vencido, fill: 'hsl(var(--chart-5))' },
      ],
      maintenanceByMonth,
      prestamosStatus: processStatusCounts(prestamosData, 'status'),
      viaticosStatus: processStatusCounts(viaticosData, 'status'),
      ordersStatus: processStatusCounts(ordersData, 'status'),
      remisionesStatus: processStatusCounts(remisionesData, 'estado'),
      inventoryByType: processCategoryCounts(inventoryData, 'tipo'),
      inventoryByBrand: processCategoryCounts(inventoryData, 'marca'),
      scheduleStatus: processStatusCounts(scheduledData, 'status'),
    });

    setLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  const topViaticosRequesters = useMemo(() => {
    const requesters = allViaticosData.reduce((acc, viatico) => {
        const name = viatico.nombreTrabajador || 'Desconocido';
        if (!acc[name]) { acc[name] = { count: 0, totalAmount: 0 }; }
        acc[name].count++;
        const viaticoTotal = (viatico.items || []).reduce((sum, item) => sum + (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0), 0);
        acc[name].totalAmount += viaticoTotal;
        return acc;
    }, {} as Record<string, { count: number, totalAmount: number }>);
    return Object.entries(requesters).map(([name, data]) => ({ name, ...data })).sort((a, b) => b.totalAmount - a.totalAmount).slice(0, 5);
  }, [allViaticosData]);
  
  const upcomingPrestamos = useMemo(() => {
    return allPrestamosData
      .filter(p => p.status === 'Entregado' && p.fechaFin && differenceInCalendarDays(new Date(p.fechaFin), new Date()) <= 7 && differenceInCalendarDays(new Date(p.fechaFin), new Date()) >= 0)
      .sort((a,b) => new Date(a.fechaFin!).getTime() - new Date(b.fechaFin!).getTime()).slice(0, 5);
  }, [allPrestamosData]);
  
  const recentMaintenances = useMemo(() => {
      return allMaintenanceData.sort((a,b) => new Date(b.fechaCreacion!).getTime() - new Date(a.fechaCreacion!).getTime()).slice(0, 5);
  }, [allMaintenanceData]);
  
  if (loading) { return <DashboardLoading />; }

  return (
    <div className="w-full space-y-8">
      <PageHeader
        title="Dashboard Principal"
        description="Vista general de la actividad del portal."
      />
      
      <Tabs defaultValue="general">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 md:grid-cols-6">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="mantenimiento">Mantenimiento</TabsTrigger>
          <TabsTrigger value="prestamos">Préstamos</TabsTrigger>
          <TabsTrigger value="viaticos">Viáticos</TabsTrigger>
          <TabsTrigger value="remisiones">Remisiones</TabsTrigger>
          <TabsTrigger value="elab">e-lab</TabsTrigger>
        </TabsList>
        
        <TabsContent value="general" className="space-y-8">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard title="Mantenimientos" value={stats.totalMaintenance} description={`${stats.pendingMaintenance} vencidos o próximos`} icon={FileText}/>
                <StatCard title="Préstamos Equipos" value={stats.totalPrestamos} description={`${stats.pendingPrestamos} pendientes`} icon={Package}/>
                <StatCard title="Viáticos" value={stats.totalViaticos} description={`${stats.pendingViaticos} pendientes`} icon={Plane}/>
                <StatCard title="Pedidos e-lab" value={stats.totalOrders} description={`${stats.pendingOrders} pendientes`} icon={ShoppingCart}/>
            </div>
             <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                <Card className="lg:col-span-3">
                    <CardHeader><CardTitle className="text-base">Actividad de Actas (Últimos 30 Días)</CardTitle></CardHeader>
                    <CardContent><ChartContainer config={chartConfig} className="w-full h-[300px]"><AreaChart data={chartData.activity} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}><defs><linearGradient id="colorMantenimiento" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.8}/><stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0}/></linearGradient><linearGradient id="colorEntrega" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.8}/><stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" /><XAxis dataKey="date" tick={{fontSize: 12}} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} /><YAxis tick={{fontSize: 12}} allowDecimals={false} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} /><Tooltip content={<CustomTooltip />} /><Legend /><Area type="monotone" dataKey="Mantenimiento" stroke="hsl(var(--chart-1))" fill="url(#colorMantenimiento)" /><Area type="monotone" dataKey="Entrega/Retiro" stroke="hsl(var(--chart-2))" fill="url(#colorEntrega)" /></AreaChart></ChartContainer></CardContent>
                </Card>
                <div className="space-y-6">
                    <Card><CardHeader className="flex flex-row items-center justify-between p-4 pb-0"><CardTitle className="text-base">Próximas Devoluciones</CardTitle><Link href="/prestamos/calendario"><Button variant="link" className="text-xs p-0 h-auto">Ver todo <ArrowRight className="h-3 w-3 ml-1"/></Button></Link></CardHeader>
                        <CardContent className="p-4">
                            {upcomingPrestamos.length > 0 ? (<ul className="space-y-3">{upcomingPrestamos.map((p) => (<li key={p.id} className="flex items-center justify-between text-sm"><div className="flex items-center gap-2 truncate"><UsersIcon className="h-4 w-4 text-muted-foreground"/><span className="font-medium truncate">{p.solicitanteNombre}</span></div><Badge variant={differenceInCalendarDays(new Date(p.fechaFin!), new Date()) <= 1 ? 'destructive' : 'secondary'}><Clock className="mr-1.5 h-3 w-3"/>{format(new Date(p.fechaFin!), 'dd MMM', {locale: es})}</Badge></li>))}</ul>) : <p className="text-sm text-muted-foreground text-center py-4">No hay devoluciones próximas.</p>}
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between p-4 pb-0">
                            <CardTitle className="text-base">Mantenimientos Recientes</CardTitle>
                            <Link href="/actas/historial">
                                <Button variant="link" className="text-xs p-0 h-auto">Ver todo <ArrowRight className="h-3 w-3 ml-1"/></Button>
                            </Link>
                        </CardHeader>
                        <CardContent className="p-4">
                            {recentMaintenances.length > 0 ? (
                                <ul className="space-y-3">
                                    {recentMaintenances.map((m, i) => (
                                        <li key={m.id || i} className="flex items-center justify-between text-sm">
                                            <div className="flex items-center gap-2 truncate">
                                                <Wrench className="h-4 w-4 text-muted-foreground"/>
                                                <span className="font-medium truncate">{m.nombreUsuario}</span>
                                            </div>
                                            <span className="text-xs text-muted-foreground">
                                                {m.fechaCreacion ? format(new Date(m.fechaCreacion), 'dd MMM') : ''}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-sm text-muted-foreground text-center py-4">No hay mantenimientos recientes.</p>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </TabsContent>

        <TabsContent value="mantenimiento" className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <Card>
                <CardHeader><CardTitle className="text-base">Estado de Ciclo de Vida (Equipos)</CardTitle><CardDescription className="text-xs">Clasificación del ciclo de vida de los equipos mantenidos.</CardDescription></CardHeader>
                <CardContent><ChartContainer config={chartConfig} className="w-full h-[250px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData.maintenanceStatus} layout="vertical" margin={{ left: 20 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" hide /><YAxis dataKey="name" type="category" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} width={80} /><Tooltip content={<CustomTooltip />} /><Bar dataKey="value" name="Total" radius={[0, 4, 4, 0]} barSize={20}>{chartData.maintenanceStatus.map((entry, index) => (<Cell key={`cell-${index}`} fill={entry.fill} />))}</Bar></BarChart></ResponsiveContainer></ChartContainer></CardContent>
              </Card>
              <Card>
                  <CardHeader>
                      <CardTitle className="text-base">Mantenimientos por Mes (Año Actual)</CardTitle>
                      <CardDescription className="text-xs">Volumen de mantenimientos realizados mensualmente.</CardDescription>
                  </CardHeader>
                  <CardContent>
                      <ChartContainer config={chartConfig} className="w-full h-[250px]">
                          <BarChart data={chartData.maintenanceByMonth} margin={{ left: -10, right: 10 }}>
                              <CartesianGrid vertical={false} />
                              <XAxis dataKey="name" tickLine={false} tickMargin={10} axisLine={false} tickFormatter={(value) => value.slice(0, 3)} />
                              <YAxis />
                              <Tooltip content={<CustomTooltip />} />
                              <Bar dataKey="mantenimientos" fill="var(--color-mantenimientos)" radius={4} />
                          </BarChart>
                      </ChartContainer>
                  </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-base">Inventario por Tipo de Equipo</CardTitle></CardHeader>
                <CardContent>
                    <ChartContainer config={chartConfig} className="w-full h-[250px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData.inventoryByType} layout="vertical" margin={{ left: 80 }}>
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" hide /><YAxis dataKey="name" type="category" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} /><Tooltip content={<CustomTooltip />} />
                                <Bar dataKey="value" name="Equipos" fill="var(--color-equipos)" radius={[0, 4, 4, 0]} barSize={20}>{chartData.inventoryByType.map((entry, index) => (<Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />))}</Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartContainer>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-base">Inventario por Marca</CardTitle></CardHeader>
                <CardContent><ChartContainer config={chartConfig} className="w-full h-[250px]"><PieChart><Tooltip content={<CustomTooltip />} /><Pie data={chartData.inventoryByBrand} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} labelLine={false} label={renderCustomizedLabel}>{chartData.inventoryByBrand.map((entry, index) => (<Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />))}</Pie><Legend /></PieChart></ChartContainer></CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-base">Estado del Cronograma</CardTitle></CardHeader>
                <CardContent><ChartContainer config={chartConfig} className="w-full h-[250px]"><PieChart><Tooltip content={<CustomTooltip />} /><Pie data={chartData.scheduleStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} labelLine={false} label={renderCustomizedLabel}>{chartData.scheduleStatus.map((entry, index) => (<Cell key={`cell-${index}`} fill={entry.fill} />))}</Pie><Legend /></PieChart></ChartContainer></CardContent>
              </Card>
            </div>
        </TabsContent>
        <TabsContent value="prestamos" className="space-y-8">
            <Card><CardHeader><CardTitle className="text-base">Estado de Préstamos</CardTitle></CardHeader>
                <CardContent><ChartContainer config={chartConfig} className="w-full h-[250px]"><PieChart><Tooltip content={<CustomTooltip />} /><Pie data={chartData.prestamosStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} labelLine={false} label={renderCustomizedLabel}>{chartData.prestamosStatus.map((entry, index) => (<Cell key={`cell-${index}`} fill={entry.fill} />))}</Pie><Legend /></PieChart></ChartContainer></CardContent>
            </Card>
        </TabsContent>
         <TabsContent value="viaticos" className="space-y-8">
            <Card><CardHeader><CardTitle className="text-base">Top Solicitantes de Viáticos</CardTitle></CardHeader>
                <CardContent>
                    <Table><TableHeader><TableRow><TableHead>Nombre</TableHead><TableHead>Solicitudes</TableHead><TableHead className="text-right">Monto Total</TableHead></TableRow></TableHeader>
                        <TableBody>{topViaticosRequesters.map((v, i) => (<TableRow key={i}><TableCell>{v.name}</TableCell><TableCell>{v.count}</TableCell><TableCell className="text-right">{formatCurrency(v.totalAmount)}</TableCell></TableRow>))}</TableBody>
                    </Table>
                </CardContent>
            </Card>
        </TabsContent>
        <TabsContent value="remisiones" className="space-y-8">
            <Card><CardHeader><CardTitle className="text-base">Estado de Remisiones</CardTitle></CardHeader>
                <CardContent><ChartContainer config={chartConfig} className="w-full h-[250px]"><PieChart><Tooltip content={<CustomTooltip />} /><Pie data={chartData.remisionesStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} labelLine={false} label={renderCustomizedLabel}>{chartData.remisionesStatus.map((entry, index) => (<Cell key={`cell-${index}`} fill={entry.fill} />))}</Pie><Legend /></PieChart></ChartContainer></CardContent>
            </Card>
        </TabsContent>
         <TabsContent value="elab" className="space-y-8">
            <Card><CardHeader><CardTitle className="text-base">Estado de Pedidos e-lab</CardTitle></CardHeader>
                <CardContent><ChartContainer config={chartConfig} className="w-full h-[250px]"><PieChart><Tooltip content={<CustomTooltip />} /><Pie data={chartData.ordersStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} labelLine={false} label={renderCustomizedLabel}>{chartData.ordersStatus.map((entry, index) => (<Cell key={`cell-${index}`} fill={entry.fill} />))}</Pie><Legend /></PieChart></ChartContainer></CardContent>
            </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
