

"use client";

import dynamic from 'next/dynamic';
import type { ActaData } from '@/lib/schema';
import ActaPreviewLoading from '@/app/actas/[id]/loading';

// Dynamically import ActaPreviewClient with SSR disabled
const ActaPreviewClientDynamic = dynamic(() => import('@/components/acta-preview-client'), {
  ssr: false,
  loading: () => <ActaPreviewLoading />,
});

interface DynamicActaPreviewLoaderProps {
  acta: ActaData & { id: string };
}

export default function DynamicActaPreviewLoader({ acta }: DynamicActaPreviewLoaderProps) {
  return <ActaPreviewClientDynamic acta={acta} />;
}
