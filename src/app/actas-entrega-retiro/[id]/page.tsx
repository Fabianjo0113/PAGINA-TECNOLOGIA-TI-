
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
  
  return (
    <DynamicEntregaRetiroPreviewLoader acta={acta as EntregaRetiroActaData & { id: string }} />
  );
}
