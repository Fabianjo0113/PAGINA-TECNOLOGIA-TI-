
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { getPendingViaticos } from '@/lib/actions';
import type { ViaticosData } from '@/lib/schema';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Loader2, User, Calendar, Plane, MapPin, Check, X, ShieldCheck, Eye, List } from 'lucide-react';
import { ViaticoStatusActions } from '@/components/viatico-status-actions';
import Link from 'next/link';
import { PageHeader } from '@/components/page-header';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { ViaticosPreview } from '@/components/viaticos-preview';
import { ScrollArea } from '@/components/ui/scroll-area';


const statusColors: { [key in NonNullable<ViaticosData['status']>]: string } = {
  'Pendiente': 'bg-yellow-100 text-yellow-800 border-yellow-200',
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
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                            {viaticos.map((v) => {
                                const total = calculateTotal(v.items);
                                return (
                                     <Card key={v.id} className="flex flex-col overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                                        <CardHeader className="p-4">
                                            <div className="flex justify-between items-start">
                                                <CardTitle className="text-base">{v.consecutivo}</CardTitle>
                                                <Badge variant="outline" className={cn(statusColors[v.status!])}>{v.status}</Badge>
                                            </div>
                                            <CardDescription className="text-xs pt-1">{v.fecha ? format(new Date(v.fecha), "dd 'de' MMM, yyyy", { locale: es }) : 'N/A'}</CardDescription>
                                        </CardHeader>
                                        <CardContent className="p-4 pt-0 text-sm space-y-2 flex-grow">
                                            <div className="flex items-center gap-2 text-xs">
                                                <User className="h-4 w-4 shrink-0" />
                                                <span className="font-medium truncate">{v.nombreTrabajador}</span>
                                            </div>
                                             <div className="flex items-center gap-2 text-xs">
                                                <MapPin className="h-4 w-4 shrink-0" />
                                                <span className="truncate">{v.items?.map(i => i.destino).join(', ') || 'N/A'}</span>
                                            </div>
                                            <div className="pt-2">
                                                <p className="text-lg font-bold">{formatCurrency(total)}</p>
                                            </div>
                                        </CardContent>
                                        <CardFooter className="p-2 bg-muted/50 border-t flex flex-col items-stretch gap-2">
                                            <ViaticoStatusActions viaticoId={v.id} currentStatus={v.status!} onActionSuccess={fetchPendingViaticos} />
                                             <Button variant="ghost" size="sm" onClick={() => handleViewDetails(v)}>
                                                <Eye className="mr-2 h-4 w-4" /> Ver Detalles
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
