
"use client";

import dynamic from 'next/dynamic';
import type { ActaData } from '@/lib/schema';
import ActaPreviewLoading from '@/app/actas/[id]/loading';

// Dynamically import ActaPreview to ensure it only runs on the client
const ActaPreviewDynamic = dynamic(
  () => import('@/components/acta-preview').then(mod => mod.ActaPreview),
  {
    ssr: false,
    loading: () => <ActaPreviewLoading />,
  }
);

interface ActaPreviewClientProps {
  acta: ActaData & { id: string };
}

// This component ensures that the date strings are correctly converted back to Date objects
// before being passed to the client-side preview component.
export default function ActaPreviewClient({ acta: serializableActa }: ActaPreviewClientProps) {
  const acta: ActaData = {
    ...serializableActa,
    fechaCreacion: serializableActa.fechaCreacion ? new Date(serializableActa.fechaCreacion) : undefined,
    fechaMantenimiento: serializableActa.fechaMantenimiento ? new Date(serializableActa.fechaMantenimiento) : undefined,
  };
  
  return <ActaPreviewDynamic acta={acta} />;
}
