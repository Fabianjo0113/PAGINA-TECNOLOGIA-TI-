
import { getActa } from '@/lib/actions';
import { notFound } from 'next/navigation';
import DynamicActaPreviewLoader from '@/components/dynamic-acta-preview-loader';
import type { ActaData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Download, FileText, Pencil, FileQuestion } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"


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
  
  const serializableActa = {
    ...acta,
    fechaCreacion: acta.fechaCreacion ? new Date(acta.fechaCreacion).toISOString() : undefined,
    fechaMantenimiento: acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento).toISOString() : undefined,
  };

  return (
    <div className="space-y-6">
      <Card className="print-hide">
        <CardHeader>
          <CardTitle>Detalle del Acta: {acta.consecutivo}</CardTitle>
          <CardDescription>
            Aquí puedes visualizar, descargar o editar la información del acta de mantenimiento.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col sm:flex-row gap-2">
            <Button asChild>
                <Link href={`/actas/${acta.id}/edit`}>
                    <Pencil className="mr-2 h-4 w-4" /> Editar para Crear Nueva Acta
                </Link>
            </Button>
             <Button asChild variant="outline">
                <Link href={`/encuesta/mantenimiento/${acta.id}`}>
                    <FileQuestion className="mr-2 h-4 w-4" /> Llenar Encuesta de Satisfacción
                </Link>
            </Button>
        </CardContent>
      </Card>

      <DynamicActaPreviewLoader acta={serializableActa as ActaData & { id: string }} />
    </div>
  );
}

