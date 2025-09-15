
"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { getPrestamosEntregados, updatePrestamoStatus } from '@/lib/actions';
import type { PrestamoEquipoData } from '@/lib/schema';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format, differenceInCalendarDays, startOfDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { PackageCheck, Clock, AlertTriangle, Wrench, Package, Loader2, Laptop, Monitor, Printer, Scan } from 'lucide-react';
import { PrestamoReturnDialog } from '@/components/prestamo-return-dialog';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import PrestamosEntregasLoading from './loading';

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
    if (daysLeft <= 3) {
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
    const [actionLoading, setActionLoading] = useState<string | null>(null);
    const { toast } = useToast();
    const router = useRouter();

    const fetchPrestamos = async () => {
        setLoading(true);
        const data = await getPrestamosEntregados();
        setPrestamos(data);
        setLoading(false);
    }

    useEffect(() => {
        fetchPrestamos();
    }, []);

    const handleReturnSuccess = () => {
        setSelectedPrestamo(null);
        fetchPrestamos(); // Re-fetch the data to update the list
    };

    const handleAction = async (prestamo: PrestamoEquipoData & { id: string }) => {
      setActionLoading(prestamo.id);
      if (prestamo.status === 'Pendiente') {
          const result = await updatePrestamoStatus(prestamo.id, 'Aprobado');
          if (result.success) {
              toast({ title: 'Aprobado', description: 'La solicitud ha sido aprobada.' });
              fetchPrestamos();
          }
      } else if (prestamo.status === 'Aprobado') {
          // In a real scenario, a dialog would open to assign a serial number.
          // For now, we simulate it.
          const result = await updatePrestamoStatus(prestamo.id, 'Entregado', { equipoEntregadoSerial: 'ASIGNAR-SERIAL' });
          if (result.success) {
              toast({ title: 'Entregado', description: 'El equipo ha sido marcado como entregado.' });
              fetchPrestamos();
          }
      } else if (prestamo.status === 'Entregado') {
          setSelectedPrestamo(prestamo);
      }
      setActionLoading(null);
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
                           {prestamos.map((prestamo) => {
                                const returnStatus = getReturnStatus(prestamo.fechaFin ? new Date(prestamo.fechaFin) : null);
                                const EquipoIcon = getEquipoIcon(prestamo.equipos[0]?.tipo || '');
                                return (
                                   <Card key={prestamo.id} className="flex flex-col">
                                       <CardHeader className="pb-2">
                                           <div className="flex justify-between items-start">
                                                <CardTitle className="text-base">{prestamo.consecutivo}</CardTitle>
                                                <Badge variant="outline" className={cn(statusColors[prestamo.status])}>
                                                    {prestamo.status}
                                                </Badge>
                                           </div>
                                           <CardDescription className="line-clamp-1">{prestamo.solicitanteNombre}</CardDescription>
                                       </CardHeader>
                                       <CardContent className="flex-grow space-y-3">
                                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                <EquipoIcon className="h-5 w-5" />
                                                <span>{prestamo.equipos.map(e => `${e.cantidad}x ${e.tipo}`).join(', ')}</span>
                                            </div>
                                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                               {returnStatus.icon && <returnStatus.icon className={cn("h-5 w-5", returnStatus.color.includes('red') ? 'text-red-500' : returnStatus.color.includes('yellow') ? 'text-yellow-500' : 'text-green-500')} />}
                                               <span>Devolución: {prestamo.fechaFin ? format(new Date(prestamo.fechaFin), 'PPP', { locale: es }) : 'N/A'}</span>
                                            </div>
                                            {prestamo.status === 'Entregado' && (
                                                <Badge className={cn("w-full justify-center", returnStatus.color)}>
                                                    {returnStatus.text}
                                                </Badge>
                                            )}
                                       </CardContent>
                                       <div className="p-4 pt-0">
                                            <Button size="sm" className="w-full" onClick={() => handleAction(prestamo)} disabled={actionLoading === prestamo.id}>
                                                {actionLoading === prestamo.id ? <Loader2 className="h-4 w-4 animate-spin"/> : <Wrench className="mr-2 h-4 w-4" />}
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

            {selectedPrestamo && (
                <PrestamoReturnDialog
                    isOpen={!!selectedPrestamo}
                    onClose={() => setSelectedPrestamo(null)}
                    onReturnSuccess={handleReturnSuccess}
                    prestamo={selectedPrestamo}
                />
            )}
        </div>
    );
}
