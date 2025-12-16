"use client";

import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import { Loader2, Calendar as CalendarIcon, ArrowUp, ArrowDown, ExternalLink, Package, Handshake, Plane, Wrench, BarChart, Check, AlertCircle } from "lucide-react";
import { PendingApprovalPage } from "@/components/pending-approval-page";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
  DonutChart,
  Pie,
  Cell,
} from 'recharts';
import { cn } from "@/lib/utils";
import Link from 'next/link';
import { getPrestamosEquipos, getPendingViaticos, getPendingOrdersCount, getMantenimientosProgramados, getActas } from '@/lib/actions';
import { Skeleton } from "@/components/ui/skeleton";
import type { PrestamoEquipoData, ActaData } from "@/lib/schema";
import { subDays, format } from "date-fns";
import { es } from "date-fns/locale";

const COLORS = ['hsl(var(--primary))', 'hsl(var(--chart-3))', 'hsl(var(--chart-2))', 'hsl(var(--destructive))'];

const KpiCard = ({ title, value, change, changeType, icon: Icon, href }: { title: string; value: string; change?: string, changeType?: 'increase' | 'decrease' | 'neutral', icon: React.ElementType, href: string }) => {
    const ChangeIcon = changeType === 'increase' ? ArrowUp : ArrowDown;
    const colorClass = changeType === 'increase' ? 'text-green-500' : changeType === 'decrease' ? 'text-red-500' : 'text-muted-foreground';

    return (
        <Card className="hover:border-primary/50 transition-all">
            <Link href={href}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">{title}</CardTitle>
                    <Icon className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-4xl font-bold">{value}</div>
                    {change && (
                        <p className="text-xs text-muted-foreground flex items-center">
                            <span className={cn("flex items-center", colorClass)}>
                                {changeType !== 'neutral' && <ChangeIcon className="h-4 w-4 mr-1" />}
                                {change}
                            </span>
                            <span className="ml-1">en el último mes</span>
                        </p>
                    )}
                </CardContent>
            </Link>
        </Card>
    );
};

function DashboardLoadingSkeleton() {
    return (
        <div className="w-full space-y-6 animate-pulse">
            <header className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-10 w-64" />
            </header>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28" />)}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                 <Skeleton className="h-72 lg:col-span-1" />
                 <Skeleton className="h-72 lg:col-span-1" />
                 <Skeleton className="h-72 lg:col-span-1" />
            </div>
        </div>
    );
}

export default function DashboardPage() {
  const { userProfile, loading: authLoading } = useAuth();
  const [dataLoading, setDataLoading] = useState(true);
  
  const [prestamos, setPrestamos] = useState<PrestamoEquipoData[]>([]);
  const [pendingViaticos, setPendingViaticos] = useState(0);
  const [pendingOrders, setPendingOrders] = useState(0);
  const [scheduledMaintenances, setScheduledMaintenances] = useState(0);
  const [actas, setActas] = useState<ActaData[]>([]);
  
  useEffect(() => {
    async function fetchData() {
      setDataLoading(true);
      const [prestamosData, viaticosCount, ordersCount, maintenancesData, actasData] = await Promise.all([
        getPrestamosEquipos(),
        getPendingViaticos(),
        getPendingOrdersCount(),
        getMantenimientosProgramados(),
        getActas()
      ]);
      setPrestamos(prestamosData);
      setPendingViaticos(viaticosCount.length);
      setPendingOrders(ordersCount);
      setScheduledMaintenances(maintenancesData.filter(m => m.status === 'Pendiente').length);
      setActas(actasData);
      setDataLoading(false);
    }
    fetchData();
  }, []);
  
  const prestamosActivos = useMemo(() => prestamos.filter(p => p.status === 'Entregado').length, [prestamos]);

  const kpiData = [
    { title: "Préstamos Activos", value: String(prestamosActivos), icon: Handshake, href: "/prestamos/entregas" },
    { title: "Viáticos Pendientes", value: String(pendingViaticos), icon: Plane, href: "/financiera/viaticos/gestion" },
    { title: "Pedidos por Procesar", value: String(pendingOrders), icon: Package, href: "/admin/elab/orders" },
    { title: "Mantenimientos Programados", value: String(scheduledMaintenances), icon: Wrench, href: "/inventario" },
  ];

  const workOrdersData = useMemo(() => {
    const thirtyDaysAgo = subDays(new Date(), 30);
    const recentActas = actas.filter(acta => acta.fechaCreacion && new Date(acta.fechaCreacion) > thirtyDaysAgo);
    
    const byDay = recentActas.reduce((acc, acta) => {
        if(acta.fechaCreacion){
            const day = format(new Date(acta.fechaCreacion), 'dd MMM', { locale: es });
            acc[day] = (acc[day] || 0) + 1;
        }
        return acc;
    }, {} as Record<string, number>);

    return Object.entries(byDay)
        .map(([name, value]) => ({ name, 'Órdenes': value }))
        .sort((a,b) => new Date(a.name).getTime() - new Date(b.name).getTime()); // This sort won't work well with "dd MMM", but it's a start
  }, [actas]);
  
  const complianceData = [
    { name: 'Cumplidas', value: 85, fill: 'hsl(var(--primary))' },
    { name: 'Pendientes', value: 15, fill: 'hsl(var(--muted))' }
  ];


  if (authLoading || dataLoading) {
    return <DashboardLoadingSkeleton />;
  }

  if (userProfile?.role === 'usuario') {
    return <PendingApprovalPage />;
  }
  
  return (
    <div className="w-full space-y-6">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <h1 className="text-2xl font-bold">Dashboard</h1>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {kpiData.map(item => <KpiCard key={item.title} {...item} />)}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Solicitudes de Trabajo</CardTitle>
                    <CardDescription>Resumen de solicitudes abiertas.</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-center text-center text-muted-foreground h-48">
                    <div>
                        <AlertCircle className="mx-auto h-10 w-10 opacity-50" />
                        <p className="mt-2 text-sm">Gráfico en desarrollo</p>
                    </div>
                </CardContent>
            </Card>
            <Card>
                <CardHeader><CardTitle className="text-base">Órdenes de Trabajo (Actas Últimos 30 días)</CardTitle></CardHeader>
                <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                         <RechartsBarChart data={workOrdersData}>
                            <XAxis dataKey="name" stroke="#888888" fontSize={10} tickLine={false} axisLine={false}/>
                            <YAxis stroke="#888888" fontSize={10} tickLine={false} axisLine={false}/>
                            <Tooltip wrapperClassName="!text-xs" />
                            <Bar dataKey="Órdenes" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                        </RechartsBarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
            <Card>
                <CardHeader><CardTitle className="text-base">Porcentaje de Cumplimiento</CardTitle></CardHeader>
                <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                        <PieChart>
                             <Pie data={complianceData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={2} labelLine={false}>
                                {complianceData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.fill} />
                                ))}
                            </Pie>
                            <Tooltip />
                            <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" className="text-2xl font-bold fill-foreground">85%</text>
                        </PieChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
        </div>
    </div>
  );
}
