
"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { getPrestamosEntregados } from '@/lib/actions';
import { type PrestamoEquipoData } from '@/lib/schema';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format, differenceInCalendarDays, startOfDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { PackageCheck, Clock, AlertTriangle, Wrench, Package } from 'lucide-react';
import { PrestamoReturnDialog } from '@/components/prestamo-return-dialog';
import PrestamosEntregasLoading from './loading';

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

    if (loading) {
        return <PrestamosEntregasLoading />;
    }

    return (
        <div className="w-full">
            <Card>
                <CardHeader>
                    <CardTitle>Gestión de Equipos Entregados</CardTitle>
                    <CardDescription>Administra y registra la devolución de los equipos actualmente en préstamo.</CardDescription>
                </CardHeader>
                <CardContent>
                    {prestamos.length === 0 ? (
                        <div className="text-center py-10">
                            <Package className="mx-auto h-12 w-12 text-muted-foreground" />
                            <p className="mt-4 text-muted-foreground">No hay equipos actualmente en estado "Entregado".</p>
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Consecutivo</TableHead>
                                    <TableHead>Solicitante</TableHead>
                                    <TableHead>Equipo Entregado (Serial)</TableHead>
                                    <TableHead>Fecha Devolución</TableHead>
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
                                            <TableCell>{prestamo.equipoEntregadoSerial || 'N/A'}</TableCell>
                                            <TableCell>{prestamo.fechaFin ? format(new Date(prestamo.fechaFin), 'PPP', { locale: es }) : 'N/A'}</TableCell>
                                            <TableCell>
                                                <Badge className={returnStatus.color}>
                                                    {returnStatus.daysLeft < 0 ? <AlertTriangle className="mr-1 h-3 w-3"/> : <Clock className="mr-1 h-3 w-3"/>}
                                                    {returnStatus.text}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button size="sm" onClick={() => setSelectedPrestamo(prestamo)}>
                                                    <Wrench className="mr-2 h-4 w-4" /> Gestionar Devolución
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
