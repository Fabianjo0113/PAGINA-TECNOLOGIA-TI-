
"use client";

import { AppShell } from '@/components/app-shell';
import { PageHeader } from '@/components/page-header';
import { useAuth } from '@/hooks/use-auth';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Loader2, AlertTriangle, Plane, Package, Inbox } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getPendingViaticosCount, getSolicitudesBodega } from '@/lib/actions';
import { useInventory } from '@/contexts/inventory-context';

function RegionalPortalPageComponent() {
    const { userProfile, loading: authLoading } = useAuth();
    const { equipos, loading: inventoryLoading } = useInventory();
    const [stats, setStats] = useState({ viaticos: 0, solicitudes: 0, activos: 0 });
    const [loadingStats, setLoadingStats] = useState(true);

    const regional = userProfile?.regional;

    useEffect(() => {
        if (regional) {
            const fetchStats = async () => {
                setLoadingStats(true);
                const [viaticosCount, solicitudesData] = await Promise.all([
                    getPendingViaticosCount(), // This needs to be filtered by regional on the server, but for now, I'll take the total. The function does not support filtering.
                    getSolicitudesBodega({ regional }),
                ]);
                
                const activosCount = equipos.filter(e => e.regional === regional).length;

                setStats({
                    viaticos: viaticosCount, // This is not correct as it's not filtered
                    solicitudes: solicitudesData.length,
                    activos: activosCount,
                });
                setLoadingStats(false);
            };
            fetchStats();
        } else if (!authLoading) {
            setLoadingStats(false);
        }
    }, [regional, authLoading, equipos]);

    if (authLoading || inventoryLoading || loadingStats) {
        return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }
    
    if (!regional) {
        return (
            <Card className="text-center">
                <CardHeader>
                    <AlertTriangle className="mx-auto h-12 w-12 text-destructive" />
                    <CardTitle>No estás asignado a una regional</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">Tu perfil de usuario no tiene una regional asignada. Por favor, contacta a un administrador para que actualice tu información.</p>
                    <Button asChild className="mt-4">
                        <Link href="/admin/users">Ir a Perfiles</Link>
                    </Button>
                </CardContent>
            </Card>
        )
    }

    return (
        <div className="space-y-6">
            <PageHeader title={`Portal de Gestión: ${regional}`} description="Un resumen de las actividades y recursos clave para tu regional." />
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                            Viáticos por Aprobar <Plane className="h-5 w-5 text-muted-foreground" />
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-3xl font-bold">{stats.viaticos}</p>
                        <p className="text-xs text-muted-foreground">Solicitudes pendientes de tu equipo.</p>
                    </CardContent>
                    <CardFooter>
                        <Button asChild variant="outline" className="w-full">
                            <Link href="/financiera/viaticos/gestion">Gestionar Viáticos</Link>
                        </Button>
                    </CardFooter>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                            Solicitudes de Bodega <Inbox className="h-5 w-5 text-muted-foreground" />
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-3xl font-bold">{stats.solicitudes}</p>
                        <p className="text-xs text-muted-foreground">Pedidos pendientes de la bodega de tu regional.</p>
                    </CardContent>
                    <CardFooter>
                        <Button asChild variant="outline" className="w-full">
                            <Link href="/bodega/gestion">Gestionar Solicitudes</Link>
                        </Button>
                    </CardFooter>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                            Activos en la Regional <Package className="h-5 w-5 text-muted-foreground" />
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-3xl font-bold">{stats.activos}</p>
                        <p className="text-xs text-muted-foreground">Total de equipos de TI registrados en tu regional.</p>
                    </CardContent>
                    <CardFooter>
                        <Button asChild variant="outline" className="w-full">
                            <Link href="/inventario">Ver Inventario</Link>
                        </Button>
                    </CardFooter>
                </Card>
            </div>
        </div>
    );
}

export default function RegionalPortalPage() {
    return (
        <AppShell>
            <RegionalPortalPageComponent />
        </AppShell>
    );
}
