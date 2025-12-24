
"use client";

import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { getPrestamosEquipos } from '@/lib/actions';
import type { PrestamoEquipoData } from '@/lib/schema';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format, differenceInCalendarDays, startOfDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { Wrench, Package, Loader2, User, Clock, AlertTriangle, PackageCheck } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import PrestamosEntregasLoading from './loading';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { PrestamoStatusActions } from '@/components/prestamo-status-actions';
import { PageHeader } from '@/components/page-header';

const statusColors: { [key in NonNullable<PrestamoEquipoData['status']>]: string } = {
  'Pendiente': 'pending',
  'Aprobado': 'approved',
  'Rechazado': 'rejected',
  'Entregado': 'processing',
  'Devuelto': 'approved',
};

const getReturnStatus = (returnDate: Date | null): { text: string; color: string; daysLeft: number; icon: React.ElementType } => {
    if (!returnDate) {
        return { text: "Sin Fecha", color: 'bg-gray-400 text-white', daysLeft: Infinity, icon: Clock };
    }
    const today = startOfDay(new Date());
    const endDate = startOfDay(returnDate);
    const daysLeft = differenceInCalendarDays(endDate, today);

    if (daysLeft < 0) {
        return { text: "Vencido", color: 'bg-red-500 text-white', daysLeft, icon: AlertTriangle };
    }
    if (daysLeft === 0) {
        return { text: "Vence Hoy", color: 'bg-red-500 text-white', daysLeft };
    }
    if (daysLeft < 3) {
        return { text: "Próximo", color: 'bg-yellow-400 text-yellow-900', daysLeft, icon: Clock };
    }
    return { text: "En Tiempo", color: 'bg-green-500 text-white', daysLeft, icon: PackageCheck };
};

export default function GestionEntregasPage() {
    const [prestamos, setPrestamos] = useState<(PrestamoEquipoData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedPrestamo, setSelectedPrestamo] = useState<(PrestamoEquipoData & { id: string }) | null>(null);
    const { toast } = useToast();
    const router = useRouter();

    const fetchPrestamos = async () => {
        setLoading(true);
        const data = await getPrestamosEquipos();
        setPrestamos(data.filter(p => ['Pendiente', 'Aprobado', 'Entregado'].includes(p.status)));
        setLoading(false);
    }

    useEffect(() => {
        fetchPrestamos();
    }, []);

    const handleActionSuccess = () => {
        fetchPrestamos();
        setSelectedPrestamo(null); // Close dialog on success
    };

    if (loading) {
        return <PrestamosEntregasLoading />;
    }

    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Gestión de Préstamos Activos"
                description="Administra y actualiza el estado de las solicitudes de préstamo que requieren acción."
            />
            {prestamos.length === 0 ? (
                <Card>
                    <CardContent className="pt-10 text-center text-muted-foreground">
                        <Package className="mx-auto h-12 w-12" />
                        <p className="mt-4 text-muted-foreground">No hay préstamos activos para gestionar en este momento.</p>
                    </CardContent>
                </Card>
            ) : (
               <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                   {prestamos.map((prestamo, index) => {
                        const statusClass = statusColors[prestamo.status] || 'pending';
                        const returnStatus = getReturnStatus(prestamo.fechaFin ? new Date(prestamo.fechaFin) : null);
                        const totalEquipos = Array.isArray(prestamo.equipos) ? prestamo.equipos.filter(e => e.selected).reduce((acc, eq) => acc + (eq.cantidad || 0), 0) : 0;

                        return (
                           <div key={`${prestamo.id}-${index}`} className="card-viatico">
                                <div className={`badge ${statusClass}`}>{prestamo.status}</div>
                                <div className="id-viatico">#{prestamo.consecutivo}</div>
                                <div className="nombre">{prestamo.solicitanteNombre || 'N/A'}</div>
                                
                                <div className="text-xs text-muted-foreground space-y-1 mb-2">
                                     <div className="flex items-center gap-2">
                                        <Package className="h-4 w-4 shrink-0" />
                                        <span>{totalEquipos || 0}x {(prestamo.equipos && prestamo.equipos.length > 0) ? prestamo.equipos.find(e=>e.selected)?.tipo.replace('_', ' ') : 'Equipo'}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                       <Clock className="h-4 w-4 shrink-0" />
                                       <span>
                                            {prestamo.fechaInicio ? format(new Date(prestamo.fechaInicio), 'dd MMM', { locale: es }) : 'N/A'} - {prestamo.fechaFin ? format(new Date(prestamo.fechaFin), 'dd MMM', { locale: es }) : 'N/A'}
                                       </span>
                                    </div>
                                </div>
                               
                                {prestamo.status === 'Entregado' && (
                                    <Badge className={cn("w-full justify-center text-xs mb-2", returnStatus.color)}>
                                        <returnStatus.icon className="mr-1.5 h-3 w-3" />
                                        {returnStatus.text}
                                    </Badge>
                                )}

                                <div className="actions">
                                    <button className="w-full btn-approve" onClick={() => setSelectedPrestamo(prestamo)}>
                                           <Wrench className="mr-2 h-4 w-4" />
                                           Gestionar
                                    </button>
                               </div>
                           </div>
                       )
                   })}
               </div>
            )}

            <Dialog open={!!selectedPrestamo} onOpenChange={(isOpen) => !isOpen && setSelectedPrestamo(null)}>
                <DialogContent className="sm:max-w-xl">
                     {selectedPrestamo && (
                         <PrestamoStatusActions 
                            prestamoId={selectedPrestamo.id} 
                            currentStatus={selectedPrestamo.status}
                            onActionSuccess={handleActionSuccess}
                        />
                    )}
                </DialogContent>
            </Dialog>

        </div>
    );
}
