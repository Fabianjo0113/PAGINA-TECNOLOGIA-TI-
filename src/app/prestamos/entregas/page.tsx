
"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { getPrestamosEquipos, updatePrestamoStatus } from '@/lib/actions';
import type { PrestamoEquipoData } from '@/lib/schema';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format, differenceInCalendarDays, startOfDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { PackageCheck, Clock, AlertTriangle, Wrench, Package, Loader2, Laptop, Monitor, Printer, Scan, User } from 'lucide-react';
import { PrestamoReturnDialog } from '@/components/prestamo-return-dialog';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import PrestamosEntregasLoading from './loading';
import Link from 'next/link';
import { PrestamoStatusActions } from '@/components/prestamo-status-actions';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';

const statusColors: { [key in NonNullable<PrestamoEquipoData['status']>]: string } = {
  Pendiente: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  Aprobado: 'bg-blue-100 text-blue-800 border-blue-300',
  Rechazado: 'bg-red-100 text-red-800 border-red-300',
  Entregado: 'bg-purple-100 text-purple-800 border-purple-300',
  Devuelto: 'bg-green-100 text-green-800 border-green-300',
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
        return { text: "Vence Hoy", color: 'bg-red-500 text-white', daysLeft, icon: Clock };
    }
    if (daysLeft < 3) { // Changed from <= 3 to < 3
        return { text: "Próximo", color: 'bg-yellow-400 text-yellow-900', daysLeft, icon: Clock };
    }
    return { text: "En Tiempo", color: 'bg-green-500 text-white', daysLeft, icon: Clock };
};


const getEquipoIcon = (equipo: string) => {
    const lowerCaseEquipo = equipo.toLowerCase();
    if (lowerCaseEquipo.includes('portatil')) return Laptop;
    if (lowerCaseEquipo.includes('desktop')) return Monitor;
    if (lowerCaseEquipo.includes('impresora')) return Printer;
    if (lowerCaseEquipo.includes('escaner')) return Scan;
    return Package;
}

export default function GestionEntregasPage() {
    const [prestamos, setPrestamos] = useState<(PrestamoEquipoData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedPrestamo, setSelectedPrestamo] = useState<(PrestamoEquipoData & { id: string }) | null>(null);
    const [isManagementDialogOpen, setIsManagementDialogOpen] = useState(false);
    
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

    const handleOpenManagementDialog = (prestamo: PrestamoEquipoData & { id: string }) => {
        setSelectedPrestamo(prestamo);
        setIsManagementDialogOpen(true);
    };
    
    const handleActionSuccess = () => {
        fetchPrestamos();
        setIsManagementDialogOpen(false);
    };

    if (loading) {
        return <PrestamosEntregasLoading />;
    }

    return (
        <div className="w-full">
            <Card>
                <CardHeader>
                    <CardTitle>Gestión de Préstamos Activos</CardTitle>
                    <CardDescription>Administra y actualiza el estado de las solicitudes de préstamo que requieren acción.</CardDescription>
                </CardHeader>
                <CardContent>
                    {prestamos.length === 0 ? (
                        <div className="text-center py-10">
                            <Package className="mx-auto h-12 w-12 text-muted-foreground" />
                            <p className="mt-4 text-muted-foreground">No hay préstamos activos para gestionar en este momento.</p>
                        </div>
                    ) : (
                       <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                           {prestamos.map((prestamo, index) => {
                                const returnStatus = getReturnStatus(prestamo.fechaFin ? new Date(prestamo.fechaFin) : null);
                                const totalEquipos = Array.isArray(prestamo.equipos) ? prestamo.equipos.filter(e => e.selected).reduce((acc, eq) => acc + (eq.cantidad || 0), 0) : 0;

                                return (
                                   <Card key={`${prestamo.id}-${index}`} className="flex flex-col overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                                       <CardContent className="p-4 flex-grow space-y-2">
                                            <div className="flex justify-between items-start">
                                                <p className="font-bold text-gray-800">{prestamo.consecutivo}</p>
                                                <Badge variant="outline" className={cn(statusColors[prestamo.status])}>
                                                    {prestamo.status}
                                                </Badge>
                                           </div>
                                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                <User className="h-4 w-4 shrink-0" />
                                                <span className="font-medium truncate">{prestamo.solicitanteNombre || 'N/A'}</span>
                                            </div>
                                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                <Package className="h-4 w-4 shrink-0" />
                                                <span>{totalEquipos || 0}x {(prestamo.equipos && prestamo.equipos.length > 0) ? prestamo.equipos.find(e=>e.selected)?.tipo.replace('_', ' ') : 'Equipo'}</span>
                                            </div>
                                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                               <Clock className="h-4 w-4 shrink-0" />
                                               <span>
                                                    {prestamo.fechaInicio ? format(new Date(prestamo.fechaInicio), 'dd MMM', { locale: es }) : 'N/A'} - {prestamo.fechaFin ? format(new Date(prestamo.fechaFin), 'dd MMM', { locale: es }) : 'N/A'}
                                               </span>
                                            </div>
                                            {prestamo.status === 'Entregado' && (
                                                <Badge className={cn("w-full justify-center text-xs", returnStatus.color)}>
                                                    <returnStatus.icon className="mr-1.5 h-3 w-3" />
                                                    {returnStatus.text}
                                                </Badge>
                                            )}
                                       </CardContent>
                                       <div className="p-2 bg-primary">
                                            <Button size="sm" className="w-full bg-transparent hover:bg-primary/80 text-white shadow-none" onClick={() => handleOpenManagementDialog(prestamo)}>
                                                   <Wrench className="mr-2 h-4 w-4" />
                                                   Gestionar
                                            </Button>
                                       </div>
                                   </Card>
                               )
                           })}
                       </div>
                    )}
                </CardContent>
            </Card>

            <Dialog open={isManagementDialogOpen} onOpenChange={setIsManagementDialogOpen}>
                <DialogContent className="sm:max-w-xl">
                    <DialogHeader>
                        <DialogTitle>Gestionar Préstamo #{selectedPrestamo?.consecutivo}</DialogTitle>
                        <DialogDescription>
                            Realiza la acción correspondiente para esta solicitud.
                        </DialogDescription>
                    </DialogHeader>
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
