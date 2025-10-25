
"use client";

import type { ActaData } from '@/lib/schema';
import { MantenimientoPreview } from './acta/mantenimiento-preview';

interface ActaPreviewProps {
  acta: ActaData;
}

export function ActaPreview({ acta }: ActaPreviewProps) {
  // Ensure that any date strings are converted to Date objects
  // This makes the component robust to receiving either type.
  const actaWithDates = {
      ...acta,
      fechaCreacion: acta.fechaCreacion ? new Date(acta.fechaCreacion) : undefined,
      fechaMantenimiento: acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento) : undefined,
  };
    
  return (
    <div className="bg-gray-100 p-1 sm:p-2 md:p-4 space-y-4">
        <MantenimientoPreview acta={actaWithDates} />
    </div>
  );
}
