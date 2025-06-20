
"use client";

import dynamic from 'next/dynamic';
import type { EntregaRetiroActaData } from '@/lib/schema';
import ActaEntregaRetiroPreviewLoading from '@/app/actas-entrega-retiro/[id]/loading';

const EntregaRetiroActaPreviewClientDynamic = dynamic(() => import('@/components/entrega-retiro-acta-preview-client'), {
  ssr: false,
  loading: () => <ActaEntregaRetiroPreviewLoading />,
});

interface DynamicEntregaRetiroPreviewLoaderProps {
  acta: EntregaRetiroActaData & { id: string };
}

export default function DynamicEntregaRetiroPreviewLoader({ acta }: DynamicEntregaRetiroPreviewLoaderProps) {
  return <EntregaRetiroActaPreviewClientDynamic acta={acta} />;
}
