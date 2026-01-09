

import { getPrestamoEquipo } from '@/lib/actions';
import { notFound } from 'next/navigation';
import type { PrestamoEquipoData } from '@/lib/schema';
import { PrestamoDetailHeader } from '@/components/prestamo-detail-header';
import { PrestamoPreview } from '@/components/prestamo-preview';
import { AppShell } from '@/components/app-shell';

interface PrestamoDetailPageProps {
  params: {
    id: string;
  };
}

function PrestamoDetailPageContent({ prestamo }: { prestamo: PrestamoEquipoData & { id: string } }) {
  return (
    <div className="space-y-6">
      <PrestamoDetailHeader prestamo={prestamo} />
      
      <div className="print-only">
        <PrestamoPreview data={prestamo} />
      </div>
      <div className="no-print">
         <PrestamoPreview data={prestamo} />
      </div>
    </div>
  );
}

export default async function PrestamoDetailPage({ params }: PrestamoDetailPageProps) {
  const prestamo = await getPrestamoEquipo(params.id);

  if (!prestamo) {
    notFound();
  }

  const serializablePrestamo = prestamo as unknown as PrestamoEquipoData & { id: string };

  return (
    <AppShell>
      <PrestamoDetailPageContent prestamo={serializablePrestamo} />
    </AppShell>
  );
}
