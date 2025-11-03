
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
  Pendiente: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  Recibido: 'bg-green-100 text-green-800 border-green-300',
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
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {remisiones.map(remision => (
                        <Card key={remision.id} className="flex flex-col overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                            <CardContent className="p-4 flex-grow space-y-3">
                                <div className="flex justify-between items-start">
                                    <p className="font-bold text-gray-800">{remision.consecutivo}</p>
                                    <Badge variant="outline" className={cn("text-xs", statusColors[remision.estado])}>
                                        {remision.estado}
                                    </Badge>
                                </div>
                                <div className="text-sm text-muted-foreground space-y-1">
                                    <div className="flex items-center gap-2">
                                        <Calendar className="h-4 w-4 shrink-0" />
                                        <span>{remision.fechaSolicitud ? format(new Date(remision.fechaSolicitud as string), 'dd MMM yyyy', { locale: es }) : 'N/A'}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <MapPin className="h-4 w-4 shrink-0" />
                                        <span className="truncate">{remision.origen} <ArrowRight className="h-3 w-3 inline"/> {remision.destino}</span>
                                    </div>
                                </div>
                                <p className="text-xs text-gray-500 italic line-clamp-2">
                                    {remision.observaciones || "Sin observaciones."}
                                </p>
                            </CardContent>
                            <div className="p-2 bg-primary">
                                <Button asChild size="sm" className="w-full bg-transparent hover:bg-primary/80 text-white shadow-none">
                                    <Link href={`/remisiones/${remision.id}`}>
                                        <Truck className="mr-2 h-4 w-4" />
                                        Gestionar
                                    </Link>
                                </Button>
                            </div>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
