
"use client";

import { useEffect, useState, useMemo } from 'react';
import { getActas } from '@/lib/actions/actas';
import { getPrestamosEquipos } from '@/lib/actions/prestamos';
import type { ActaData, PrestamoEquipoData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend } from 'recharts';
import { format, subDays, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';
import { es } from 'date-fns/locale';
import { PageHeader } from '@/components/page-header';
import { FileText, Handshake, CheckCircle, FileWarning } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { AppShell } from '@/components/app-shell';
import MapSection from '@/components/operaciones/map-section';
import { GeolocationTracker } from '@/components/operaciones/geolocation-tracker';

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

function OperacionesDashboardPageComponent() {
    const [actas, setActas] = useState<ActaData[]>([]);
    const [prestamos, setPrestamos] = useState<PrestamoEquipoData[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            setLoading(true);
            const [actasData, prestamosData] = await Promise.all([
                getActas(),
                getPrestamosEquipos(),
            ]);
            setActas(actasData);
            setPrestamos(prestamosData);
            setLoading(false);
        }
        fetchData();
    }, []);

    const stats = useMemo(() => {
        const actasFinalizadas = actas.filter(a => a.status === 'Finalizado').length;
        const actasBorrador = actas.filter(a => a.status === 'Borrador').length;
        const prestamosActivos = prestamos.filter(p => p.status === 'Entregado').length;
        const prestamosDevueltos = prestamos.filter(p => p.status === 'Devuelto').length;
        return { actasFinalizadas, actasBorrador, prestamosActivos, prestamosDevueltos };
    }, [actas, prestamos]);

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
        const sortedKeys = Array.from(monthMap.keys()).sort((a,b) => new Date(a).getTime() - new Date(b).getTime());
        return sortedKeys.map(key => ({ name: key, Actas: monthMap.get(key) }));
    }, [actas]);

    const prestamosStatusData = useMemo(() => [
        { name: 'Activos', value: stats.prestamosActivos },
        { name: 'Devueltos', value: stats.prestamosDevueltos },
        { name: 'Pendientes', value: prestamos.filter(p=>p.status === 'Pendiente').length},
    ], [stats, prestamos]);
    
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
                <Skeleton className="h-96 w-full" />
                <div className="grid gap-4 lg:grid-cols-2">
                    <Skeleton className="h-80" />
                    <Skeleton className="h-80" />
                </div>
            </div>
        );
    }


    return (
        <div className="space-y-6">
            <PageHeader title="Dashboard de Operaciones" description="Métricas clave sobre mantenimientos y préstamo de equipos." />
            
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard title="Actas Finalizadas" value={stats.actasFinalizadas} icon={FileText} description="Total de mantenimientos completados." />
                <StatCard title="Actas en Borrador" value={stats.actasBorrador} icon={FileWarning} description="Mantenimientos pendientes por finalizar." />
                <StatCard title="Préstamos Activos" value={stats.prestamosActivos} icon={Handshake} description="Equipos actualmente en préstamo." />
                <StatCard title="Préstamos Devueltos" value={stats.prestamosDevueltos} icon={CheckCircle} description="Equipos devueltos y disponibles." />
            </div>

            <GeolocationTracker />

            <MapSection />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Actividad de Mantenimiento (Últimos 12 Meses)</CardTitle>
                    </CardHeader>
                    <CardContent className="h-[300px]">
                         <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={actasPorMes}>
                                <defs>
                                    <linearGradient id="colorActas" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8}/>
                                    <stop offset="95%" stopColor="#8884d8" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                                <YAxis fontSize={12} tickLine={false} axisLine={false} />
                                <Tooltip />
                                <Area type="monotone" dataKey="Actas" stroke="#8884d8" fill="url(#colorActas)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Estado de Préstamos</CardTitle>
                    </CardHeader>
                    <CardContent className="h-[300px]">
                         <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={prestamosStatusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                                    {prestamosStatusData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

export default function OperacionesDashboardPage() {
    return (
        <AppShell>
            <OperacionesDashboardPageComponent />
        </AppShell>
    )
}
