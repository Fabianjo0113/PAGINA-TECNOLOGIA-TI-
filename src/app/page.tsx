
"use client";

import { getActas, getEntregaRetiroActas, getPrestamosEquipos, getViaticos, getOrders, getRemisiones, getPendingOrdersCount, getUpcomingMaintenanceCount, getPendingRemisionesCount, getPendingPrestamosCount, getPendingViaticosCount } from '@/lib/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { FileText, Package, AlertTriangle, Handshake, Plane, Truck, ShoppingCart, X, User, ArrowRight, Wrench, Clock, Users as UsersIcon } from 'lucide-react';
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
import { addMonths, isPast, differenceInDays, format, subDays, isSameDay, differenceInCalendarDays } from 'date-fns';
import { es } from 'date-fns/locale';
import DashboardLoading from '@/components/dashboard/loading';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { navConfig } from '@/lib/nav-config';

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
  const [allMaintenanceData, setAllMaintenanceData] = useState<(ActaData & { id: string })[]>([]);
  const [allPrestamosData, setAllPrestamosData] = useState<(PrestamoEquipoData & { id: string })[]>([]);
  const [allDeliveryData, setAllDeliveryData] = useState<(EntregaRetiroActaData & { id: string })[]>([]);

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
    setAllMaintenanceData(maintenanceData);
    setAllPrestamosData(prestamosData);
    setAllDeliveryData(deliveryData);
    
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

  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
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
  
  const upcomingPrestamos = useMemo(() => {
    return allPrestamosData
      .filter(p => p.status === 'Entregado' && p.fechaFin && differenceInCalendarDays(new Date(p.fechaFin), new Date()) <= 7 && differenceInCalendarDays(new Date(p.fechaFin), new Date()) >= 0)
      .sort((a,b) => new Date(a.fechaFin!).getTime() - new Date(b.fechaFin!).getTime())
      .slice(0, 5);
  }, [allPrestamosData]);
  
  const recentMaintenances = useMemo(() => {
      return allMaintenanceData
        .sort((a,b) => new Date(b.fechaCreacion!).getTime() - new Date(a.fechaCreacion!).getTime())
        .slice(0, 5);
  }, [allMaintenanceData]);
  
  if (loading) {
    return <DashboardLoading />;
  }
  
  const renderDynamicChart = () => {
    const dataMap: { [key in ViewType]?: any[] } = {
        maintenance: chartData.maintenanceStatus,
        prestamos: chartData.prestamosStatus,
        viaticos: topViaticosRequesters,
        remisiones: chartData.remisionesStatus,
        orders: chartData.ordersStatus,
    };
    
    const data = dataMap[selectedView];
    const title = navConfig.find(item => item.label === 'Gestión de Actas TI')?.subItems?.find(sub => sub.href.includes(selectedView))?.label || 
                  navConfig.find(item => item.label.toLowerCase().includes(selectedView))?.label || 'General';
    
    if (data && data.length > 0) {
      if (selectedView === 'viaticos') {
        return (
          <Card>
            <CardHeader>
              <CardTitle>Top 5 Solicitantes</CardTitle>
            </CardHeader>
            <CardContent className="h-[250px]">
              <ChartContainer config={chartConfig} className="w-full h-full">
                <PieChart>
                  <ChartTooltip content={<ChartTooltipContent nameKey="name" />} />
                  <Pie data={data} dataKey="totalAmount" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} labelLine={false} label={renderCustomizedLabel}>
                    {data.map((entry: any, index) => (<Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />))}
                  </Pie>
                  <Legend/>
                </PieChart>
              </ChartContainer>
            </CardContent>
          </Card>
        );
      }
      if (selectedView === 'orders' || selectedView === 'prestamos' || selectedView === 'remisiones') {
        return (
          <Card>
              <CardHeader>
                  <CardTitle>Estado de {title}</CardTitle>
              </CardHeader>
              <CardContent className="h-[250px]">
                <ChartContainer config={chartConfig}>
                  <PieChart>
                    <ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel />} />
                    <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} labelLine={false} label={renderCustomizedLabel}>
                        {data.map((entry: any, index) => (<Cell key={`cell-${index}`} fill={entry.fill} />))}
                    </Pie>
                    <Legend />
                  </PieChart>
                </ChartContainer>
              </CardContent>
          </Card>
        );
      }
      return (
          <Card>
              <CardHeader>
                  <CardTitle>Estado de {title}</CardTitle>
              </CardHeader>
              <CardContent className="h-[250px]">
                <ChartContainer config={chartConfig}>
                  <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data} layout="vertical" margin={{ left: 20 }}>
                          <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                          <XAxis type="number" hide />
                          <YAxis dataKey="name" type="category" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} width={80} />
                          <ChartTooltip cursor={{ fill: 'hsl(var(--muted))' }} content={<ChartTooltipContent />} />
                          <Bar dataKey="value" name="Total" radius={[0, 4, 4, 0]} barSize={20}>
                            {data.map((entry: any, index) => (
                                <Cell key={`cell-${index}`} fill={entry.fill} />
                            ))}
                          </Bar>
                      </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
          </Card>
      );
    }
    
    // Default or delivery view
    return (
        <Card>
            <CardHeader><CardTitle>Actividad Reciente</CardTitle></CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow><TableHead>Fecha</TableHead><TableHead>Usuario</TableHead><TableHead>Tipo</TableHead></TableRow>
                    </TableHeader>
                    <TableBody>
                        {allDeliveryData.slice(0, 5).map((d, index) => (
                            <TableRow key={d.id || index}><TableCell>{format(new Date(d.fechaCreacion!), 'dd MMM, yyyy')}</TableCell><TableCell>{d.nombreUsuario}</TableCell><TableCell>{d.tipoActa}</TableCell></TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
  };
  
  const renderDynamicBottomSection = () => {
    switch (selectedView) {
        case 'viaticos':
            return (
                <Card>
                  <CardHeader>
                      <CardTitle>Top 5 Solicitantes de Viáticos</CardTitle>
                      <CardDescription>Usuarios con el mayor monto total solicitado.</CardDescription>
                  </CardHeader>
                  <CardContent className="h-[250px]">
                    <Table>
                      <TableHeader><TableRow><TableHead>Nombre</TableHead><TableHead>Solicitudes</TableHead><TableHead className="text-right">Monto Total</TableHead></TableRow></TableHeader>
                      <TableBody>
                        {topViaticosRequesters.map((v, i) => (
                          <TableRow key={i}>
                            <TableCell>{v.name}</TableCell>
                            <TableCell>{v.count}</TableCell>
                            <TableCell className="text-right">{formatCurrency(v.totalAmount)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
            );
        default:
            return null; // Don't show this section by default or for other views
    }
  }

  return (
    <div className="w-full space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Dashboard Principal</h1>
        <p className="text-muted-foreground">Vista general de la actividad del portal.</p>
      </header>

      <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {[
          { view: 'maintenance', title: 'Mantenimientos', icon: FileText, total: stats.totalMaintenance, pending: stats.pendingMaintenance, pendingText: 'vencidos' },
          { view: 'delivery', title: 'Entregas/Retiros', icon: Handshake, total: stats.totalDelivery, pending: 0, pendingText: 'movimientos' },
          { view: 'prestamos', title: 'Préstamos', icon: Package, total: stats.totalPrestamos, pending: stats.pendingPrestamos, pendingText: 'pendientes' },
          { view: 'viaticos', title: 'Viáticos', icon: Plane, total: stats.totalViaticos, pending: stats.pendingViaticos, pendingText: 'pendientes' },
          { view: 'remisiones', title: 'Remisiones', icon: Truck, total: stats.totalRemisiones, pending: stats.pendingRemisiones, pendingText: 'pendientes' },
          { view: 'orders', title: 'Pedidos e-lab', icon: ShoppingCart, total: stats.totalOrders, pending: stats.pendingOrders, pendingText: 'pendientes' },
        ].map(card => (
          <Card key={card.view} onClick={() => setSelectedView(card.view as ViewType)} className={cn("cursor-pointer transition-all duration-300 hover:shadow-lg hover:-translate-y-1", selectedView === card.view && 'ring-2 ring-primary')}>
              <CardContent className="p-3">
                  <div className="flex flex-row items-center justify-between space-y-0 pb-1">
                      <p className="text-xs font-medium">{card.title}</p>
                      <card.icon className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div>
                      <div className="text-xl font-bold">{card.total}</div>
                      <p className="text-xs text-muted-foreground">{card.pending > 0 ? `${card.pending} ${card.pendingText}` : `Todo al día`}</p>
                  </div>
              </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2">
              <CardHeader>
                  <CardTitle>Actividad de Actas (Últimos 30 Días)</CardTitle>
                  <CardDescription>Volumen de actas de mantenimiento vs. entrega/retiro.</CardDescription>
              </CardHeader>
              <CardContent>
                  <ChartContainer config={chartConfig} className="w-full h-[300px]">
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
                  </ChartContainer>
              </CardContent>
          </Card>
          
          <div className="space-y-4">
              {renderDynamicChart()}
          </div>
      </div>
      
       <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
           <div className="lg:col-span-2">
            {renderDynamicBottomSection()}
           </div>
           
           <div className="space-y-4">
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2 p-4">
                        <CardTitle className="text-base">Préstamos y Devoluciones Próximas</CardTitle>
                        <Link href="/prestamos/calendario"><Button variant="link" className="text-xs p-0 h-auto">Ver todo <ArrowRight className="h-3 w-3 ml-1"/></Button></Link>
                    </CardHeader>
                  <CardContent className="p-4">
                       {upcomingPrestamos.length > 0 ? (
                            <ul className="space-y-3">
                                {upcomingPrestamos.map((p, index) => (
                                    <li key={`${p.id}-${index}`} className="flex items-center justify-between text-sm">
                                        <div className="flex items-center gap-2 truncate">
                                            <UsersIcon className="h-4 w-4 text-muted-foreground"/>
                                            <span className="font-medium truncate">{p.solicitanteNombre}</span>
                                        </div>
                                        <Badge variant={differenceInCalendarDays(new Date(p.fechaFin!), new Date()) <= 1 ? 'destructive' : 'secondary'}>
                                            <Clock className="mr-1.5 h-3 w-3"/>
                                            {format(new Date(p.fechaFin!), 'dd MMM', {locale: es})}
                                        </Badge>
                                    </li>
                                ))}
                            </ul>
                       ) : <p className="text-sm text-muted-foreground text-center py-4">No hay devoluciones próximas.</p>}
                  </CardContent>
              </Card>
               <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2 p-4">
                        <CardTitle className="text-base">Mantenimientos Recientes</CardTitle>
                        <Link href="/actas"><Button variant="link" className="text-xs p-0 h-auto">Ver todo <ArrowRight className="h-3 w-3 ml-1"/></Button></Link>
                    </CardHeader>
                  <CardContent className="p-4">
                       {recentMaintenances.length > 0 ? (
                             <ul className="space-y-3">
                                {recentMaintenances.map((m, index) => (
                                    <li key={`${m.id}-${index}`} className="flex items-center justify-between text-sm">
                                         <div className="flex items-center gap-2 truncate">
                                            <Wrench className="h-4 w-4 text-muted-foreground"/>
                                            <span className="font-medium truncate">{m.nombreUsuario}</span>
                                        </div>
                                        <span className="text-xs text-muted-foreground">{m.fechaCreacion ? format(new Date(m.fechaCreacion), 'dd MMM', {locale: es}) : ''}</span>
                                    </li>
                                ))}
                            </ul>
                       ) : <p className="text-sm text-muted-foreground text-center py-4">No hay mantenimientos recientes.</p>}
                  </CardContent>
              </Card>
           </div>
       </div>

    </div>
  );
}
