
import { getActa } from '@/lib/actions';
import { notFound } from 'next/navigation';
import type { ActaData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Pencil, FileQuestion } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import DynamicActaPreviewLoader from '@/components/dynamic-acta-preview-loader';


interface ActaPreviewPageProps {
  params: {
    id: string;
  };
}

export default async function ActaPreviewPage({ params }: ActaPreviewPageProps) {
  const actaResult = await getActa(params.id);

  if (!actaResult) {
    notFound();
  }
  
  // The data is now serializable because getActa converts Dates to ISO strings
  const serializableActa = actaResult as unknown as ActaData & { id: string };

  return (
    <div className="space-y-6">
      <Card className="print-hide">
        <CardHeader>
          <CardTitle>Detalle del Acta: {serializableActa.consecutivo}</CardTitle>
          <CardDescription>
            Aquí puedes visualizar, descargar o editar la información del acta de mantenimiento.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col sm:flex-row gap-2">
            <Button asChild>
                <Link href={`/actas/${serializableActa.id}/edit`}>
                    <Pencil className="mr-2 h-4 w-4" /> Editar para Crear Nueva Acta
                </Link>
            </Button>
             <Button asChild variant="outline">
                <Link href={`/encuesta/mantenimiento/${serializableActa.id}`}>
                    <FileQuestion className="mr-2 h-4 w-4" /> Llenar Encuesta de Satisfacción
                </Link>
            </Button>
        </CardContent>
      </Card>

      <DynamicActaPreviewLoader acta={serializableActa} />
    </div>
  );
}
