
"use client";

import dynamic from 'next/dynamic';
import type { ActaData } from '@/lib/schema';
import { Skeleton } from './ui/skeleton';

// The MantenimientoPreview component is large and has dependencies that might not be SSR-friendly.
// By loading it dynamically, we ensure it only renders on the client-side.
const MantenimientoPreviewDynamic = dynamic(() =>
  import('@/components/acta/mantenimiento-preview').then((mod) => mod.MantenimientoPreview),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[297mm] w-[210mm] mx-auto" />, // A skeleton loader for better UX
  }
);

interface DynamicMantenimientoPreviewLoaderProps {
  acta: ActaData;
}

export default function DynamicMantenimientoPreviewLoader({ acta }: DynamicMantenimientoPreviewLoaderProps) {
  // The acta data is already fetched on the server and passed as a prop.
  // We can pass it directly to the client component.
  return <MantenimientoPreviewDynamic acta={acta} />;
}
