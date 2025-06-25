import { getRemision } from '@/app/actions';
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

  const remisionDataWithDefaults = {
    ...remision,
    elementos: remision.elementos && remision.elementos.length > 0 ? remision.elementos : [{ serial: '', cantidad: 1, descripcion: 'N/A' }],
  };

  return (
    <DynamicRemisionPreviewLoader remision={remisionDataWithDefaults as RemisionData & { id: string }} />
  );
}
