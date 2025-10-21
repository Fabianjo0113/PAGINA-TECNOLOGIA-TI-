
import { getActa } from '@/lib/actions';
import { notFound } from 'next/navigation';
import DynamicActaPreviewLoader from '@/components/dynamic-acta-preview-loader';
import type { ActaData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Pencil } from 'lucide-react';
import Link from 'next/link';

interface ActaPreviewPageProps {
  params: {
    id: string;
  };
}

export default async function ActaPreviewPage({ params }: ActaPreviewPageProps) {
  const acta = await getActa(params.id);

  if (!acta) {
    notFound();
  }
  
  // The dates are received as ISO strings from the server action, so the object is serializable.
  const serializableActa = acta as unknown as ActaData & { id: string };

  return (
    <div className="space-y-6">
      <div className="print-hide flex justify-between items-center">
        <h1 className="text-2xl font-bold">Detalle del Acta: {serializableActa.consecutivo}</h1>
        <Button asChild variant="outline">
          <Link href={`/actas/${serializableActa.id}/edit`}>
            <Pencil className="mr-2 h-4 w-4" /> Crear nueva acta basada en esta
          </Link>
        </Button>
      </div>
      <DynamicActaPreviewLoader acta={serializableActa} />
    </div>
  );
}
