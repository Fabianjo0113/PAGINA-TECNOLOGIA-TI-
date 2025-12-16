
"use client";

import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import { Loader2, Calendar as CalendarIcon, ArrowUp, ArrowDown, ExternalLink, Package, Handshake, Plane, Wrench } from "lucide-react";
import { PendingApprovalPage } from "@/components/pending-approval-page";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import type { DateRange } from "react-day-picker";
import { addDays, format } from "date-fns";
import { es } from 'date-fns/locale';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  RadialBarChart,
  RadialBar,
  Legend,
} from 'recharts';
import { cn } from "@/lib/utils";
import Link from 'next/link';
import { getPrestamosEquipos, getPendingViaticos, getPendingOrdersCount, getMantenimientosProgramados } from '@/lib/actions';
import { Skeleton } from "@/components/ui/skeleton";
import type { PrestamoEquipoData } from "@/lib/schema";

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
  
  const [date, setDate] = useState<DateRange | undefined>({
    from: addDays(new Date(), -30),
    to: new Date(),
  });

  const [prestamos, setPrestamos] = useState<PrestamoEquipoData[]>([]);
  const [pendingViaticos, setPendingViaticos] = useState(0);
  const [pendingOrders, setPendingOrders] = useState(0);
  const [scheduledMaintenances, setScheduledMaintenances] = useState(0);
  
  useEffect(() => {
    async function fetchData() {
      setDataLoading(true);
      const [prestamosData, viaticosCount, ordersCount, maintenancesData] = await Promise.all([
        getPrestamosEquipos(),
        getPendingViaticos(),
        getPendingOrdersCount(),
        getMantenimientosProgramados()
      ]);
      setPrestamos(prestamosData);
      setPendingViaticos(viaticosCount.length);
      setPendingOrders(ordersCount);
      setScheduledMaintenances(maintenancesData.filter(m => m.status === 'Pendiente').length);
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

  const loanStatusData = useMemo(() => {
      const statusCounts = prestamos.reduce((acc, p) => {
        const status = p.status || 'Indefinido';
        acc[status] = (acc[status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      return Object.entries(statusCounts).map(([name, value]) => ({ name, value }));
  }, [prestamos]);
  
  const totalLoans = prestamos.length;
  const completedLoans = prestamos.filter(p => p.status === 'Devuelto').length;
  const cumplimientoData = totalLoans > 0 ? [{ name: 'cumplimiento', value: parseFloat(((completedLoans / totalLoans) * 100).toFixed(1)) }] : [{ name: 'cumplimiento', value: 0 }];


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
            <div className="flex items-center gap-2">
                <DateRangePicker date={date} setDate={setDate} />
            </div>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {kpiData.map(item => <KpiCard key={item.title} {...item} />)}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="lg:col-span-1">
                <CardHeader><CardTitle className="text-base">Estado de Préstamos</CardTitle></CardHeader>
                <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                        <PieChart>
                             <Pie data={loanStatusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={50} paddingAngle={2} labelLine={false} label={({ cx, cy, midAngle, innerRadius, outerRadius, value }) => {
                                const RADIAN = Math.PI / 180;
                                const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                                const x = cx + radius * Math.cos(-midAngle * RADIAN);
                                const y = cy + radius * Math.sin(-midAngle * RADIAN);
                                return (<text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" className="font-bold text-xs">{value}</text>);
                            }}>
                                {loanStatusData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip />
                            <Legend iconType="circle" wrapperStyle={{fontSize: "12px"}}/>
                        </PieChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
            <Card className="lg:col-span-1">
                <CardHeader><CardTitle className="text-base">Cumplimiento de Devoluciones</CardTitle></CardHeader>
                <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                         <RadialBarChart innerRadius="70%" outerRadius="85%" barSize={20} data={cumplimientoData} startAngle={90} endAngle={-270}>
                            <RadialBar background dataKey='value' cornerRadius={10} fill="hsl(var(--primary))" />
                            <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" className="text-3xl font-bold fill-foreground">{`${cumplimientoData[0].value}%`}</text>
                            <Legend iconSize={10} layout="vertical" verticalAlign="middle" align="right" wrapperStyle={{ right: '10%', top: '50%', transform: 'translateY(-50%)', fontSize: "12px"}} payload={[{value: 'Préstamos Devueltos', type: 'circle', color: 'hsl(var(--primary))'}]} />
                        </RadialBarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
            <Card className="lg:col-span-1">
                <CardHeader><CardTitle className="text-base">Distribución de Préstamos</CardTitle></CardHeader>
                <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={loanStatusData} layout="vertical" margin={{ left: 20 }}>
                            <XAxis type="number" hide />
                            <YAxis dataKey="name" type="category" hide />
                            <Tooltip cursor={{ fill: 'hsl(var(--muted))' }} contentStyle={{backgroundColor: 'hsl(var(--background))'}}/>
                            <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={20}>
                                 {loanStatusData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
        </div>
    </div>
  );
}
