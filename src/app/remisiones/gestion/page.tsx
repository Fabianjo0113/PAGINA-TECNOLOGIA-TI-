
"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { getRemisiones } from '@/lib/actions/remisiones';
import type { RemisionData } from '@/lib/schema';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Truck, Loader2, Package, Calendar, ArrowRight, MapPin } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import Link from 'next/link';
import { PageHeader } from '@/components/page-header';
import { AppShell } from '@/components/app-shell';

const statusColors: { [key in RemisionData['estado']]: string } = {
  Pendiente: 'status-pending',
  Recibido: 'status-approved',
};

function GestionRemisionesPageComponent() {
    const [remisiones, setRemisiones] = useState<(RemisionData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchRemisiones = async () => {
        setLoading(true);
        const allRemisiones = await getRemisiones();
        setRemisiones(allRemisiones.filter(r => r.estado === 'Pendiente'));
        setLoading(false);
    };

    useEffect(() => {
        fetchRemisiones();
    }, []);

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Gestión de Remisiones Pendientes"
                description="Revisa y gestiona las guías de remisión que están esperando ser recibidas en su destino."
            />
            
            {remisiones.length === 0 ? (
                <Card>
                    <CardContent className="pt-10 text-center text-muted-foreground">
                        <Package className="mx-auto h-12 w-12" />
                        <h3 className="mt-4 text-lg font-semibold">Todo al día</h3>
                        <p className="mt-2 text-sm">No hay remisiones pendientes por gestionar.</p>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {remisiones.map(remision => {
                        const statusClass = statusColors[remision.estado] || 'status-pending';
                        return (
                            <Link href={`/remisiones/${remision.id}`} key={remision.id} className="card-standard">
                                <div className={cn("card-status-bar", statusClass)}></div>
                                <div className="card-body-standard">
                                    <div className="card-info-user">
                                        <div className="avatar-circle"><Truck/></div>
                                        <div>
                                            <h4 className="card-user-name">Remisión #{remision.consecutivo}</h4>
                                            <span className="card-user-role">Enviado por: {remision.entregaNombre}</span>
                                        </div>
                                    </div>
                                    <div className="card-info-route">
                                        <div className="card-route-path">
                                            {remision.origen} ➝ {remision.destino}
                                        </div>
                                        <div className="card-route-date">
                                            📅 {remision.fechaSolicitud ? format(new Date(remision.fechaSolicitud as string), 'dd MMM', { locale: es }) : 'N/A'}
                                        </div>
                                    </div>
                                    <div className="card-info-total">
                                        <span className="card-total-label">Items</span>
                                        <span className="card-total-amount">{remision.elementos?.length || 0}</span>
                                    </div>
                                    <div className="card-status-badge status-pending">
                                        Pendiente de Recepción
                                    </div>
                                </div>
                            </Link>
                        )
                    })}
                </div>
            )}
        </div>
    );
}

export default function GestionRemisionesPage() {
    return (
        <AppShell>
            <GestionRemisionesPageComponent />
        </AppShell>
    );
}
