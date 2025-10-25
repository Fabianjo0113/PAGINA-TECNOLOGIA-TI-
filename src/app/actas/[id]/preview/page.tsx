
import { getActa } from '@/lib/actions';
import { notFound } from 'next/navigation';
import DynamicActaPreviewLoader from '@/components/dynamic-acta-preview-loader';
import type { ActaData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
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
  
  const serializableActa = {
    ...acta,
    fechaCreacion: acta.fechaCreacion ? new Date(acta.fechaCreacion).toISOString() : null,
    fechaMantenimiento: acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento).toISOString() : null,
  } as unknown as ActaData & { id: string };


  return (
    <div className="bg-gray-100 p-4">
        <div className="container mx-auto print-hide mb-4">
            <Button asChild variant="outline">
                <Link href={`/actas/${acta.id}`}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Volver a Detalles
                </Link>
            </Button>
        </div>
        <DynamicActaPreviewLoader acta={serializableActa} />
    </div>
  );
}
