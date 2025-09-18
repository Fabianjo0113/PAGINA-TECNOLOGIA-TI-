
import { getRemision } from '@/lib/actions';
import { notFound } from 'next/navigation';
import DynamicRemisionPreviewLoader from '@/components/dynamic-remision-preview-loader';
import type { RemisionData } from '@/lib/schema';

interface RemisionPreviewPageProps {
  params: {
    id: string;
  };
}

export default async function RemisionPreviewPage({ params }: RemisionPreviewPageProps) {
  const remision = await getRemision(params.id);

  if (!remision) {
    notFound();
  }

  // The `fechaCreacion` and `fechaSolicitud` fields are Date objects, which are not serializable.
  // We must convert them to a primitive type (like an ISO string) before passing
  // them to the client-side `DynamicRemisionPreviewLoader`.
  const serializableRemision = {
      ...remision,
      fechaCreacion: remision.fechaCreacion ? new Date(remision.fechaCreacion).toISOString() : undefined,
      fechaSolicitud: remision.fechaSolicitud ? new Date(remision.fechaSolicitud).toISOString() : undefined,
  };

  const remisionDataWithDefaults = {
    ...serializableRemision,
    elementos: remision.elementos && remision.elementos.length > 0 ? remision.elementos : [{ serial: '', cantidad: 1, descripcion: 'N/A' }],
  };

  return (
    <DynamicRemisionPreviewLoader remision={remisionDataWithDefaults as RemisionData & { id: string }} />
  );
}
