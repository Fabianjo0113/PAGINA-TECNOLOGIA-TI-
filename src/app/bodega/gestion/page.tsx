"use client";

import { useEffect, useState } from 'react';
import { getSolicitudesBodega, gestionarSolicitudBodega } from '@/lib/actions';
import { useAuth } from '@/hooks/use-auth';
import type { SolicitudBodegaData } from '@/lib/schema';
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Inbox, Check, X, Building, User, Calendar } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

interface SolicitudConFormulario extends SolicitudBodegaData {
    id: string;
    itemsAprobados: { itemId: string; cantidadAprobada: number; stock: number }[];
    observacionesAprobador: string;
}

function GestionBodegaPageComponent() {
    const { user, userProfile } = useAuth();
    const { toast } = useToast();
    const [solicitudes, setSolicitudes] = useState<SolicitudConFormulario[]>([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState<string | null>(null);

    const fetchSolicitudes = async () => {
        setLoading(true);
        const isAdmin = userProfile?.role?.includes('admin');
        const regional = isAdmin ? undefined : userProfile?.regional;
        const data = await getSolicitudesBodega({ regional });

        const solicitudesPendientes = data
            .filter(s => s.estado === 'Pendiente')
            .map(s => ({
                ...s,
                itemsAprobados: s.items.map(i => ({ itemId: i.itemId, cantidadAprobada: i.cantidadSolicitada, stock: 0 /* Placeholder */ })),
                observacionesAprobador: '',
            }));
        setSolicitudes(solicitudesPendientes);
        setLoading(false);
    };

    useEffect(() => {
        if (userProfile) {
            fetchSolicitudes();
        }
    }, [userProfile]);

    const handleCantidadChange = (solicitudId: string, itemId: string, cantidad: number) => {
        setSolicitudes(prev => prev.map(s => {
            if (s.id === solicitudId) {
                return {
                    ...s,
                    itemsAprobados: s.itemsAprobados.map(i =>
                        i.itemId === itemId ? { ...i, cantidadAprobada: cantidad } : i
                    )
                };
            }
            return s;
        }));
    };
    
     const handleObservacionesChange = (solicitudId: string, texto: string) => {
        setSolicitudes(prev => prev.map(s => s.id === solicitudId ? { ...s, observacionesAprobador: texto } : s));
    };

    const handleGestionar = async (solicitud: SolicitudConFormulario, decision: 'Aprobada' | 'Rechazada') => {
        if (!user) {
            toast({ title: "Error", description: "No estás autenticado.", variant: "destructive" });
            return;
        }
        setProcessingId(solicitud.id);
        
        const result = await gestionarSolicitudBodega(
            solicitud.id,
            user.uid,
            decision,
            solicitud.itemsAprobados,
            solicitud.observacionesAprobador
        );
        
        setProcessingId(null);

        if (result.success) {
            toast({ title: `Solicitud ${decision}`, description: `La solicitud #${solicitud.consecutivo} ha sido procesada.` });
            fetchSolicitudes();
        } else {
            toast({ title: `Error al ${decision === 'Aprobada' ? 'aprobar' : 'rechazar'}`, description: result.error, variant: "destructive" });
        }
    };

    if (loading) {
        return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Gestión de Solicitudes de Bodega"
                description="Aprueba, modifica o rechaza las solicitudes de artículos de las bodegas."
            />
            {solicitudes.length === 0 ? (
                <Card>
                    <CardContent className="pt-6 text-center text-muted-foreground">
                        <Inbox className="mx-auto h-12 w-12" />
                        <p className="mt-4 font-semibold">No hay solicitudes pendientes</p>
                        <p className="text-sm">¡Buen trabajo! Has procesado todas las solicitudes.</p>
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-4">
                    {solicitudes.map(solicitud => (
                        <Card key={solicitud.id}>
                            <CardHeader>
                                <div className="flex justify-between items-start">
                                    <div>
                                        <CardTitle>Solicitud #{solicitud.consecutivo}</CardTitle>
                                        <CardDescription>
                                            {format(new Date(solicitud.fechaSolicitud as string), 'dd MMM, yyyy - hh:mm a', { locale: es })}
                                        </CardDescription>
                                    </div>
                                    <Badge variant="secondary">{solicitud.estado}</Badge>
                                </div>
                                <div className="text-sm text-muted-foreground pt-2 flex flex-wrap gap-x-4 gap-y-1">
                                    <p className="flex items-center gap-1.5"><User className="h-4 w-4"/> {solicitud.solicitanteNombre}</p>
                                    <p className="flex items-center gap-1.5"><Building className="h-4 w-4"/> {solicitud.regional}</p>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableHeader><TableRow><TableHead>Artículo</TableHead><TableHead className="w-32 text-center">Cant. Solicitada</TableHead><TableHead className="w-32 text-center">Cant. a Aprobar</TableHead></TableRow></TableHeader>
                                    <TableBody>
                                        {solicitud.items.map((item, index) => (
                                            <TableRow key={item.itemId}>
                                                <TableCell>{item.itemName}</TableCell>
                                                <TableCell className="text-center font-bold">{item.cantidadSolicitada}</TableCell>
                                                <TableCell>
                                                    <Input 
                                                        type="number" 
                                                        min="0"
                                                        max={item.cantidadSolicitada}
                                                        value={solicitud.itemsAprobados[index]?.cantidadAprobada || 0}
                                                        onChange={e => handleCantidadChange(solicitud.id, item.itemId, parseInt(e.target.value, 10))}
                                                        className="h-8 text-center"
                                                        disabled={processingId === solicitud.id}
                                                    />
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                                 <div className="mt-4 space-y-2">
                                    {solicitud.observacionesSolicitante && (
                                        <p className="text-xs text-muted-foreground">
                                            <strong>Observaciones del solicitante:</strong> {solicitud.observacionesSolicitante}
                                        </p>
                                    )}
                                    <Textarea 
                                        placeholder="Añade una observación para el aprobador o solicitante..."
                                        value={solicitud.observacionesAprobador}
                                        onChange={e => handleObservacionesChange(solicitud.id, e.target.value)}
                                        disabled={processingId === solicitud.id}
                                    />
                                </div>
                            </CardContent>
                            <CardFooter className="flex justify-end gap-2">
                                <Button variant="destructive" onClick={() => handleGestionar(solicitud, 'Rechazada')} disabled={processingId === solicitud.id}>
                                    {processingId === solicitud.id ? <Loader2 className="h-4 w-4 animate-spin"/> : <X className="mr-2 h-4 w-4"/>} Rechazar
                                </Button>
                                <Button onClick={() => handleGestionar(solicitud, 'Aprobada')} disabled={processingId === solicitud.id}>
                                     {processingId === solicitud.id ? <Loader2 className="h-4 w-4 animate-spin"/> : <Check className="mr-2 h-4 w-4"/>} Aprobar y Despachar
                                </Button>
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}

export default function GestionBodegaPage() {
    return (
        <AppShell>
            <GestionBodegaPageComponent />
        </AppShell>
    );
}
