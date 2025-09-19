
"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { getPendingViaticos } from '@/lib/actions';
import type { ViaticosData } from '@/lib/schema';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plane, Calendar, User, Wrench, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ViaticoStatusActions } from '@/components/viatico-status-actions';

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
            (Number(item.viaticosSinPernoctar) || 0) +
            (Number(item.alimentacion) || 0);
    }, 0);
};

export default function GestionViaticosPage() {
    const [pendingViaticos, setPendingViaticos] = useState<(ViaticosData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedViatico, setSelectedViatico] = useState<(ViaticosData & { id: string }) | null>(null);
    const [isManagementDialogOpen, setIsManagementDialogOpen] = useState(false);
    
    const fetchPendingViaticos = async () => {
        setLoading(true);
        const data = await getPendingViaticos();
        setPendingViaticos(data);
        setLoading(false);
    };

    useEffect(() => {
        fetchPendingViaticos();
    }, []);

    const handleOpenManagementDialog = (viatico: ViaticosData & { id: string }) => {
        setSelectedViatico(viatico);
        setIsManagementDialogOpen(true);
    };

    const handleActionSuccess = () => {
        setIsManagementDialogOpen(false);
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
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {pendingViaticos.map(viatico => (
                        <Card key={viatico.id} className="flex flex-col">
                            <CardHeader>
                                <div className="flex justify-between items-start">
                                    <CardTitle className="text-lg">#{viatico.consecutivo}</CardTitle>
                                    <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-200">Pendiente</Badge>
                                </div>
                                <CardDescription>
                                    {viatico.items.map(i => i.destino).join(', ')}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="flex-grow space-y-3 text-sm">
                                <div className="flex items-center gap-2">
                                    <User className="h-4 w-4 text-muted-foreground" />
                                    <span>{viatico.nombreTrabajador}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4 text-muted-foreground" />
                                    <span>{viatico.fecha ? format(new Date(viatico.fecha), "dd MMM, yyyy", { locale: es }) : 'N/A'}</span>
                                </div>
                            </CardContent>
                            <CardFooter className="flex-col items-stretch space-y-3">
                                <div className="text-right">
                                    <p className="text-xs text-muted-foreground">Valor Total</p>
                                    <p className="text-xl font-bold">{formatCurrency(calculateTotal(viatico.items))}</p>
                                </div>
                                <Button className="w-full" onClick={() => handleOpenManagementDialog(viatico)}>
                                    <Wrench className="mr-2 h-4 w-4"/>
                                    Gestionar Solicitud
                                </Button>
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            )}

            <Dialog open={isManagementDialogOpen} onOpenChange={setIsManagementDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Gestionar Viático #{selectedViatico?.consecutivo}</DialogTitle>
                        <DialogDescription>
                            Revisa la información y aprueba o rechaza la solicitud.
                        </DialogDescription>
                    </DialogHeader>
                    {selectedViatico && (
                        <div className="py-4">
                            <ViaticoStatusActions
                                viaticoId={selectedViatico.id}
                                currentStatus={selectedViatico.status || 'Pendiente'}
                                onActionSuccess={handleActionSuccess}
                            />
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
