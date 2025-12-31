
"use client";

import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { useEffect, useState, useMemo, useCallback } from "react";
import { Loader2, Calendar as CalendarIcon, ArrowUp, ArrowDown, ExternalLink, Package, Handshake, Plane, Wrench, BarChart, Check, AlertCircle, TrendingUp, TrendingDown, Clock, XCircle, ListTodo, WrenchIcon, Zap, CheckCircle, PieChart as PieChartIcon, AlertTriangle } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ResponsiveContainer,
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { cn } from "@/lib/utils";
import Link from 'next/link';
import { getPrestamosEquipos } from '@/lib/actions/prestamos';
import { getPendingViaticosCount } from '@/lib/actions/notifications';
import { getPendingOrdersCount } from '@/lib/actions/notifications';
import { getMaintenanceVisits, checkOverdueMaintenance } from '@/lib/actions/maintenance-schedule';
import { getActas } from '@/lib/actions/actas';

import { Skeleton } from "@/components/ui/skeleton";
import type { PrestamoEquipoData, ActaData, MantenimientoProgramadoData, InventarioEquipoData } from "@/lib/schema";
import { subDays, format, startOfToday, endOfDay } from "date-fns";
import { es } from "date-fns/locale";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import type { DateRange } from "react-day-picker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PendingApprovalPage } from "@/components/pending-approval-page";
import { regions } from "@/lib/regional-data";
import { InventoryProvider, useInventory } from "@/contexts/inventory-context";
import { AppShell } from "@/components/app-shell";

const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];
const RADIAN = Math.PI / 180;

const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
  if (percent < 0.1) return null;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  return (
    <text x={x} y={y} fill="white" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" className="text-xs font-bold">
      {`(${(percent * 100).toFixed(0)}%)`}
    </text>
  );
};

const StatCard = ({ title, value, icon: Icon, href }: { title: string; value: string | number; icon: React.ElementType; href?: string; }) => {
    const cardContent = (
      <Card className="hover:border-primary/50 transition-all shadow-sm h-full">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">{title}</CardTitle>
          <Icon className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-4xl font-bold">{value}</div>
        </CardContent>
      </Card>
    );
    
    return href ? <Link href={href}>{cardContent}</Link> : cardContent;
};

const ChartCard = ({ title, children, isLoading }: { title: string, children: React.ReactNode, isLoading: boolean }) => (
    <Card className="col-span-1 md:col-span-2 lg:col-span-1">
        <CardHeader>
            <CardTitle className="text-base font-semibold">{title}</CardTitle>
        </CardHeader>
        <CardContent className="h-[200px]">
            {isLoading ? <Skeleton className="w-full h-full" /> : children}
        </CardContent>
    </Card>
);

const PlaceholderCard = ({ title }: { title: string }) => (
    <Card className="col-span-1 md:col-span-2 lg:col-span-1">
        <CardHeader><CardTitle className="text-base font-semibold">{title}</CardTitle></CardHeader>
        <CardContent className="h-[200px] flex flex-col items-center justify-center text-center text-muted-foreground">
            <BarChart className="h-10 w-10 opacity-50 mb-2" />
            <p className="text-sm">Sin datos para mostrar</p>
        </CardContent>
    </Card>
);

function DashboardLoadingSkeleton() {
    return (
        <div className="w-full space-y-6 animate-pulse">
            <header className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-10 w-64" />
            </header>
             <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24" />)}
            </div>
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                 <Skeleton className="h-72 lg:col-span-1" />
                 <Skeleton className="h-72 lg:col-span-1" />
                 <Skeleton className="h-72 lg:col-span-1" />
            </div>
             <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24" />)}
            </div>
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                 <Skeleton className="h-72 lg:col-span-1" />
                 <Skeleton className="h-72 lg:col-span-2" />
            </div>
        </div>
    );
}

const AlertaFallasCard = ({ data }: { data: { name: string, value: number }[] }) => {
    if (data.length === 0) return null;
    return (
        <Card className="border-orange-500">
            <CardHeader>
                <CardTitle className="text-base font-semibold text-orange-600 flex items-center gap-2">
                    <AlertTriangle/> Alerta de Reposición (Equipos en Mal Estado)
                </CardTitle>
                <CardDescription>Basado en el estado "En Falla" o "Baja" del inventario.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {data.map(item => (
                     <Link href={`/inventario?estado=Baja&estado=En Falla&tipo=${item.name}`} key={item.name} className="block p-4 bg-gray-50 rounded-xl border hover:shadow-md transition-shadow">
                        <p className="text-[10px] font-bold text-gray-400 uppercase">{item.name}</p>
                        <h5 className="text-3xl font-black text-gray-700">{item.value}</h5>
                        <p className="text-[9px] text-red-500 font-bold mt-1">Por reemplazar</p>
                    </Link>
                ))}
            </CardContent>
        </Card>
    )
}

function DashboardPageContent() {
  const { userProfile, loading: authLoading } = useAuth();
  const { products: inventario, loading: inventoryLoading } = useInventory();
  const [dataLoading, setDataLoading] = useState(true);
  const [dateRange, setDateRange] = useState<DateRange | undefined>({ from: subDays(new Date(), 30), to: new Date() });
  
  const [actas, setActas] = useState<ActaData[]>([]);
  const [prestamos, setPrestamos] = useState<PrestamoEquipoData[]>([]);
  const [mantenimientos, setMantenimientos] = useState<MantenimientoProgramadoData[]>([]);
  const [pendingViaticos, setPendingViaticos] = useState(0);
  const [pendingOrders, setPendingOrders] = useState(0);
  const [overdueMaintenance, setOverdueMaintenance] = useState<InventarioEquipoData[]>([]);


  const regionalOptions = useMemo(() => {
    return regions.flatMap(region => 
      region.subRegions 
        ? region.subRegions.map(sub => ({ label: sub.name, value: sub.name }))
        : (region.slug !== 'general' ? [{ label: region.name, value: region.name }] : [])
    ).sort((a,b) => a.label.localeCompare(b.label));
  }, []);

  const fetchData = useCallback(async () => {
    setDataLoading(true);
    const [actasData, prestamosData, mantenimientosData, viaticosCount, ordersCount, overdueResult] = await Promise.all([
      getActas(),
      getPrestamosEquipos(),
      getMaintenanceVisits(),
      getPendingViaticosCount(),
      getPendingOrdersCount(),
      checkOverdueMaintenance(),
    ]);
    setActas(actasData || []);
    setPrestamos(prestamosData || []);
    setMantenimientos(mantenimientosData || []);
    setPendingViaticos(viaticosCount);
    setPendingOrders(ordersCount);
    if(overdueResult.success){
        setOverdueMaintenance(overdueResult.overdueItems || []);
    }
    setDataLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredData = useMemo(() => {
    const from = dateRange?.from ? startOfToday(dateRange.from) : null;
    const to = dateRange?.to ? endOfDay(dateRange.to) : from ? endOfDay(from) : null;
    
    if (!from || !to) {
        return { filteredActas: actas, filteredPrestamos: prestamos, filteredMantenimientos: mantenimientos };
    }

    return {
        filteredActas: (actas || []).filter(a => a.fechaCreacion && new Date(a.fechaCreacion) >= from && new Date(a.fechaCreacion) <= to),
        filteredPrestamos: (prestamos || []).filter(p => p.fechaSolicitud && new Date(p.fechaSolicitud) >= from && new Date(p.fechaSolicitud) <= to),
        filteredMantenimientos: (mantenimientos || []).filter(m => m.startDate && new Date(m.startDate) >= from && new Date(m.startDate) <= to),
    };
  }, [actas, prestamos, mantenimientos, dateRange]);


  const stats = useMemo(() => {
    const today = startOfToday();
    const { filteredActas, filteredPrestamos, filteredMantenimientos } = filteredData;
    
    const finalizadas = (filteredActas || []).filter(a => a.status === 'Finalizado').length;
    const enProceso = (filteredMantenimientos || []).filter(t => t.status === 'En Progreso').length;
    const pendientesBorrador = (filteredActas || []).filter(a => a.status === 'Borrador').length;
    const atrasadas = (filteredMantenimientos || []).filter(t => t.status === 'Pendiente' && t.startDate && new Date(t.startDate) < today).length;
    const totalTareas = (filteredMantenimientos || []).length;

    const prestamosActivos = (filteredPrestamos || []).filter(p => p.status === 'Entregado').length;
    const prestamosDevueltos = (filteredPrestamos || []).filter(p => p.status === 'Devuelto').length;
    const totalPrestamosConcluidos = prestamosActivos + prestamosDevueltos;
    const cumplimiento = totalPrestamosConcluidos > 0 ? (prestamosDevueltos / totalPrestamosConcluidos) * 100 : 0;

    return {
        otsEnProceso: enProceso,
        otsFinalizadas: finalizadas,
        otsPendientes: pendientesBorrador,
        tareasAtrasadas: atrasadas,
        
        tareasPlanificadas: totalTareas,
        tareasNoPlanificadas: 0, 
        
        cumplimiento,
        
        actasCreadas: (filteredActas || []).length,

        fallas: 0,
        equiposDetenidos: 0,
        paradasPlanificadas: 0,
        paradasNoPlanificadas: 0,
        
        viaticosPendientes: pendingViaticos,
        pedidosPendientes: pendingOrders,
    };
  }, [filteredData, pendingViaticos, pendingOrders]);

  const ordenesDeTrabajoData = [
      { name: 'OTs Creadas', value: stats.actasCreadas, fill: 'var(--color-creadas)'},
      { name: 'OTs Finalizadas', value: stats.otsFinalizadas, fill: 'var(--color-finalizadas)' },
      { name: 'OTs Pendientes', value: stats.otsPendientes, fill: 'var(--color-pendientes)' },
  ];

  const cumplimientoData = [
      { name: 'Cumplido', value: stats.cumplimiento },
      { name: 'Pendiente', value: 100 - stats.cumplimiento },
  ];

  const equiposConFallas = useMemo(() => {
    const conteo = (inventario || []).reduce((acc, eq) => {
        if (eq.estado === 'En Falla' || eq.estado === 'Baja') {
            const tipo = eq.tipo || 'OTRO';
            acc[tipo] = (acc[tipo] || 0) + 1;
        }
        return acc;
    }, {} as Record<string, number>);

    return Object.entries(conteo).map(([name, value]) => ({ name, value }));
  }, [inventario]);

  if (authLoading || dataLoading || inventoryLoading) {
    return <DashboardLoadingSkeleton />;
  }
  
  if (userProfile?.role === 'usuario') {
    return <PendingApprovalPage />;
  }
  
  return (
    <div className="w-full space-y-6">
        <style jsx global>{`
            :root {
                --color-creadas: hsl(var(--chart-1));
                --color-finalizadas: hsl(var(--chart-2));
                --color-pendientes: hsl(var(--chart-3));
            }
        `}</style>
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <h1 className="text-2xl font-bold">Dashboard</h1>
            <div className="flex items-center gap-2">
                <DateRangePicker date={dateRange} setDate={setDateRange} />
                 <Select defaultValue="todos">
                    <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="Todas las Regionales" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="todos">Todas las Regionales</SelectItem>
                        {regionalOptions.map(region => (
                            <SelectItem key={region.value} value={region.value}>{region.label}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
        </header>

        <AlertaFallasCard data={equiposConFallas} />

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard title="Viáticos Pendientes" value={stats.viaticosPendientes} icon={Clock} href="/financiera/viaticos/gestion" />
            <StatCard title="Pedidos e-lab" value={stats.pedidosPendientes} icon={ListTodo} href="/admin/elab/orders" />
            <StatCard title="OTs Finalizadas" value={stats.otsFinalizadas} icon={CheckCircle} href="/actas/historial" />
            <StatCard title="Mantenimientos Atrasados" value={overdueMaintenance.length} icon={AlertCircle} href="/inventario" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
           <ChartCard title="Tareas Planificadas vs No Planificadas" isLoading={dataLoading}>
             <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={[{name: 'Planificadas', value: stats.tareasPlanificadas}, {name: 'No Planificadas', value: stats.tareasNoPlanificadas}]} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={80} startAngle={90} endAngle={450} label={renderCustomizedLabel}><Cell fill="hsl(var(--primary))"/><Cell fill="hsl(var(--muted))"/></Pie><Tooltip/></PieChart></ResponsiveContainer>
           </ChartCard>
            <ChartCard title="Porcentaje de Cumplimiento (Préstamos)" isLoading={dataLoading}>
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" className="text-2xl font-bold fill-foreground">{stats.cumplimiento.toFixed(1)}%</text>
                        <Pie data={cumplimientoData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={80} startAngle={90} endAngle={450}>
                            <Cell fill="hsl(var(--primary))" />
                            <Cell fill="hsl(var(--muted))" />
                        </Pie>
                        <Tooltip />
                    </PieChart>
                </ResponsiveContainer>
           </ChartCard>
            <ChartCard title="Órdenes de Trabajo (Actas)" isLoading={dataLoading}>
                <ResponsiveContainer width="100%" height="100%">
                    <RechartsBarChart data={ordenesDeTrabajoData} layout="vertical" margin={{ left: 10 }}>
                        <XAxis type="number" hide />
                        <YAxis type="category" dataKey="name" hide />
                        <Tooltip cursor={{ fill: 'hsl(var(--muted))' }} />
                        <Bar dataKey="value" radius={[0, 4, 4, 0]} >
                           {ordenesDeTrabajoData.map((entry) => <Cell key={entry.name} fill={entry.fill} />)}
                        </Bar>
                    </RechartsBarChart>
                </ResponsiveContainer>
            </ChartCard>
        </div>
        
         <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard title="Fallas Causaron Daños" value={stats.fallas} icon={Zap} />
            <StatCard title="Equipos Detenidos" value={stats.equiposDetenidos} icon={XCircle} />
            <StatCard title="Paradas Planificadas" value={stats.paradasPlanificadas} icon={Clock} />
            <StatCard title="Paradas no planificadas" value={stats.paradasNoPlanificadas} icon={AlertCircle} />
        </div>
        
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
             <ChartCard title="Prioridades en Tareas" isLoading={dataLoading}>
                <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={[{name: 'Alta', value: 97.7}]} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={80} label={renderCustomizedLabel}><Cell fill="#ef4444" /></Pie><Tooltip/></PieChart></ResponsiveContainer>
             </ChartCard>
             <PlaceholderCard title="Solicitudes de Trabajo" />
             <PlaceholderCard title="Severidad de las Fallas" />
        </div>

        {overdueMaintenance.length > 0 && (
            <Card className="border-destructive">
                <CardHeader>
                    <CardTitle className="text-destructive flex items-center gap-2">
                        <AlertTriangle /> Alertas de Mantenimiento Vencido
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm mb-4">Los siguientes equipos tienen más de 180 días sin un mantenimiento preventivo registrado:</p>
                    <ul className="list-disc pl-5 space-y-1 text-sm">
                        {overdueMaintenance.slice(0, 5).map(item => (
                            <li key={item.id}>
                                <Link href={`/inventario/${item.id}`} className="font-semibold hover:underline">{item.nombreEquipo}</Link>
                                <span className="text-muted-foreground"> (Usuario: {item.usuarioAsignado}, Sede: {item.ubicacion})</span>
                            </li>
                        ))}
                    </ul>
                    {overdueMaintenance.length > 5 && (
                        <p className="text-sm text-muted-foreground mt-2">... y {overdueMaintenance.length - 5} más.</p>
                    )}
                </CardContent>
            </Card>
        )}
    </div>
  );
}

export default function DashboardPage() {
    return (
        <AppShell>
            <InventoryProvider>
                <DashboardPageContent />
            </InventoryProvider>
        </AppShell>
    );
}
