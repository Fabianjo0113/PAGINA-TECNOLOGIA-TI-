import { getActa } from '@/lib/actions';
import { notFound } from 'next/navigation';
import DynamicActaPreviewLoader from '@/components/dynamic-acta-preview-loader';
import type { ActaData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Edit } from 'lucide-react';
import Link from 'next/link';

interface ActaPageProps {
  params: {
    id: string;
  };
}

export default async function ActaPage({ params }: ActaPageProps) {
  const acta = await getActa(params.id);

  if (!acta) {
    notFound();
  }
  
  // The client component expects a serializable object, so we pass it as is.
  const serializableActa = acta as unknown as ActaData & { id: string };

  return (
    <div className="space-y-4">
        <div className="flex justify-between items-center print-hide">
            <h1 className="text-2xl font-bold">Detalle de Acta: {acta.consecutivo}</h1>
            <Button asChild variant="outline">
                <Link href={`/actas/${acta.id}/edit`}>
                    <Edit className="mr-2 h-4 w-4" />
                    Crear Nueva Acta Basada en Ésta
                </Link>
            </Button>
        </div>
        <DynamicActaPreviewLoader acta={serializableActa} />
    </div>
  );
}
