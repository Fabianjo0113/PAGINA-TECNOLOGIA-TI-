
import { getRemision } from '@/app/actions';
import { notFound } from 'next/navigation';
import { RemisionForm } from '@/components/remision-form';
import type { RemisionData } from '@/lib/schema';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

interface RemisionPreviewPageProps {
  params: {
    id: string;
  };
}

export default async function RemisionPreviewPage({ params }: RemisionPreviewPageProps) {
  const remision = await getRemision(params.id);

  if (!remision) {
    notFound();
  }

  // Ensure 'elementos' is an array, providing a default if it's missing.
  const remisionDataWithDefaults = {
    ...remision,
    elementos: remision.elementos && remision.elementos.length > 0 ? remision.elementos : [{ serial: '', cantidad: 1, descripcion: 'N/A' }],
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mb-6">
        <Button variant="outline" asChild>
          <Link href="/remisiones/historial">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Historial
          </Link>
        </Button>
        <h1 className="text-xl md:text-2xl font-bold text-center sm:text-left">
          Detalle de Remisión: {remision.consecutivo}
        </h1>
      </div>
      <RemisionForm initialData={remisionDataWithDefaults as RemisionData & { id: string }} readOnly={true} />
    </div>
  );
}
