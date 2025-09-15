
"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { getPrestamosEntregados, updatePrestamoStatus } from '@/lib/actions';
import { type PrestamoEquipoData } from '@/lib/schema';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format, differenceInCalendarDays, startOfDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { PackageCheck, Clock, AlertTriangle, Wrench, Package, Loader2 } from 'lucide-react';
import { PrestamoReturnDialog } from '@/components/prestamo-return-dialog';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';

const statusColors: { [key in NonNullable<PrestamoEquipoData['status']>]: string } = {
  Pendiente: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  Aprobado: 'bg-blue-100 text-blue-800 border-blue-300',
  Rechazado: 'bg-red-100 text-red-800 border-red-300',
  Entregado: 'bg-purple-100 text-purple-800 border-purple-300',
  Devuelto: 'bg-green-100 text-green-800 border-green-300',
};


const getReturnStatus = (returnDate: Date | null): { text: string; color: string; daysLeft: number } => {
    if (!returnDate) {
        return { text: "Sin Fecha", color: 'bg-gray-400 text-white', daysLeft: Infinity };
    }
    const today = startOfDay(new Date());
    const endDate = startOfDay(returnDate);
    const daysLeft = differenceInCalendarDays(endDate, today);

    if (daysLeft < 0) {
        return { text: "Vencido", color: 'bg-red-500 text-white', daysLeft };
    }
    if (daysLeft === 0) {
        return { text: "Vence Hoy", color: 'bg-red-500 text-white', daysLeft };
    }
    if (daysLeft < 3) {
        return { text: "Próximo", color: 'bg-yellow-400 text-yellow-900', daysLeft };
    }
    return { text: "En Tiempo", color: 'bg-green-500 text-white', daysLeft };
};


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
          // Here you might want to open a dialog to input serial number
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
        return <p>Cargando...</p>;
    }

    return (
        <div className="w-full">
            <Card>
                <CardHeader>
                    <CardTitle>Gestión de Préstamos Activos</CardTitle>
                    <CardDescription>Administra y actualiza el estado de las solicitudes de préstamo pendientes, aprobadas y entregadas.</CardDescription>
                </CardHeader>
                <CardContent>
                    {prestamos.length === 0 ? (
                        <div className="text-center py-10">
                            <Package className="mx-auto h-12 w-12 text-muted-foreground" />
                            <p className="mt-4 text-muted-foreground">No hay préstamos activos para gestionar.</p>
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Consecutivo</TableHead>
                                    <TableHead>Solicitante</TableHead>
                                    <TableHead>Equipo</TableHead>
                                    <TableHead>Fecha Devolución</TableHead>
                                    <TableHead>Estado Actual</TableHead>
                                    <TableHead>Estado Devolución</TableHead>
                                    <TableHead className="text-right">Acciones</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {prestamos.map((prestamo) => {
                                    const returnStatus = getReturnStatus(prestamo.fechaFin ? new Date(prestamo.fechaFin) : null);
                                    return (
                                        <TableRow key={prestamo.id}>
                                            <TableCell className="font-medium">{prestamo.consecutivo}</TableCell>
                                            <TableCell>{prestamo.solicitanteNombre}</TableCell>
                                            <TableCell>{prestamo.equipoEntregadoSerial || 'Por asignar'}</TableCell>
                                            <TableCell>{prestamo.fechaFin ? format(new Date(prestamo.fechaFin), 'PPP', { locale: es }) : 'N/A'}</TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className={cn(statusColors[prestamo.status])}>
                                                    {prestamo.status}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <Badge className={returnStatus.color}>
                                                    {prestamo.status === 'Entregado' && (
                                                      returnStatus.daysLeft < 0 ? <AlertTriangle className="mr-1 h-3 w-3"/> : <Clock className="mr-1 h-3 w-3"/>
                                                    )}
                                                    {prestamo.status === 'Entregado' ? returnStatus.text : 'N/A'}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button size="sm" onClick={() => handleAction(prestamo)} disabled={actionLoading === prestamo.id}>
                                                    {actionLoading === prestamo.id ? <Loader2 className="h-4 w-4 animate-spin"/> : <Wrench className="mr-2 h-4 w-4" />}
                                                    Gestionar
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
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
