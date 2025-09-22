
"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { getViaticos } from '@/lib/actions';
import type { ViaticosData } from '@/lib/schema';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plane, Calendar, User, Wrench, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ViaticoStatusActions } from '@/components/viatico-status-actions';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { ViaticosPreview } from '@/components/viaticos-preview';

const formatCurrency = (value: number | undefined | null) => {
    if (value === undefined || value === null) return '$ 0';
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(value);
};

const calculateTotal = (items: ViaticosData['items']) => {
    return items.reduce((total, item) => {
        return total + 
            (Number(item.transporteIntermunicipal) || 0) +
            (Number(item.transporteUrbano) || 0) +
            (Number(item.viaticoPernoctado) || 0) +
            (Number(item.viaticosSinPernotar) || 0) +
            (Number(item.alimentacion) || 0);
    }, 0);
};

export default function GestionViaticosPage() {
    const [pendingViaticos, setPendingViaticos] = useState<(ViaticosData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    
    const fetchPendingViaticos = async () => {
        setLoading(true);
        const allViaticos = await getViaticos();
        const pending = allViaticos.filter(v => v.status === 'Pendiente');
        setPendingViaticos(pending);
        setLoading(false);
    };

    useEffect(() => {
        fetchPendingViaticos();
    }, []);
    
    const handleActionSuccess = () => {
        fetchPendingViaticos(); // Refresh the list after an action
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="w-full space-y-6">
            <header>
                <h1 className="text-3xl font-bold">Centro de Gestión de Viáticos</h1>
                <p className="text-muted-foreground">Aprueba o rechaza las solicitudes de viáticos pendientes.</p>
            </header>

            {pendingViaticos.length === 0 ? (
                <Card className="text-center py-12">
                    <CardContent className="flex flex-col items-center gap-4">
                        <Plane className="h-16 w-16 text-muted-foreground" />
                        <h2 className="text-2xl font-semibold">¡Todo al día!</h2>
                        <p className="text-muted-foreground">No hay solicitudes de viáticos pendientes de aprobación.</p>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {pendingViaticos.map(viatico => (
                        <Card key={viatico.id} className="flex flex-col">
                           <CardHeader>
                                <div className="flex justify-between items-start">
                                    <CardTitle>Solicitud de Viático #{viatico.consecutivo}</CardTitle>
                                </div>
                                <CardDescription>
                                    Solicitado por: {viatico.nombreTrabajador}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="flex-grow space-y-4">
                                <Dialog>
                                    <DialogTrigger asChild>
                                        <Button className="w-full">
                                            <Wrench className="mr-2 h-4 w-4" />
                                            Gestionar Solicitud
                                        </Button>
                                    </DialogTrigger>
                                    <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                                        <DialogHeader>
                                            <DialogTitle>Revisión de Viático #{viatico.consecutivo}</DialogTitle>
                                            <DialogDescription>
                                                Revisa los detalles y luego aprueba o rechaza la solicitud.
                                            </DialogDescription>
                                        </DialogHeader>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4">
                                            <div className="md:col-span-2 lg:col-span-1">
                                                <h3 className="font-semibold mb-2">Acciones</h3>
                                                <ViaticoStatusActions
                                                    viaticoId={viatico.id}
                                                    currentStatus={viatico.status || 'Pendiente'}
                                                    onActionSuccess={handleActionSuccess}
                                                />
                                            </div>
                                            <div className="md:col-span-2 lg:col-span-1">
                                                <h3 className="font-semibold mb-2">Vista Previa</h3>
                                                <div className="border rounded-lg p-4 max-h-[50vh] overflow-y-auto">
                                                    <ViaticosPreview data={viatico} />
                                                </div>
                                            </div>
                                        </div>
                                    </DialogContent>
                                </Dialog>
                            </CardContent>
                            <CardFooter className="flex-col items-start space-y-3 bg-muted/50 p-4 rounded-b-lg">
                                <h3 className="font-semibold text-lg">Resumen Financiero</h3>
                                <p className="text-2xl font-bold">{formatCurrency(calculateTotal(viatico.items))}</p>
                                <p className="text-sm text-muted-foreground">{viatico.valorEnLetras}</p>
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
