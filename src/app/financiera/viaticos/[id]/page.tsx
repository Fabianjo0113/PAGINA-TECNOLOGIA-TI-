import { getViatico } from '@/lib/actions';
import { notFound } from 'next/navigation';
import type { ViaticosData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ViaticoStatusActions } from '@/components/viatico-status-actions';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle } from 'lucide-react';
import { ViaticosPreview } from '@/components/viaticos-preview';
import { ViaticoDetailHeader } from '@/components/viatico-detail-header';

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

       <div className="print-only">
          <ViaticosPreview data={serializableViatico} />
       </div>
       <div className="no-print">
          <ViaticosPreview data={serializableViatico} />
       </div>
    </div>
  );
}
