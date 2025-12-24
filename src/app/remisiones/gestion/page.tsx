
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

const statusColors: { [key in RemisionData['estado']]: string } = {
  Pendiente: 'pending',
  Recibido: 'approved',
};

export default function GestionRemisionesPage() {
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
                        const statusClass = statusColors[remision.estado] || 'pending';
                        return (
                            <div key={remision.id} className="card-viatico">
                                <div className={`badge ${statusClass}`}>{remision.estado}</div>
                                <div className="id-viatico">#{remision.consecutivo} • {remision.fechaSolicitud ? format(new Date(remision.fechaSolicitud as string), 'dd MMM yyyy', { locale: es }) : 'N/A'}</div>
                                <div className="nombre">{remision.entregaNombre}</div>
                                
                                <div className="ruta-visual">
                                    <div className="dot"></div>
                                    <span>{remision.origen}</span>
                                    <div className="line"></div>
                                    <span>{remision.destino}</span>
                                    <div className="dot"></div>
                                </div>

                                <p className="text-xs text-muted-foreground line-clamp-2 mt-2 flex-grow">
                                    {remision.observaciones || "Sin observaciones."}
                                </p>

                                <div className="actions">
                                    <Button asChild className="w-full btn-approve">
                                        <Link href={`/remisiones/${remision.id}`}>
                                            <Truck className="mr-2 h-4 w-4" />
                                            Gestionar
                                        </Link>
                                    </Button>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    );
}
