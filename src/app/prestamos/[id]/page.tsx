
import { getPrestamoEquipo } from '@/lib/actions';
import { notFound } from 'next/navigation';
import type { PrestamoEquipoData } from '@/lib/schema';
import { PrestamoDetailHeader } from '@/components/prestamo-detail-header';
import { PrestamoPreview } from '@/components/prestamo-preview';

interface PrestamoDetailPageProps {
  params: {
    id: string;
  };
}

export default async function PrestamoDetailPage({ params }: PrestamoDetailPageProps) {
  const prestamo = await getPrestamoEquipo(params.id);

  if (!prestamo) {
    notFound();
  }

  // No more serialization needed here, as it's done in the action
  const serializablePrestamo = prestamo as unknown as PrestamoEquipoData & { id: string };

  return (
    <div className="space-y-6">
      <PrestamoDetailHeader prestamo={serializablePrestamo} />
      
      <div className="print-only">
        <PrestamoPreview data={serializablePrestamo} />
      </div>
      <div className="no-print">
         <PrestamoPreview data={serializablePrestamo} />
      </div>
    </div>
  );
}
