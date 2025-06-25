
import { getActa } from '@/app/actions';
import { notFound } from 'next/navigation';
import DynamicActaPreviewLoader from '@/components/dynamic-acta-preview-loader';
import type { ActaData } from '@/lib/schema';
import type { Timestamp } from 'firebase/firestore';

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
  
  // The error "Only plain objects can be passed to Client Components" occurs because
  // `acta.fechaCreacion` is a Date object and `acta.fechaMantenimiento` is a Firestore Timestamp.
  // Both are non-serializable. We must convert them to a primitive type (like an ISO string)
  // before passing them to the client-side `DynamicActaPreviewLoader`.
  const serializableActa = {
    ...acta,
    fechaCreacion: acta.fechaCreacion ? new Date(acta.fechaCreacion).toISOString() : undefined,
    fechaMantenimiento: acta.fechaMantenimiento
      ? ((acta.fechaMantenimiento as unknown) as Timestamp).toDate().toISOString()
      : undefined,
  };

  return (
    <DynamicActaPreviewLoader acta={serializableActa as ActaData & { id: string }} />
  );
}
