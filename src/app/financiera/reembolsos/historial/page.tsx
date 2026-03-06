
"use client";

import { useEffect, useState } from 'react';
import { getReembolsos } from '@/lib/actions/reembolso';
import type { ReembolsoGastoData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { formatCurrency, cn } from '@/lib/utils';
import { Loader2, FilePlus, Eye } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { AppShell } from '@/components/app-shell';
import Link from 'next/link';
import HistorialReembolsosLoading from './loading';

const statusColors: { [key: string]: string } = {
  Pendiente: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  Aprobado: 'bg-blue-100 text-blue-800 border-blue-200',
  Pagado: 'bg-green-100 text-green-800 border-green-200',
  Rechazado: 'bg-red-100 text-red-800 border-red-200',
};

function HistorialReembolsosPageComponent() {
    const [reembolsos, setReembolsos] = useState<(ReembolsoGastoData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            setLoading(true);
            const data = await getReembolsos();
            setReembolsos(data);
            setLoading(false);
        }
        fetchData();
    }, []);

    if (loading) {
        return <HistorialReembolsosLoading />;
    }

    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Historial de Reembolsos"
                description="Consulta todas las solicitudes de reembolso de gastos registradas."
            >
                <Button asChild>
                    <Link href="/financiera/reembolso-gastos">
                        <FilePlus className="mr-2 h-4 w-4" /> Nueva Solicitud
                    </Link>
                </Button>
            </PageHeader>
            <Card>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Consecutivo</TableHead>
                                <TableHead>Fecha</TableHead>
                                <TableHead>Responsable</TableHead>
                                <TableHead>Total</TableHead>
                                <TableHead>Estado</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {reembolsos.length > 0 ? (
                                reembolsos.map(reembolso => (
                                    <TableRow key={reembolso.id}>
                                        <TableCell className="font-medium">{reembolso.consecutivo}</TableCell>
                                        <TableCell>{format(new Date(reembolso.fecha as string), 'dd MMM, yyyy', { locale: es })}</TableCell>
                                        <TableCell>{reembolso.responsable}</TableCell>
                                        <TableCell>{formatCurrency(reembolso.valorTotal)}</TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className={cn(statusColors[reembolso.estado])}>
                                                {reembolso.estado}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="outline" size="sm" asChild>
                                                <Link href={`/financiera/reembolsos/${reembolso.id}`}>
                                                    <Eye className="mr-2 h-4 w-4" /> Ver
                                                </Link>
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center h-24">
                                        No hay solicitudes de reembolso registradas.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}


export default function HistorialReembolsosPage() {
    return (
        <AppShell>
            <HistorialReembolsosPageComponent />
        </AppShell>
    )
}
