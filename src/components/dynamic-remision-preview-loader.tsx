"use client";

import dynamic from 'next/dynamic';
import type { RemisionData } from '@/lib/schema';
import RemisionesLoading from '@/app/remisiones/[id]/loading';

const RemisionPreviewClientDynamic = dynamic(() => import('@/components/remision-preview-client'), {
  ssr: false,
  loading: () => <RemisionesLoading />,
});

interface DynamicRemisionPreviewLoaderProps {
  remision: RemisionData & { id: string };
}

export default function DynamicRemisionPreviewLoader({ remision }: DynamicRemisionPreviewLoaderProps) {
  return <RemisionPreviewClientDynamic remision={remision} />;
}
