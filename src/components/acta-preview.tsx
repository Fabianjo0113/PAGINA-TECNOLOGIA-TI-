"use client";

import type { ActaData } from '@/lib/schema';
import { ActaForm } from './acta-form';

interface ActaPreviewProps {
  acta: ActaData & { id: string };
}

export function ActaPreview({ acta }: ActaPreviewProps) {
  // Convert dates back to Date objects if they are strings
  const actaWithDates = {
      ...acta,
      fechaCreacion: acta.fechaCreacion ? new Date(acta.fechaCreacion) : undefined,
      fechaMantenimiento: acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento) : undefined,
  };

  return (
    <div className="bg-background p-4 sm:p-6 md:p-8">
        <ActaForm initialData={actaWithDates} readOnly={true} />
    </div>
  );
}
