
"use client";

import type { EntregaRetiroActaData } from '@/lib/schema';
import { EntregaRetiroForm } from '@/components/entrega-retiro-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
// PDF Download functionality can be added later if needed, similar to ActaPreviewClient.
// For now, it will just display the form in read-only mode.

interface EntregaRetiroActaPreviewClientProps {
  acta: EntregaRetiroActaData & { id: string };
}

export default function EntregaRetiroActaPreviewClient({ acta }: EntregaRetiroActaPreviewClientProps) {
  // Convert date string from Firestore back to a format suitable for date input if needed,
  // or ensure the form handles it. For read-only, string display is fine.
  // const initialDataWithDateConversion = {
  //   ...acta,
  //   fecha: acta.fecha ? new Date(acta.fecha).toISOString().split('T')[0] : '', // Example if storing as ISO string and need to reformat for <input type="date">
  // };

  return (
    <div className="entrega-retiro-acta-preview-container">
      <div className="container mx-auto py-6 px-4 print-hide">
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mb-6">
          <Button variant="outline" asChild>
            <Link href="/actas-entrega-retiro">
              <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Listado
            </Link>
          </Button>
          {/* Placeholder for future PDF download button */}
          {/* <Button onClick={handleDownloadPdf} disabled={isDownloadingPdf}> ... </Button> */}
        </div>
      </div>
      <EntregaRetiroForm initialData={acta} readOnly={true} />
    </div>
  );
}
