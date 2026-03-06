

import { getReembolso } from '@/lib/actions/reembolso';
import { notFound } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency, numberToWords } from "@/lib/utils";
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { AppShell } from '@/components/app-shell';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Printer, AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

interface ReembolsoDetailPageProps {
    params: { id: string };
}

const statusColors: { [key: string]: string } = {
  Pendiente: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  Aprobado: 'bg-blue-100 text-blue-800 border-blue-200',
  Pagado: 'bg-green-100 text-green-800 border-green-200',
  Rechazado: 'bg-red-100 text-red-800 border-red-200',
};


export default async function ReembolsoDetailPage({ params }: ReembolsoDetailPageProps) {
    const reembolso = await getReembolso(params.id);

    if (!reembolso) {
        notFound();
    }

    return (
        <AppShell>
            <div className="w-full space-y-6">
                <PageHeader
                    title={`Detalle de Reembolso #${reembolso.consecutivo}`}
                    description={`Solicitud realizada por ${reembolso.responsable} el ${format(new Date(reembolso.fecha as string), 'PPP', { locale: es })}.`}
                >
                    <div className="flex items-center gap-2">
                         <Button variant="outline" asChild>
                            <Link href="/financiera/reembolsos/historial">
                                <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Historial
                            </Link>
                        </Button>
                        <Button>
                            <Printer className="mr-2 h-4 w-4" /> Imprimir
                        </Button>
                    </div>
                </PageHeader>
                
                {reembolso.estado === 'Rechazado' && (
                    <Alert variant="destructive">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertTitle>Solicitud Rechazada</AlertTitle>
                      <AlertDescription>
                        <strong>Motivo:</strong> {reembolso.motivoRechazo || 'No especificado.'}
                        <br/>
                        <span className="text-xs">Rechazado por: {reembolso.aprobadorNombre} el {reembolso.fechaDecision ? format(new Date(reembolso.fechaDecision), 'PPP', { locale: es }) : 'N/A'}</span>
                      </AlertDescription>
                    </Alert>
                )}


                <Card>
                    <CardHeader>
                        <div className="flex justify-between items-start">
                            <CardTitle>Información General</CardTitle>
                            <Badge className={statusColors[reembolso.estado]}>{reembolso.estado}</Badge>
                        </div>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        <div><p className="text-muted-foreground">Responsable</p><p className="font-semibold">{reembolso.responsable}</p></div>
                        <div><p className="text-muted-foreground">Documento</p><p className="font-semibold">{reembolso.doc}</p></div>
                        <div><p className="text-muted-foreground">Ciudad</p><p className="font-semibold">{reembolso.ciudad}</p></div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Items del Reembolso</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="table-responsive">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Beneficiario</TableHead>
                                        <TableHead>NIT/CC</TableHead>
                                        <TableHead>Concepto</TableHead>
                                        <TableHead className="text-right">Valor</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {reembolso.items.map((item, index) => (
                                        <TableRow key={index}>
                                            <TableCell>{item.beneficiario}</TableCell>
                                            <TableCell>{item.nit}</TableCell>
                                            <TableCell>{item.concepto}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(item.valor)}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
                
                 <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Detalles de Aprobación</CardTitle>
                        </CardHeader>
                         <CardContent className="space-y-2 text-sm">
                             <div className="flex justify-between"><span>Solicitud Aprobada Por:</span><span className="font-semibold">{reembolso.aprobadoPor}</span></div>
                             {reembolso.aprobadorNombre && (
                                <div className="flex justify-between"><span>Decisión tomada por:</span><span className="font-semibold">{reembolso.aprobadorNombre}</span></div>
                             )}
                             {reembolso.fechaDecision && (
                                <div className="flex justify-between"><span>Fecha de Decisión:</span><span className="font-semibold">{format(new Date(reembolso.fechaDecision), 'PPP', { locale: es })}</span></div>
                             )}
                        </CardContent>
                    </Card>
                     <Card>
                        <CardHeader>
                            <CardTitle>Totales</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            <div className="flex justify-between"><span>Subtotal:</span><span>{formatCurrency(reembolso.items.reduce((acc, i) => acc + i.valor, 0))}</span></div>
                            <div className="flex justify-between"><span>Gastos Bancarios:</span><span>{formatCurrency(reembolso.gastosBancarios || 0)}</span></div>
                            <div className="flex justify-between font-bold text-base border-t pt-2 mt-2"><span>Total a Pagar:</span><span>{formatCurrency(reembolso.valorTotal)}</span></div>
                             <p className="text-xs text-muted-foreground pt-2">Son: {reembolso.valorEnLetras}</p>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AppShell>
    );
}
