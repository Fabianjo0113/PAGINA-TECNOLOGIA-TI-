
import { getActa } from '@/lib/actions/actas';
import { notFound } from 'next/navigation';
import type { ActaData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { ActaPreview } from '@/components/acta-preview';

interface ActaPreviewPageProps {
  params: {
    id: string;
  };
}

export default async function ActaPreviewPage({ params }: ActaPreviewPageProps) {
  const acta = await getActa(params.id);

  if (!acta) {
    notFound();
  }
  
  // Data is now fetched with dates as ISO strings from the server action
  // The ActaPreview component will handle converting them to Date objects.
  const serializableActa = acta as unknown as ActaData & { id: string };

  return (
    <div className="bg-gray-100 p-4">
        <div className="container mx-auto print-hide mb-4">
            <Button asChild variant="outline">
                <Link href={`/actas/${acta.id}`}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Volver a Detalles
                </Link>
            </Button>
        </div>
        <ActaPreview acta={serializableActa} />
    </div>
  );
}
