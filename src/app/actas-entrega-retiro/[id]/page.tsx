
import { getEntregaRetiroActa } from '@/lib/actions';
import { notFound } from 'next/navigation';
import DynamicEntregaRetiroPreviewLoader from '@/components/dynamic-entrega-retiro-preview-loader';
import type { EntregaRetiroActaData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Pencil } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";


interface ActaEntregaRetiroPreviewPageProps {
  params: {
    id: string;
  };
}

export default async function ActaEntregaRetiroPreviewPage({ params }: ActaEntregaRetiroPreviewPageProps) {
  const acta = await getEntregaRetiroActa(params.id);

  if (!acta) {
    notFound();
  }
  
  // The `fechaCreacion` field is a Date object, which is not serializable.
  // We must convert it to a primitive type (like an ISO string) before passing
  // it to the client-side `DynamicEntregaRetiroPreviewLoader`.
  const serializableActa = {
    ...acta,
    fechaCreacion: acta.fechaCreacion ? new Date(acta.fechaCreacion).toISOString() : undefined,
  };

  return (
    <div className="space-y-6">
       <Card className="print-hide">
        <CardHeader>
          <CardTitle>Detalle del Acta: {acta.consecutivo}</CardTitle>
          <CardDescription>
            Visualiza, descarga o edita la información del acta de entrega/retiro.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
              <Link href={`/actas-entrega-retiro/${acta.id}/edit`}>
                  <Pencil className="mr-2 h-4 w-4" /> Editar Acta
              </Link>
          </Button>
        </CardContent>
      </Card>
      <DynamicEntregaRetiroPreviewLoader acta={serializableActa as EntregaRetiroActaData & { id: string }} />
    </div>
  );
}
