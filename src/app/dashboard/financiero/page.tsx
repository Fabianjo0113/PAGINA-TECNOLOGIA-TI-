"use client";

import { useEffect, useState, useMemo } from 'react';
import { getViaticos } from '@/lib/actions/viaticos';
import type { ViaticosData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend } from 'recharts';
import { format, subDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { PageHeader } from '@/components/page-header';
import { DollarSign, Clock, Plane, CheckCircle } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { AppShell } from '@/components/app-shell';

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042"];

const StatCard = ({ title, value, icon: Icon, description }: { title: string; value: string | number; icon: React.ElementType; description: string; }) => (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            <Icon className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
            <div className="text-2xl font-bold">{value}</div>
            <p className="text-xs text-muted-foreground">{description}</p>
        </CardContent>
    </Card>
);

const calculateTotal = (items: ViaticosData['items']) => {
  if (!items) return 0;
  return items.reduce((total, item) => total + (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0), 0);
};

function FinancieroDashboardPageComponent() {
    const [viaticos, setViaticos] = useState<(ViaticosData & { id: string})[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            setLoading(true);
            const viaticosData = await getViaticos();
            setViaticos(viaticosData);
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

    const viaticosByRegional = useMemo(() => {
        const regionalMap = new Map<string, number>();
        viaticos.forEach(v => {
            const total = calculateTotal(v.items);
            const regional = v.regional || 'No especificada';
            regionalMap.set(regional, (regionalMap.get(regional) || 0) + total);
        });
        return Array.from(regionalMap.entries()).map(([name, value]) => ({ name, value }));
    }, [viaticos]);
    
    if (loading) {
        return (
            <div className="space-y-6">
                <Skeleton className="h-10 w-1/3" />
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <Skeleton className="h-28" />
                    <Skeleton className="h-28" />
                    <Skeleton className="h-28" />
                    <Skeleton className="h-28" />
                </div>
                <div className="grid gap-4 lg:grid-cols-2">
                    <Skeleton className="h-80" />
                    <Skeleton className="h-80" />
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <PageHeader title="Dashboard Financiero" description="Análisis y métricas clave del módulo de viáticos y gastos." />
            
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard title="Total Aprobado/Pagado" value={formatCurrency(stats.totalSpent)} icon={DollarSign} description="Suma de todos los viáticos pagados." />
                <StatCard title="Solicitudes Pendientes" value={stats.pendingCount} icon={Clock} description="Viáticos esperando aprobación." />
                <StatCard title="Total Viajes Registrados" value={stats.totalTrips} icon={Plane} description="Todas las solicitudes creadas." />
                <StatCard title="Viajes Completados" value={stats.completedTrips} icon={CheckCircle} description="Viáticos que han sido pagados." />
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Gastos de Viáticos por Regional</CardTitle>
                </CardHeader>
                <CardContent className="h-[400px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={viaticosByRegional}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" fontSize={10} angle={-45} textAnchor="end" height={80} interval={0} />
                            <YAxis fontSize={12} tickFormatter={(value) => `$${Number(value) / 1000}k`} />
                            <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                            <Legend />
                            <Bar dataKey="value" name="Gasto Total" fill="#8884d8">
                                {viaticosByRegional.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
        </div>
    );
}

export default function FinancieroDashboardPage() {
    return (
        <AppShell>
            <FinancieroDashboardPageComponent />
        </AppShell>
    );
}
