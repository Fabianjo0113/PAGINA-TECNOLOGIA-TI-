
import { getActa } from '@/lib/actions/actas';
import { notFound } from 'next/navigation';
import type { ActaData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Edit, Eye, Download, Pencil, Mail } from 'lucide-react';
import Link from 'next/link';
import { ActaPreview } from '@/components/acta-preview';
import DynamicMantenimientoPreviewLoader from '@/components/dynamic-mantenimiento-preview-loader';


interface ActaPageProps {
  params: {
    id: string;
  };
}

export default async function ActaPage({ params }: ActaPageProps) {
  const acta = await getActa(params.id);

  if (!acta) {
    notFound();
  }
  
  const serializableActa = acta as unknown as ActaData & { id: string };
  const isDraft = acta.status === 'Borrador';

  return (
    <div className="space-y-4">
        <div className="flex justify-between items-center print-hide mb-4">
            <h1 className="text-2xl font-bold">Detalle de Acta: {acta.consecutivo}</h1>
            <div className="flex flex-wrap gap-2 justify-end">
                <Button asChild variant="secondary">
                    <Link href={`/actas/notificacion/${acta.id}`} target="_blank">
                      <Mail className="mr-2 h-4 w-4" />
                      Notificar al Usuario
                    </Link>
                  </Button>
                 <Button asChild>
                    <Link href={`/actas/${acta.id}/preview`}>
                        <Eye className="mr-2 h-4 w-4" />
                        Abrir Vista de Impresión
                    </Link>
                </Button>
                <DynamicMantenimientoPreviewLoader acta={serializableActa} />
                <Button asChild variant="outline">
                    <Link href={`/crear-acta?inventarioId=${acta.id}`}>
                        <Edit className="mr-2 h-4 w-4" />
                        Crear Nueva Acta Basada en Ésta
                    </Link>
                </Button>
                 {isDraft && (
                  <Button asChild>
                    <Link href={`/crear-acta?editId=${acta.id}`}>
                      <Pencil className="mr-2 h-4 w-4" />
                      Editar Borrador
                    </Link>
                  </Button>
                )}
            </div>
        </div>
        
        <div id={`acta-preview-${acta.id}`}>
          <ActaPreview acta={serializableActa} />
        </div>

    </div>
  );
}
