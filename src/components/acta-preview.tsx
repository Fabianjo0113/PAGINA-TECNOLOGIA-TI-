
"use client";

import type { ActaData } from '@/lib/schema';
import { MantenimientoPreview } from './acta/mantenimiento-preview';

interface ActaPreviewProps {
  acta: ActaData;
}

export function ActaPreview({ acta }: ActaPreviewProps) {
  // Ensure that any date strings are converted to Date objects
  // This makes the component robust to receiving either type.
  const isValidDate = (date: any): date is string | number | Date => date && !isNaN(new Date(date).getTime());

  const actaWithDates = {
      ...acta,
      fechaCreacion: isValidDate(acta.fechaCreacion) ? new Date(acta.fechaCreacion) : undefined,
      fechaMantenimiento: isValidDate(acta.fechaMantenimiento) ? new Date(acta.fechaMantenimiento) : undefined,
  };
    
  return (
    <div className="bg-gray-100 p-1 sm:p-2 md:p-4 space-y-4 print-container">
        <MantenimientoPreview acta={actaWithDates} />
    </div>
  );
}
