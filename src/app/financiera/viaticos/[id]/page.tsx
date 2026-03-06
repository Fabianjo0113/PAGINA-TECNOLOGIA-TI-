

import { getViatico } from '@/lib/actions/viaticos';
import { notFound } from 'next/navigation';
import type { ViaticosData } from '@/lib/schema';
import { ViaticoStatusActions } from '@/components/viatico-status-actions';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle, Link as LinkIcon } from 'lucide-react';
import { ViaticosPreview } from '@/components/viaticos-preview';
import { ViaticoDetailHeader } from '@/components/viatico-detail-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

interface ViaticoDetailPageProps {
  params: {
    id: string;
  };
}

export default async function ViaticoDetailPage({ params }: ViaticoDetailPageProps) {
  const viatico = await getViatico(params.id);

  if (!viatico) {
    notFound();
  }

  // All date fields are already converted to strings in the action, so it's serializable.
  const serializableViatico = viatico as unknown as ViaticosData & { id: string };

  return (
    <div className="space-y-6">
      <ViaticoDetailHeader viatico={serializableViatico} />
      
      {serializableViatico.status === 'Rechazado' && serializableViatico.rejectionReason && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Motivo del Rechazo</AlertTitle>
          <AlertDescription>
            {serializableViatico.rejectionReason}
          </AlertDescription>
        </Alert>
      )}

      {serializableViatico.sourceTaskId && (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <LinkIcon className="h-5 w-5 text-primary" />
                    Vinculado a Tarea de Soporte
                </CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-sm text-muted-foreground">Esta solicitud de viático fue generada para cumplir con una tarea asignada.</p>
                <Button asChild variant="link" className="p-0 h-auto mt-2">
                    <Link href={`/operaciones/planeador?taskId=${serializableViatico.sourceTaskId}`}>Ver Tarea Original en el Planeador</Link>
                </Button>
            </CardContent>
        </Card>
      )}

      <div className="print-section">
          <ViaticosPreview data={serializableViatico} />
      </div>
    </div>
  );
}
