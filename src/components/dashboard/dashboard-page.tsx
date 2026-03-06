"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { getPendingViaticosCount, getPendingOrdersCount, getUpcomingMaintenanceCount, getActas } from '@/lib/actions';
import { getTasks } from '@/lib/actions/tasks';
import { getPrestamosEquipos } from '@/lib/actions/prestamos';
import type { ActaData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid } from 'recharts';
import { PageHeader } from '@/components/page-header';
import { Plane, ShoppingCart, CheckCircle, Wrench, AlertTriangle, Package, Calendar, BarChart2, DollarSign } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import type { DateRange } from "react-day-picker"
import { subDays, format, isPast, differenceInDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { regions } from '@/lib/regional-data';
import DashboardLoading from './loading';
import { useLanguage } from '@/context/language-context';
import { AdminCard } from '../admin-card';
import { QuickAccessCard } from '../quick-access-card';
import { TeamMembersCard } from '../team-members-card';
import { AiFeaturesCard } from '../ai-features-card';
import { FinancialCard } from '../financial-card';
import { OperationsCard } from '../operations-card';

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
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            setLoading(true);
            const [
                viaticosCount, 
                pedidosCount, 
                maintenanceCount,
                tasks,
            ] = await Promise.all([
                getPendingViaticosCount(),
                getPendingOrdersCount(),
                getUpcomingMaintenanceCount(),
                getTasks(),
            ]);

            const completedTasks = tasks.filter(t => t.status === 'COMPLETADO').length;

            setStats({
                viaticosPendientes: viaticosCount,
                pedidosElab: pedidosCount,
                otsFinalizadas: completedTasks,
                mantenimientosAtrasados: maintenanceCount,
            });
            setLoading(false);
        }
        fetchData();
    }, []);
    
    if (loading) {
        return <DashboardLoading />;
    }

    return (
        <div className="w-full space-y-6">
             <PageHeader title="Dashboard Principal" description="Visión general de las métricas clave de operaciones." />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="Viáticos Pendientes" value={stats.viaticosPendientes} icon={Plane} />
                <StatCard title="Pedidos e-lab" value={stats.pedidosElab} icon={ShoppingCart} />
                <StatCard title="OTs Finalizadas" value={stats.otsFinalizadas} icon={CheckCircle} />
                <StatCard title="Mantenimientos Atrasados" value={stats.mantenimientosAtrasados} icon={Wrench} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                <QuickAccessCard />
                <OperationsCard />
                <FinancialCard />
                <AiFeaturesCard />
                <TeamMembersCard />
                <AdminCard />
            </div>
        </div>
    );
}
