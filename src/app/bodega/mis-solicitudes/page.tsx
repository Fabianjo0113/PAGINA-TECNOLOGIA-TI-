
"use client";

import { useEffect, useState } from 'react';
import { getSolicitudesBodega } from '@/lib/actions';
import { useAuth } from '@/hooks/use-auth';
import type { SolicitudBodegaData } from '@/lib/schema';
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Inbox, PlusCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import Link from 'next/link';
import { cn } from '@/lib/utils';

const statusColors: { [key: string]: string } = {
  Pendiente: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  Aprobada: 'bg-blue-100 text-blue-800 border-blue-200',
  Entregada: 'bg-green-100 text-green-800 border-green-200',
  Rechazada: 'bg-red-100 text-red-800 border-red-200',
};


function MisSolicitudesBodegaPageComponent() {
    const { user } = useAuth();
    const [solicitudes, setSolicitudes] = useState<(SolicitudBodegaData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user?.uid) {
            setLoading(true);
            getSolicitudesBodega({ userId: user.uid }).then(data => {
                setSolicitudes(data);
                setLoading(false);
            });
        }
    }, [user]);

    if (loading) {
        return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Mis Solicitudes de Bodega"
                description="Aquí puedes ver el historial y estado de todas tus solicitudes de artículos."
            >
                <Button asChild>
                    <Link href="/bodega/solicitud">
                        <PlusCircle className="mr-2 h-4 w-4" /> Nueva Solicitud
                    </Link>
                </Button>
            </PageHeader>
            <Card>
                <CardContent className="p-0">
                    {solicitudes.length === 0 ? (
                         <div className="pt-6 text-center text-muted-foreground p-10">
                            <Inbox className="mx-auto h-12 w-12" />
                            <p className="mt-4 font-semibold">No tienes solicitudes</p>
                            <p className="text-sm">Aún no has realizado ninguna solicitud de artículos de bodega.</p>
                        </div>
                    ) : (
                        <Accordion type="single" collapsible className="w-full">
                           {solicitudes.map(solicitud => (
                               <AccordionItem value={solicitud.id} key={solicitud.id}>
                                   <AccordionTrigger className="px-4 py-3 text-sm hover:bg-muted/50">
                                       <div className="flex justify-between items-center w-full pr-4">
                                           <div className="flex flex-col md:flex-row md:items-center gap-x-4 gap-y-1 text-left">
                                               <span className="font-bold">#{solicitud.consecutivo}</span>
                                               <span className="text-muted-foreground">{format(new Date(solicitud.fechaSolicitud as string), 'dd MMM, yyyy', { locale: es })}</span>
                                           </div>
                                            <Badge variant="outline" className={cn(statusColors[solicitud.estado])}>{solicitud.estado}</Badge>
                                       </div>
                                   </AccordionTrigger>
                                   <AccordionContent className="px-4 pb-4">
                                        <div className="border rounded-lg p-4 bg-background">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Artículo</TableHead>
                                                        <TableHead className="text-center">Solicitado</TableHead>
                                                        <TableHead className="text-center">Aprobado</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {solicitud.items.map(item => (
                                                        <TableRow key={item.itemId}>
                                                            <TableCell>{item.itemName}</TableCell>
                                                            <TableCell className="text-center">{item.cantidadSolicitada}</TableCell>
                                                            <TableCell className="text-center font-bold">{item.cantidadAprobada ?? 'N/A'}</TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                            {solicitud.observacionesSolicitante && (
                                                <p className="text-xs text-muted-foreground mt-4">
                                                    <strong>Tus observaciones:</strong> {solicitud.observacionesSolicitante}
                                                </p>
                                            )}
                                             {solicitud.observacionesAprobador && (
                                                <p className="text-xs text-muted-foreground mt-2 pt-2 border-t">
                                                    <strong>Obs. del Aprobador:</strong> {solicitud.observacionesAprobador}
                                                </p>
                                            )}
                                        </div>
                                   </AccordionContent>
                               </AccordionItem>
                           ))}
                        </Accordion>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

export default function MisSolicitudesBodegaPage() {
    return (
        <AppShell>
            <MisSolicitudesBodegaPageComponent />
        </AppShell>
    )
}
