
"use client";

import dynamic from 'next/dynamic';
import type { ActaData } from '@/lib/schema';
import ActaPreviewLoading from '@/app/actas/[id]/loading';

// Dynamically import ActaPreviewClient with SSR disabled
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

// This component is now just a wrapper to safely render the preview on the client side
export default function ActaPreviewClient({ acta: serializableActa }: ActaPreviewClientProps) {
  // Convert ISO strings back to Date objects for the preview component
  const acta: ActaData = {
    ...serializableActa,
    fechaCreacion: serializableActa.fechaCreacion ? new Date(serializableActa.fechaCreacion) : undefined,
    fechaMantenimiento: serializableActa.fechaMantenimiento ? new Date(serializableActa.fechaMantenimiento) : undefined,
  };
  
  return <ActaPreviewDynamic acta={acta} />;
}
