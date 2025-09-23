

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
import { ViaticoStatusActions } from '@/components/viatico-status-actions';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ViaticosPreview } from '@/components/viaticos-preview';
import { cn } from '@/lib/utils';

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
    if (!items) return 0;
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
    const [selectedViatico, setSelectedViatico] = useState<(ViaticosData & { id: string }) | null>(null);
    
    const fetchPendingViaticos = async () => {
        setLoading(true);
        const pending = await getPendingViaticos();
        setPendingViaticos(pending);
        setLoading(false);
    };

    useEffect(() => {
        fetchPendingViaticos();
    }, []);
    
    const handleActionSuccess = () => {
        fetchPendingViaticos(); // Refresh the list after an action
        setSelectedViatico(null); // Close the dialog
    };
    
    const handleOpenDialog = (viatico: ViaticosData & { id: string }) => {
        setSelectedViatico(viatico);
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
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {pendingViaticos.map(viatico => {
                       const firstItem = viatico.items?.[0];
                       const lastItem = viatico.items?.[viatico.items.length - 1];

                        return (
                           <Card key={viatico.id} className="flex flex-col overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                               <CardContent className="p-4 flex-grow space-y-3">
                                    <div className="flex justify-between items-start">
                                        <p className="font-bold text-gray-800">{viatico.consecutivo}</p>
                                        <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-300">
                                            {viatico.status}
                                        </Badge>
                                   </div>
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                        <User className="h-4 w-4 shrink-0" />
                                        <span className="font-medium truncate">{viatico.nombreTrabajador || 'N/A'}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                       <Calendar className="h-4 w-4 shrink-0" />
                                       <span>
                                            {firstItem?.fechaSalida ? format(new Date(firstItem.fechaSalida), 'dd MMM', { locale: es }) : 'N/A'} - {lastItem?.fechaRetorno ? format(new Date(lastItem.fechaRetorno), 'dd MMM', { locale: es }) : 'N/A'}
                                       </span>
                                    </div>
                                    <div className="pt-2">
                                        <p className="text-xs text-muted-foreground">Valor Total</p>
                                        <p className="text-lg font-bold">{formatCurrency(calculateTotal(viatico.items))}</p>
                                    </div>
                               </CardContent>
                               <div className="p-2 bg-green-500">
                                    <Button size="sm" className="w-full bg-transparent hover:bg-green-600 text-white shadow-none" onClick={() => handleOpenDialog(viatico)}>
                                           <Wrench className="mr-2 h-4 w-4" />
                                           Gestionar
                                    </Button>
                               </div>
                           </Card>
                       )
                    })}
                </div>
            )}

            <Dialog open={!!selectedViatico} onOpenChange={(open) => !open && setSelectedViatico(null)}>
                <DialogContent className="max-w-5xl h-[95vh] flex flex-col">
                    <DialogHeader>
                        <DialogTitle>Revisión de Viático #{selectedViatico?.consecutivo}</DialogTitle>
                        <DialogDescription>
                            Revisa los detalles y luego aprueba o rechaza la solicitud.
                        </DialogDescription>
                    </DialogHeader>
                    {selectedViatico && (
                        <div className="flex-grow overflow-y-auto space-y-6 pr-4">
                            <div>
                                <h3 className="font-semibold mb-2 text-lg">Acciones</h3>
                                <ViaticoStatusActions
                                    viaticoId={selectedViatico.id}
                                    currentStatus={selectedViatico.status || 'Pendiente'}
                                    onActionSuccess={handleActionSuccess}
                                />
                            </div>
                            <div>
                                <h3 className="font-semibold mb-2 text-lg">Vista Previa</h3>
                                <div className="border rounded-lg">
                                    <ViaticosPreview data={selectedViatico} />
                                </div>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}



