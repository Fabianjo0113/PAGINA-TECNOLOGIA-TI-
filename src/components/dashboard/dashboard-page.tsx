
"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { getPendingViaticosCount, getPendingOrdersCount, getUpcomingMaintenanceCount, getActas } from '@/lib/actions';
import { getTasks } from '@/lib/actions/tasks';
import { getPrestamosEquipos } from '@/lib/actions/prestamos';
import type { ActaData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid } from 'recharts';
import { PageHeader } from '@/components/page-header';
import { Plane, ShoppingCart, CheckCircle, Wrench, AlertTriangle, Package, Calendar, BarChart2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import type { DateRange } from "react-day-picker"
import { subDays, format, isPast, differenceInDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { regions } from '@/lib/regional-data';
import DashboardLoading from './loading';
import { useLanguage } from '@/context/language-context';

const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "#8884d8"];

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

const ChartPlaceholder = ({ title }: { title: string }) => {
    const { t } = useLanguage();
    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base">{title}</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-center h-60 text-muted-foreground">
                <div className="text-center">
                    <BarChart2 className="mx-auto h-8 w-8" />
                    <p className="text-sm mt-2">{t('no_results')}</p>
                </div>
            </CardContent>
        </Card>
    );
};


export default function DashboardPageComponent() {
    const { t } = useLanguage();
    const [stats, setStats] = useState({
        viaticosPendientes: 0,
        pedidosElab: 0,
        otsFinalizadas: 0,
        mantenimientosAtrasados: 0,
        tareasPlanificadas: 0,
        tareasNoPlanificadas: 0,
        cumplimientoPrestamos: 0,
        fallasDanos: 0,
        equiposDetenidos: 0,
        paradasPlanificadas: 0,
        paradasNoPlanificadas: 0,
    });
    const [taskPriorities, setTaskPriorities] = useState([]);
    const [actas, setActas] = useState<ActaData[]>([]);
    const [loading, setLoading] = useState(true);
    const [dateRange, setDateRange] = useState<DateRange | undefined>({
      from: subDays(new Date(), 29),
      to: new Date(),
    })

    useEffect(() => {
        async function fetchData() {
            setLoading(true);
            const [
                viaticosCount, 
                pedidosCount, 
                maintenanceCount,
                tasks,
                prestamos,
                actasData
            ] = await Promise.all([
                getPendingViaticosCount(),
                getPendingOrdersCount(),
                getUpcomingMaintenanceCount(),
                getTasks(),
                getPrestamosEquipos(),
                getActas()
            ]);

            setActas(actasData);

            const completedTasks = tasks.filter(t => t.status === 'COMPLETADO').length;
            
            const priorities = tasks.reduce((acc, task) => {
                acc[task.priority] = (acc[task.priority] || 0) + 1;
                return acc;
            }, {} as Record<string, number>);

            const priorityData = Object.entries(priorities).map(([name, value]) => ({ name, value }));
            
            const totalPrestamos = prestamos.length;
            const prestamosCumplidos = prestamos.filter(p => p.status === 'Devuelto').length;
            const cumplimiento = totalPrestamos > 0 ? (prestamosCumplidos / totalPrestamos) * 100 : 0;

            setStats({
                viaticosPendientes: viaticosCount,
                pedidosElab: pedidosCount,
                otsFinalizadas: completedTasks,
                mantenimientosAtrasados: maintenanceCount,
                tareasPlanificadas: tasks.filter(t => t.taskType === 'MANTENIMIENTO').length,
                tareasNoPlanificadas: tasks.filter(t => t.taskType !== 'MANTENIMIENTO' && t.taskType !== undefined).length,
                cumplimientoPrestamos: cumplimiento,
                fallasDanos: 0,
                equiposDetenidos: 0,
                paradasPlanificadas: 0,
                paradasNoPlanificadas: 0,
            });
            setTaskPriorities(priorityData as any);
            setLoading(false);
        }
        fetchData();
    }, []);
    
    const planificadasData = useMemo(() => [
        { name: 'Planificadas', value: stats.tareasPlanificadas },
        { name: 'No Planificadas', value: stats.tareasNoPlanificadas },
    ].filter(item => item.value > 0), [stats.tareasPlanificadas, stats.tareasNoPlanificadas]);

    const actasPorMes = useMemo(() => {
        const monthMap = new Map<string, number>();
        const lastYear = subDays(new Date(), 365);
        actas.forEach(acta => {
            const fecha = new Date(acta.fechaCreacion as string);
            if (fecha > lastYear) {
                const monthKey = format(fecha, 'MMM yyyy', { locale: es });
                monthMap.set(monthKey, (monthMap.get(monthKey) || 0) + 1);
            }
        });
        const sortedKeys = Array.from(monthMap.keys()).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
        return sortedKeys.map(key => ({ name: key, Actas: monthMap.get(key) }));
    }, [actas]);

    if (loading) {
        return <DashboardLoading />;
    }

    return (
        <div className="w-full space-y-6">
             <header className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                 <PageHeader title="Dashboard Principal" description="Visión general de las métricas clave de operaciones." />
                 <div className="flex items-center gap-2">
                    <DateRangePicker date={dateRange} setDate={setDateRange} />
                     <Select defaultValue="Todos">
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Todas las Regionales" />
                        </SelectTrigger>
                        <SelectContent>
                             <SelectItem value="Todos">Todas las Regionales</SelectItem>
                            {regions.map(r => <SelectItem key={r.slug} value={r.name}>{r.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                 </div>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="Viáticos Pendientes" value={stats.viaticosPendientes} icon={Plane} />
                <StatCard title="Pedidos e-lab" value={stats.pedidosElab} icon={ShoppingCart} />
                <StatCard title="OTs Finalizadas" value={stats.otsFinalizadas} icon={CheckCircle} />
                <StatCard title="Mantenimientos Atrasados" value={stats.mantenimientosAtrasados} icon={Wrench} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                 <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Tareas Planificadas vs No Planificadas</CardTitle>
                    </CardHeader>
                    <CardContent className="h-60 flex items-center justify-center">
                         {planificadasData.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={planificadasData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                                        {planificadasData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip formatter={(value) => `${value} tareas`} />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                         ) : <ChartPlaceholder title="" />}
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Porcentaje de Cumplimiento (Préstamos)</CardTitle>
                    </CardHeader>
                    <CardContent className="h-60 flex items-center justify-center">
                        <div className="relative h-40 w-40">
                             <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={[{ name: 'Cumplido', value: stats.cumplimientoPrestamos }, { name: 'No Cumplido', value: 100 - stats.cumplimientoPrestamos }]} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={2}>
                                        <Cell fill="hsl(var(--primary))" />
                                        <Cell fill="hsl(var(--muted))" />
                                    </Pie>
                                </PieChart>
                            </ResponsiveContainer>
                             <div className="absolute inset-0 flex items-center justify-center">
                                <span className="text-3xl font-bold">{stats.cumplimientoPrestamos.toFixed(1)}%</span>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Órdenes de Trabajo (Actas) / Mes</CardTitle>
                    </CardHeader>
                     <CardContent className="h-60">
                        {actasPorMes.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={actasPorMes}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="name" fontSize={10} tickLine={false} axisLine={false} />
                                    <YAxis fontSize={10} tickLine={false} axisLine={false} />
                                    <Tooltip />
                                    <Bar dataKey="Actas" fill={COLORS[0]} radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : <ChartPlaceholder title="" />}
                    </CardContent>
                </Card>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="Fallas Causaron Daños" value={stats.fallasDanos} icon={AlertTriangle} />
                <StatCard title="Equipos Detenidos" value={stats.equiposDetenidos} icon={Package} />
                <StatCard title="Paradas Planificadas" value={stats.paradasPlanificadas} icon={Calendar} />
                <StatCard title="Paradas no planificadas" value={stats.paradasNoPlanificadas} icon={AlertTriangle} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Prioridades en Tareas</CardTitle>
                    </CardHeader>
                    <CardContent className="h-60 flex items-center justify-center">
                         <ResponsiveContainer width="100%" height="100%">
                             <PieChart>
                                 <Pie data={taskPriorities} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={5}>
                                     {taskPriorities.map((entry, index) => (
                                         <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                     ))}
                                 </Pie>
                                 <Tooltip />
                                 <Legend />
                             </PieChart>
                         </ResponsiveContainer>
                    </CardContent>
                </Card>
                <ChartPlaceholder title="Solicitudes de Trabajo" />
                <ChartPlaceholder title="Severidad de las Fallas" />
            </div>
        </div>
    );
}
