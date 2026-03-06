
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
import { ArrowLeft, Printer } from 'lucide-react';

interface ReembolsoDetailPageProps {
    params: { id: string };
}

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

                <Card>
                    <CardHeader>
                        <CardTitle>Información General</CardTitle>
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
                             <div className="flex justify-between"><span>Aprobado por:</span><span className="font-semibold">{reembolso.aprobadoPor}</span></div>
                             <div className="flex justify-between"><span>Estado:</span><span className="font-semibold">{reembolso.estado}</span></div>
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
