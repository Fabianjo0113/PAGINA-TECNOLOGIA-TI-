
"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { getViaticos } from '@/lib/actions';
import type { ViaticosData } from '@/lib/schema';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { format, subDays, startOfMonth, getMonth, getYear } from 'date-fns';
import { es } from 'date-fns/locale';
import { formatCurrency } from '@/lib/utils';
import { DollarSign, Plane, Clock, CheckCircle } from 'lucide-react';
import ViaticosDashboardLoading from './loading';

const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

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

const calculateTotal = (items: ViaticosData['items']) => {
    if (!items) return 0;
    return items.reduce((total, item) => total + (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0), 0);
};

export default function ViaticosDashboardPage() {
    const [viaticos, setViaticos] = useState<(ViaticosData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            setLoading(true);
            const data = await getViaticos();
            setViaticos(data);
            setLoading(false);
        }
        fetchData();
    }, []);

    const stats = useMemo(() => {
        const approvedOrPaid = viaticos.filter(v => v.status === 'Pagado' || v.status === 'Programado' || v.status === 'Aprobado por Gerencia');
        const totalSpent = approvedOrPaid.reduce((acc, v) => acc + calculateTotal(v.items), 0);
        const pendingCount = viaticos.filter(v => v.status === 'Pendiente' || v.status === 'Aprobado por Lider').length;
        const totalTrips = viaticos.length;
        const completedTrips = viaticos.filter(v => v.status === 'Pagado').length;

        return { totalSpent, pendingCount, totalTrips, completedTrips };
    }, [viaticos]);

    const expensesByRegion = useMemo(() => {
        const regionMap = new Map<string, number>();
        viaticos.forEach(v => {
            if (v.status === 'Pagado' || v.status === 'Programado' || v.status === 'Aprobado por Gerencia') {
                const total = calculateTotal(v.items);
                const region = v.regional || 'No especificada';
                regionMap.set(region, (regionMap.get(region) || 0) + total);
            }
        });
        return Array.from(regionMap.entries()).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value);
    }, [viaticos]);

    const expensesByMonth = useMemo(() => {
        const monthMap = new Map<string, number>();
        viaticos.forEach(v => {
            if (v.fecha && (v.status === 'Pagado' || v.status === 'Programado' || v.status === 'Aprobado por Gerencia')) {
                const date = new Date(v.fecha);
                const monthKey = format(date, 'yyyy-MM');
                const total = calculateTotal(v.items);
                monthMap.set(monthKey, (monthMap.get(monthKey) || 0) + total);
            }
        });
        return Array.from(monthMap.entries()).map(([name, value]) => ({ name, value })).sort((a,b) => a.name.localeCompare(b.name));
    }, [viaticos]);

    if (loading) {
        return <ViaticosDashboardLoading />;
    }

    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Dashboard de Viáticos"
                description="Análisis y resumen del estado de los viáticos de la organización."
            />
            
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard title="Total Gastado" value={formatCurrency(stats.totalSpent)} icon={DollarSign} />
                <StatCard title="Solicitudes Pendientes" value={stats.pendingCount} icon={Clock} />
                <StatCard title="Total Viajes Registrados" value={stats.totalTrips} icon={Plane} />
                <StatCard title="Viajes Completados (Pagados)" value={stats.completedTrips} icon={CheckCircle} />
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Gastos por Regional</CardTitle>
                </CardHeader>
                <CardContent className="h-[350px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={expensesByRegion}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false}/>
                            <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-45} textAnchor="end" height={60} />
                            <YAxis tickFormatter={(val) => `$${(Number(val) / 1000000).toFixed(1)}M`} tick={{ fontSize: 12 }} />
                            <Tooltip formatter={(value: number) => formatCurrency(value)} />
                            <Bar dataKey="value" name="Gasto" radius={[4, 4, 0, 0]}>
                               {expensesByRegion.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                               ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Histórico de Gastos Mensuales</CardTitle>
                </CardHeader>
                <CardContent className="h-[350px]">
                     <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={expensesByMonth}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="name" tickFormatter={(str) => format(new Date(str), "MMM yy", {locale: es})} tick={{ fontSize: 12 }} />
                            <YAxis tickFormatter={(val) => `$${(Number(val) / 1000000).toFixed(1)}M`} tick={{ fontSize: 12 }} />
                            <Tooltip formatter={(value: number) => formatCurrency(value)} />
                            <Bar dataKey="value" fill="hsl(var(--primary))" name="Total Gastado" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
        </div>
    );
}
