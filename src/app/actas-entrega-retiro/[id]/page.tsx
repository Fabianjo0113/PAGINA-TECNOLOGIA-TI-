
import { getEntregaRetiroActa } from '@/app/actions';
import { notFound } from 'next/navigation';
import DynamicEntregaRetiroPreviewLoader from '@/components/dynamic-entrega-retiro-preview-loader';
import type { EntregaRetiroActaData } from '@/lib/schema';

interface ActaEntregaRetiroPreviewPageProps {
  params: {
    id: string;
  };
}

export default async function ActaEntregaRetiroPreviewPage({ params }: ActaEntregaRetiroPreviewPageProps) {
  const acta = await getEntregaRetiroActa(params.id);

  if (!acta) {
    notFound();
  }
  
  // The `fechaCreacion` field is a Date object, which is not serializable.
  // We must convert it to a primitive type (like an ISO string) before passing
  // it to the client-side `DynamicEntregaRetiroPreviewLoader`.
  const serializableActa = {
    ...acta,
    fechaCreacion: acta.fechaCreacion ? new Date(acta.fechaCreacion).toISOString() : undefined,
  };

  return (
    <DynamicEntregaRetiroPreviewLoader acta={serializableActa as EntregaRetiroActaData & { id: string }} />
  );
}
