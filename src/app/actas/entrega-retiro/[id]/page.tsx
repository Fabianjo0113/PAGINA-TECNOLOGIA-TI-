

import { getEntregaRetiroActa } from '@/lib/actions/actas-entrega-retiro';
import { notFound } from 'next/navigation';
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
import { EntregaRetiroPreview } from '@/components/entrega-retiro-preview';
import DynamicEntregaRetiroPreviewLoader from '@/components/dynamic-entrega-retiro-preview-loader';
import { AppShell } from '@/components/app-shell';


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
  
  const serializableActa = {
    ...acta,
    fechaCreacion: acta.fechaCreacion ? new Date(acta.fechaCreacion).toISOString() : undefined,
  };

  return (
    <AppShell>
        <div className="space-y-6">
        <Card className="print-hide">
            <CardHeader>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                <CardTitle>Detalle del Acta: {acta.consecutivo}</CardTitle>
                <CardDescription>
                    Visualiza, descarga o edita la información del acta de entrega/retiro.
                </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                    <Button asChild variant="outline">
                    <Link href={`/actas/entrega-retiro/${acta.id}/edit`}>
                        <Pencil className="mr-2 h-4 w-4" /> Editar Acta
                    </Link>
                    </Button>
                    <DynamicEntregaRetiroPreviewLoader acta={serializableActa as EntregaRetiroActaData & { id: string }} />
                </div>
            </div>
            </CardHeader>
        </Card>
        <div id={`entrega-retiro-${acta.id}`}>
            <EntregaRetiroPreview data={serializableActa as EntregaRetiroActaData & { id: string }} />
        </div>
        </div>
    </AppShell>
  );
}
