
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

const APPROVAL_TIMEOUT_MS = 2 * 60 * 1000; // 2 minutes

const statusColors: { [key in NonNullable<ViaticosData['status']>]: string } = {
  'Pendiente': 'bg-yellow-100 text-yellow-800 border-yellow-200',
  'Aprobado (Pendiente)': 'bg-orange-100 text-orange-800 border-orange-200',
  'Aprobado por Lider': 'bg-blue-100 text-blue-800 border-blue-200',
  'Aprobado por Gerencia': 'bg-sky-100 text-sky-800 border-sky-200',
  'Rechazado': 'bg-red-100 text-red-800 border-red-200',
  'Programado': 'bg-purple-100 text-purple-800 border-purple-200',
  'Pagado': 'bg-green-100 text-green-800 border-green-200',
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

const ApprovalCountdown = ({ approvedAt, onFinalize }: { approvedAt: string | Date, onFinalize: () => void }) => {
    const [timeLeft, setTimeLeft] = useState(APPROVAL_TIMEOUT_MS);

    useEffect(() => {
        const approvalTime = new Date(approvedAt).getTime();
        const endTime = approvalTime + APPROVAL_TIMEOUT_MS;

        const interval = setInterval(() => {
            const now = new Date().getTime();
            const remaining = endTime - now;
            if (remaining <= 0) {
                clearInterval(interval);
                setTimeLeft(0);
                onFinalize();
            } else {
                setTimeLeft(remaining);
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [approvedAt, onFinalize]);

    const progress = (timeLeft / APPROVAL_TIMEOUT_MS) * 100;
    const minutes = Math.floor(timeLeft / 60000);
    const seconds = Math.floor((timeLeft % 60000) / 1000);

    return (
        <div className="text-center p-4 space-y-2 flex flex-col items-center justify-center">
             <p className="text-2xl font-bold font-mono text-orange-600">
                {minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')}
            </p>
            <Progress value={progress} className="h-2 w-full max-w-xs" />
            <p className="text-xs text-muted-foreground">
                Tiempo restante para finalizar aprobación
            </p>
        </div>
    );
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
    
    const handleUndoApproval = async (viaticoId: string) => {
        await updateViaticoStatus(viaticoId, 'Pendiente', '', '');
        fetchPendingViaticos();
    };

    const handleFinalize = useCallback(async (viaticoId: string) => {
        await finalizeViaticoApproval(viaticoId);
        fetchPendingViaticos();
    }, [fetchPendingViaticos]);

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
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                            {viaticos.map((v) => {
                                const total = calculateTotal(v.items);
                                const isPendingApproval = v.status === 'Aprobado (Pendiente)';

                                return (
                                     <Card key={v.id} className="flex flex-col overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                                        <CardHeader className="p-3">
                                            <div className="flex justify-between items-start">
                                                <CardTitle className="text-sm">{v.consecutivo}</CardTitle>
                                                <Badge variant="outline" className={cn("text-xs", statusColors[v.status!])}>{v.status}</Badge>
                                            </div>
                                            <CardDescription className="text-xxs pt-1">{v.fecha ? format(new Date(v.fecha), "dd 'de' MMM, yyyy", { locale: es }) : 'N/A'}</CardDescription>
                                        </CardHeader>
                                        <CardContent className="p-3 pt-0 text-sm space-y-1 flex-grow">
                                            {isPendingApproval && v.approvedAt ? (
                                                <ApprovalCountdown approvedAt={v.approvedAt!} onFinalize={() => handleFinalize(v.id)} />
                                            ) : (
                                                <>
                                                    <div className="flex items-center gap-2 text-xs">
                                                        <User className="h-3.5 w-3.5 shrink-0" />
                                                        <span className="font-medium truncate">{v.nombreTrabajador}</span>
                                                    </div>
                                                     <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                                                        <span className="truncate">{v.items?.map(i => i.destino).join(', ') || 'N/A'}</span>
                                                    </div>
                                                    <div className="pt-1">
                                                        <p className="text-base font-bold">{formatCurrency(total)}</p>
                                                    </div>
                                                </>
                                            )}
                                        </CardContent>
                                        <CardFooter className="p-2 bg-muted/50 border-t flex flex-col items-stretch gap-1">
                                            {isPendingApproval ? (
                                                 <Button variant="secondary" size="sm" className="w-full h-8 text-xs" onClick={() => handleUndoApproval(v.id)}>
                                                    <Undo className="mr-2 h-3.5 w-3.5" /> Deshacer Aprobación
                                                </Button>
                                            ) : (
                                                <ViaticoStatusActions viaticoId={v.id} currentStatus={v.status!} onActionSuccess={fetchPendingViaticos} />
                                            )}
                                             <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => handleViewDetails(v)}>
                                                <Eye className="mr-2 h-3.5 w-3.5" /> Ver Detalles
                                            </Button>
                                        </CardFooter>
                                    </Card>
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
                <DialogContent className="max-w-7xl h-[90vh] flex flex-col p-0">
                    <DialogHeader className="bg-primary text-primary-foreground p-4 rounded-t-lg">
                        <DialogTitle>Detalle del Viático: {selectedViatico?.consecutivo}</DialogTitle>
                    </DialogHeader>
                    <ScrollArea className="flex-grow p-6">
                        {selectedViatico && <ViaticosPreview data={selectedViatico} />}
                    </ScrollArea>
                    <DialogFooter className="p-4 border-t">
                        <DialogClose asChild>
                            <Button type="button" variant="secondary">
                                Cerrar
                            </Button>
                        </DialogClose>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
