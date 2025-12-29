
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { getPendingViaticos } from '@/lib/actions/viaticos';
import type { ViaticosData } from '@/lib/schema';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Loader2, User, Calendar, Plane, MapPin, Check, X, ShieldCheck, Eye, List, Undo, Clock } from 'lucide-react';
import { ViaticoStatusActions } from '@/components/viatico-status-actions';
import Link from 'next/link';
import { PageHeader } from '@/components/page-header';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { ViaticosPreview } from '@/components/viaticos-preview';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import DynamicViaticosPDFDownloader from '@/components/dynamic-viaticos-pdf-downloader';

const statusClasses: { [key: string]: string } = {
  'Pendiente': 'pending',
  'Aprobado por Lider': 'approved',
  'Aprobado (Pendiente)': 'pending',
  'Aprobado por Gerencia': 'approved',
  'Rechazado': 'rejected',
  'Pagado': 'approved',
  'Programado': 'pending',
  'Anulado': 'rejected',
};

const calculateTotal = (items: ViaticosData['items']) => {
    if (!items) return 0;
    return items.reduce((total, item) => total + (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0), 0);
};

export default function GestionViaticosPage() {
    const [viaticos, setViaticos] = useState<(ViaticosData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedViatico, setSelectedViatico] = useState<(ViaticosData & { id: string }) | null>(null);
    const [isDetailViewOpen, setIsDetailViewOpen] = useState(false);

    const fetchPendingViaticos = useCallback(async () => {
        setLoading(true);
        const data = await getPendingViaticos();
        setViaticos(data);
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchPendingViaticos();
    }, [fetchPendingViaticos]);

    const handleViewDetails = (viatico: ViaticosData & { id: string }) => {
        setSelectedViatico(viatico);
        setIsDetailViewOpen(true);
    }
    
    const handleActionSuccess = () => {
        fetchPendingViaticos();
        setIsDetailViewOpen(false); // Close modal on success
    };


    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="w-full space-y-6">
            <PageHeader
              title="Gestión de Solicitudes de Viáticos"
              description="Aprueba o rechaza las solicitudes de viáticos pendientes."
            >
                <Button variant="outline" asChild>
                    <Link href="/financiera/viaticos/historial">
                        <List className="mr-2 h-4 w-4" /> Ver Historial Completo
                    </Link>
                </Button>
            </PageHeader>
            <div className="grid grid-cols-1 gap-6">
                <div className="space-y-4">
                    {viaticos.length > 0 ? (
                        <div className="grid-solicitudes">
                            {viaticos.map((v) => {
                                const total = calculateTotal(v.items);
                                const statusClass = statusClasses[v.status!] || 'pending';
                                
                                return (
                                     <div key={v.id} className="card-solicitud" onClick={() => handleViewDetails(v)}>
                                        <div className={cn("card-status-bar", statusClass)}></div>
                                        <div className="card-body-solicitud">
                                            <div className="info-colaborador">
                                                <div className="avatar-circle">{v.nombreTrabajador?.substring(0, 2).toUpperCase()}</div>
                                                <div>
                                                    <h4 className="nombre-colab">{v.nombreTrabajador}</h4>
                                                    <span className="cargo-colab">{v.cargo}</span>
                                                </div>
                                            </div>
                                            <div className="info-viaje">
                                                <div className="ruta-viaje">
                                                    {v.items?.[0]?.origen || 'Origen'} ➝ {v.items?.[v.items.length - 1]?.destino || 'Destino'}
                                                </div>
                                                <div className="fechas-viaje">
                                                    📅 {v.fecha ? format(new Date(v.fecha as string), 'dd MMM', { locale: es }) : ''}
                                                </div>
                                            </div>
                                            <div className="info-total">
                                                <span className="label-total">Total a Aprobar</span>
                                                <span className="monto-total">{formatCurrency(total)}</span>
                                            </div>
                                            <div className="badge-estado">⏳ Por Aprobar</div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <Card>
                             <CardContent className="pt-10 text-center text-muted-foreground">
                                <Check className="mx-auto h-12 w-12 text-green-500" />
                                <h3 className="mt-4 text-lg font-semibold">Todo al día</h3>
                                <p className="mt-2 text-sm">No hay solicitudes de viáticos pendientes por gestionar.</p>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </div>
             <Dialog open={isDetailViewOpen} onOpenChange={setIsDetailViewOpen}>
                <DialogContent className="max-w-7xl h-[90vh] flex flex-col p-0 sm:rounded-2xl">
                    <DialogHeader className="bg-primary text-primary-foreground p-4 rounded-t-2xl flex flex-row items-center justify-between">
                        <div className="space-y-1">
                            <DialogTitle>Revisión de Solicitud: {selectedViatico?.consecutivo}</DialogTitle>
                        </div>
                    </DialogHeader>
                    <ScrollArea className="flex-grow p-6">
                        {selectedViatico && <ViaticosPreview data={selectedViatico} />}
                    </ScrollArea>
                    <DialogFooter className="p-4 border-t flex flex-row justify-between items-center">
                         {selectedViatico && (
                           <div className="flex items-center gap-2">
                            <DialogClose asChild>
                                <Button type="button" variant="secondary">Cerrar</Button>
                            </DialogClose>
                            <DynamicViaticosPDFDownloader viatico={selectedViatico} />
                            <ViaticoStatusActions viaticoId={selectedViatico.id} currentStatus={selectedViatico.status!} onActionSuccess={handleActionSuccess} />
                           </div>
                         )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
