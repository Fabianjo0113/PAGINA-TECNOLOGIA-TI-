import { getViatico } from '@/app/actions';
import { notFound } from 'next/navigation';
import { ViaticosForm } from '@/components/viaticos-form';
import type { ViaticosData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ViaticoStatusActions } from '@/components/viatico-status-actions';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle, Printer } from 'lucide-react';
import { ViaticosPreview } from '@/components/viaticos-preview';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

interface ViaticoDetailPageProps {
  params: {
    id: string;
  };
}

const formatCurrency = (value: number | undefined | null) => {
  if (value === undefined || value === null) return '$ 0';
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

export default async function ViaticoDetailPage({ params }: ViaticoDetailPageProps) {
  const viatico = await getViatico(params.id);

  if (!viatico) {
    notFound();
  }

  const serializableViatico = {
    ...viatico,
    fecha: viatico.fecha ? new Date(viatico.fecha).toISOString() : undefined,
    fechaCreacion: viatico.fechaCreacion ? new Date(viatico.fechaCreacion).toISOString() : undefined,
    items: viatico.items.map(item => ({
      ...item,
      fechaSalida: item.fechaSalida ? new Date(item.fechaSalida).toISOString() : undefined,
      fechaRetorno: item.fechaRetorno ? new Date(item.fechaRetorno).toISOString() : undefined,
    }))
  } as ViaticosData & { id: string };

  const total = viatico.items.reduce((acc, item) => {
      return acc + (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernoctar) || 0) + (Number(item.alimentacion) || 0);
  }, 0);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
            <div>
              <CardTitle>Solicitud de Viático #{viatico.consecutivo}</CardTitle>
              <CardDescription>
                Solicitado por: {viatico.nombreTrabajador}
              </CardDescription>
            </div>
            <Button onClick={() => window.print()}><Printer className="mr-2 h-4 w-4" /> Imprimir</Button>
          </div>
        </CardHeader>
        <CardContent>
          <ViaticoStatusActions viaticoId={viatico.id} currentStatus={viatico.status || 'Pendiente'} />
        </CardContent>
      </Card>
      
      {viatico.status === 'Rechazado' && viatico.rejectionReason && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Motivo del Rechazo</AlertTitle>
          <AlertDescription>
            {viatico.rejectionReason}
          </AlertDescription>
        </Alert>
      )}

       <Card>
        <CardHeader>
          <CardTitle>Resumen Financiero</CardTitle>
        </CardHeader>
        <CardContent>
           <p className="text-2xl font-bold">{formatCurrency(total)}</p>
           <p className="text-sm text-muted-foreground">{viatico.valorEnLetras}</p>
        </CardContent>
      </Card>
      
      <div className="print-only">
        <ViaticosPreview data={serializableViatico} />
      </div>
      <div className="no-print">
         <ViaticosForm initialData={serializableViatico} readOnly />
      </div>
    </div>
  );
}
