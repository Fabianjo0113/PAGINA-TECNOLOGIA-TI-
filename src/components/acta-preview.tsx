"use client";

import type { ActaData } from '@/lib/schema';
import { MantenimientoPreview } from './acta/mantenimiento-preview';

interface ActaPreviewProps {
  acta: ActaData & { id: string };
}

export function ActaPreview({ acta }: ActaPreviewProps) {
  // We pass the acta data to the MantenimientoPreview component
  // In a real scenario, you might have different preview components
  // based on the acta.type or other properties.
  // For now, we only have one type of preview.
  return (
    <div className="bg-background p-4 sm:p-6 md:p-8">
        <MantenimientoPreview />
    </div>
  );
}
