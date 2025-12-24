

"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { getPendingViaticos, updateViaticoStatus, finalizeViaticoApproval } from '@/lib/actions/viaticos';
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

const APPROVAL_TIMEOUT_MS = 2 * 60 * 1000; // 2 minutes

const statusClasses: { [key: string]: string } = {
  'Pendiente': 'pending',
  'Aprobado por Lider': 'approved',
  'Aprobado (Pendiente)': 'pending',
  'Aprobado por Gerencia': 'approved',
  'Rechazado': 'rejected', // You might want to add a style for this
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
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                            {viaticos.map((v) => {
                                const total = calculateTotal(v.items);
                                const statusClass = statusClasses[v.status!] || 'pending';
                                
                                return (
                                     <div key={v.id} className="card-viatico">
                                        <div className={`badge ${statusClass}`}>{v.status}</div>
                                        <div className="id-viatico">#{v.consecutivo} • {v.fechaCreacion ? format(new Date(v.fechaCreacion), 'dd MMM yyyy', { locale: es }) : 'N/A'}</div>
                                        <div className="nombre">{v.nombreTrabajador}</div>
                                        
                                        <div className="ruta-visual">
                                            <div className="dot"></div>
                                            <span>{v.items?.[0]?.origen || 'Origen'}</span>
                                            <div className="line"></div>
                                            <span>{v.items?.[v.items.length - 1]?.destino || 'Destino'}</span>
                                            <div className="dot"></div>
                                        </div>

                                        <div className="monto">{formatCurrency(total)}</div>

                                        <div className="actions">
                                            <button className="btn-view" onClick={() => handleViewDetails(v)}>Detalles</button>
                                            <button className="btn-approve" onClick={() => handleViewDetails(v)}>Aprobar</button>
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
                    <DialogHeader className="bg-primary text-primary-foreground p-4 rounded-t-lg flex flex-row items-center justify-between">
                        <div className="space-y-1">
                            <DialogTitle>Detalle del Viático: {selectedViatico?.consecutivo}</DialogTitle>
                        </div>
                    </DialogHeader>
                    <ScrollArea className="flex-grow p-6">
                        {selectedViatico && <ViaticosPreview data={selectedViatico} />}
                    </ScrollArea>
                    <DialogFooter className="p-4 border-t flex-row justify-between items-center">
                        <div className="flex gap-2">
                           <DialogClose asChild>
                              <Button type="button" variant="secondary">Cerrar</Button>
                           </DialogClose>
                           {selectedViatico && <DynamicViaticosPDFDownloader viatico={selectedViatico} />}
                        </div>
                        <div className="flex-grow" />
                        <div className="flex items-center gap-2">
                           {selectedViatico && <ViaticoStatusActions viaticoId={selectedViatico.id} currentStatus={selectedViatico.status!} onActionSuccess={fetchPendingViaticos} />}
                        </div>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

    
