
import { getActa, findPersonalByCedula } from '@/lib/actions';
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

  // Find user email for notification
  const personalInfo = acta.cedula ? await findPersonalByCedula(acta.cedula) : null;
  const userEmail = personalInfo?.correo;

  const mailtoLink = userEmail
    ? `mailto:${userEmail}?subject=Confirmación de Mantenimiento de Equipo - Acta ${acta.consecutivo}&body=Hola ${acta.nombreUsuario},%0D%0A%0D%0ASe ha completado el mantenimiento preventivo de tu equipo.%0D%0APuedes ver los detalles en el acta adjunta (si aplica).%0D%0A%0D%0AGracias,%0D%0AEquipo de Soporte TI.`
    : '';

  return (
    <div className="space-y-4">
        <div className="flex justify-between items-center print-hide mb-4">
            <h1 className="text-2xl font-bold">Detalle de Acta: {acta.consecutivo}</h1>
            <div className="flex flex-wrap gap-2 justify-end">
                {userEmail && (
                  <Button asChild variant="secondary">
                    <a href={mailtoLink} target="_blank" rel="noopener noreferrer">
                      <Mail className="mr-2 h-4 w-4" />
                      Notificar al Usuario
                    </a>
                  </Button>
                )}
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
        
        <ActaPreview acta={serializableActa} />

    </div>
  );
}
