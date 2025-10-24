
"use client";

import type { ActaData } from '@/lib/schema';
import { MantenimientoPreview } from './acta/mantenimiento-preview';

interface ActaPreviewProps {
  acta: ActaData;
}

export function ActaPreview({ acta }: ActaPreviewProps) {
  return (
    <div className="bg-gray-100 p-1 sm:p-2 md:p-4 space-y-4">
        <div id="acta-page-1">
            <MantenimientoPreview acta={acta} page="page1" />
        </div>
        <div id="acta-page-2">
            <MantenimientoPreview acta={acta} page="page2" />
        </div>
    </div>
  );
}
