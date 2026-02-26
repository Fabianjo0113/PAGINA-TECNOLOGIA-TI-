
"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { getPendingViaticosCount, getPendingOrdersCount, getUpcomingMaintenanceCount } from '@/lib/actions/notifications';
import { getTasks } from '@/lib/actions/tasks';
import { getPrestamosEquipos } from '@/lib/actions/prestamos';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { PageHeader } from '@/components/page-header';
import { Plane, ShoppingCart, CheckCircle, Wrench, AlertTriangle, Package, Calendar, BarChart2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import type { DateRange } from "react-day-picker"
import { subDays } from 'date-fns';
import { regions } from '@/lib/regional-data';
import DashboardLoading from './loading';

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884d8"];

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

const ChartPlaceholder = ({ title }: { title: string }) => (
    <Card>
        <CardHeader>
            <CardTitle className="text-base">{title}</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-48 text-muted-foreground">
            <div className="text-center">
                 <BarChart2 className="mx-auto h-8 w-8" />
                <p className="text-sm mt-2">Sin datos para mostrar</p>
            </div>
        </CardContent>
    </Card>
);


export default function DashboardPageComponent() {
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
                prestamos
            ] = await Promise.all([
                getPendingViaticosCount(),
                getPendingOrdersCount(),
                getUpcomingMaintenanceCount(),
                getTasks(),
                getPrestamosEquipos()
            ]);

            const completedTasks = tasks.filter(t => t.status === 'COMPLETADO').length;
            
            const priorities = tasks.reduce((acc, task) => {
                acc[task.priority] = (acc[task.priority] || 0) + 1;
                return acc;
            }, {} as Record<string, number>);

            const priorityData = Object.entries(priorities).map(([name, value]) => ({ name, value }));
            
            const totalPrestamos = prestamos.length;
            const prestamosCumplidos = prestamos.filter(p => p.status === 'Devuelto').length; // Simplified logic
            const cumplimiento = totalPrestamos > 0 ? (prestamosCumplidos / totalPrestamos) * 100 : 0;

            setStats({
                viaticosPendientes: viaticosCount,
                pedidosElab: pedidosCount,
                otsFinalizadas: completedTasks,
                mantenimientosAtrasados: maintenanceCount,
                // Placeholders for other stats
                tareasPlanificadas: tasks.filter(t => t.taskType === 'MANTENIMIENTO').length,
                tareasNoPlanificadas: tasks.filter(t => t.taskType !== 'MANTENIMIENTO').length,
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
    
     if (loading) {
        return <DashboardLoading />;
    }

    return (
        <div className="w-full space-y-6">
             <header className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                 <PageHeader title="Dashboard" description="Visión general de las métricas clave de operaciones." />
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
                <ChartPlaceholder title="Tareas Planificadas vs No Planificadas" />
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
                <ChartPlaceholder title="Órdenes de Trabajo (Actas)" />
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
