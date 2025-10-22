
"use client";

import type { ActaData } from '@/lib/schema';
import { MantenimientoPreview } from './acta/mantenimiento-preview';

interface ActaPreviewProps {
  acta: ActaData & { id: string };
}

export function ActaPreview({ acta }: ActaPreviewProps) {
  return (
    <div className="bg-background p-4 sm:p-6 md:p-8">
        <MantenimientoPreview acta={acta} />
    </div>
  );
}
