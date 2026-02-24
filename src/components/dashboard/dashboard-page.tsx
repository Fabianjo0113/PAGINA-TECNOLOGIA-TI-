
"use client";

import { useMemo, useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useInventory } from '@/contexts/inventory-context';
import { getActas } from '@/lib/actions/actas';
import { getPrestamosEquipos } from '@/lib/actions/prestamos';
import { getViaticos } from '@/lib/actions/viaticos';
import type { ActaData, PrestamoEquipoData, ViaticosData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AreaChartReport } from '@/components/charts/area-chart';
import { WelcomeCard } from '@/components/welcome-card';
import { QuickAccessCard } from '@/components/quick-access-card';
import { TeamMembersCard } from '@/components/team-members-card';
import { AdminCard } from '@/components/admin-card';
import { FinancialCard } from '@/components/financial-card';
import DashboardLoading from './loading';
import { format, subDays, differenceInDays } from 'date-fns';
import { es } from 'date-fns/locale';

export default function DashboardPageComponent() {
    const { user, userProfile } = useAuth();
    const { equipos: inventory, loading: inventoryLoading, fetchAllData } = useInventory();
    const [actas, setActas] = useState<ActaData[]>([]);
    const [prestamos, setPrestamos] = useState<PrestamoEquipoData[]>([]);
    const [viaticos, setViaticos] = useState<ViaticosData[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchData = useCallback(async () => {
        if (user) {
            setLoading(true);
            await fetchAllData();
            const [actasData, prestamosData, viaticosData] = await Promise.all([
                getActas(),
                getPrestamosEquipos(),
                getViaticos()
            ]);
            setActas(actasData);
            setPrestamos(prestamosData);
            setViaticos(viaticosData);
            setLoading(false);
        }
    }, [user, fetchAllData]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const activityData = useMemo(() => {
        const activities: { [key: string]: { actas: number, prestamos: number } } = {};
        const today = new Date();
        for (let i = 29; i >= 0; i--) {
            const date = subDays(today, i);
            const formattedDate = format(date, 'dd MMM', { locale: es });
            activities[formattedDate] = { actas: 0, prestamos: 0 };
        }

        actas.forEach(acta => {
            if (acta.fechaCreacion) {
                const date = new Date(acta.fechaCreacion as string);
                if (differenceInDays(today, date) < 30) {
                    const formattedDate = format(date, 'dd MMM', { locale: es });
                    if (activities[formattedDate]) {
                        activities[formattedDate].actas++;
                    }
                }
            }
        });
        
        prestamos.forEach(prestamo => {
            if (prestamo.fechaSolicitud) {
                const date = new Date(prestamo.fechaSolicitud as string);
                 if (differenceInDays(today, date) < 30) {
                    const formattedDate = format(date, 'dd MMM', { locale: es });
                    if (activities[formattedDate]) {
                        activities[formattedDate].prestamos++;
                    }
                }
            }
        });

        return Object.keys(activities).map(date => ({
            date,
            Actas: activities[date].actas,
            Prestamos: activities[date].prestamos,
        }));
    }, [actas, prestamos]);

    if (loading || inventoryLoading) {
        return <DashboardLoading />;
    }

    return (
        <div className="space-y-6">
            <WelcomeCard />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <QuickAccessCard />
                <TeamMembersCard />
                 {(userProfile?.role?.includes('admin') || userProfile?.role?.includes('financiero')) && <FinancialCard />}
                {userProfile?.role?.includes('admin') && <AdminCard />}
            </div>
             <Card>
                <CardHeader>
                    <CardTitle>Actividad Reciente</CardTitle>
                    <CardDescription>Resumen de actividad en los últimos 30 días.</CardDescription>
                </CardHeader>
                <CardContent>
                    <AreaChartReport data={activityData} xDataKey="date" yDataKey1="Actas" yDataKey2="Prestamos" />
                </CardContent>
            </Card>
        </div>
    );
}
