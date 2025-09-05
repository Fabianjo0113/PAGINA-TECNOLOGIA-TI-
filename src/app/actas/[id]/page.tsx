
import { getActa } from '@/app/actions';
import { notFound } from 'next/navigation';
import DynamicActaPreviewLoader from '@/components/dynamic-acta-preview-loader';
import type { ActaData } from '@/lib/schema';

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
  
  // The data is passed directly to the client component.
  // All image processing and data serialization will be handled client-side.
  const serializableActa = {
    ...acta,
    fechaCreacion: acta.fechaCreacion ? new Date(acta.fechaCreacion).toISOString() : undefined,
    fechaMantenimiento: acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento).toISOString() : undefined,
  };

  return (
    <DynamicActaPreviewLoader acta={serializableActa as ActaData & { id: string }} />
  );
}
