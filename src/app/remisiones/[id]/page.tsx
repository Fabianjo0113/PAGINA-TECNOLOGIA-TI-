
"use client";

import React, { useState, useEffect } from 'react';
import { getRemision, updateRemision } from '@/lib/actions/remisiones';
import { RemisionForm } from '@/components/remision-form';
import type { RemisionData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";
import { useRouter, notFound, useParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import DynamicRemisionPreviewLoader from '@/components/dynamic-remision-preview-loader';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { RemisionStatusActions } from '@/components/remision-status-actions';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { AppShell } from '@/components/app-shell';

function RemisionManagePageComponent() {
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [isLoading, setIsLoading] = useState(false);
  const [initialData, setInitialData] = useState<(RemisionData & { id: string }) | null>(null);
  const [loadingData, setLoadingData] = useState(true);

  const fetchAndSetData = async () => {
    if (!id) return;
    setLoadingData(true);
    const remision = await getRemision(id);
    if (!remision) {
      notFound();
    } else {
      setInitialData(remision);
    }
    setLoadingData(false);
  };
  
  useEffect(() => {
    fetchAndSetData();
  }, [id]);

  const handleSubmit = async (data: RemisionData) => {
    setIsLoading(true);
    const result = await updateRemision(id, {
      estado: 'Recibido',
      recibeNombre: data.recibeNombre,
      recibeCC: data.recibeCC,
      recibeFirma: data.recibeFirma,
      observaciones: data.observaciones,
    });
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Recepción Confirmada",
        description: `La remisión ${initialData?.consecutivo} ha sido marcada como 'Recibido'.`,
      });
      router.push(`/remisiones/historial`);
    } else {
      toast({
        title: "Error al Confirmar",
        description: result.error || "No se pudo confirmar la recepción.",
        variant: "destructive",
      });
    }
  };

  if (loadingData || !initialData) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  // If the remission is already received, show a read-only form.
  // Otherwise, show the form for the receiver to fill out.
  const isReadOnly = initialData.estado === 'Recibido';
  
  return (
    <div className="space-y-6">
        <div className="print-hide">
             <Button asChild variant="outline" className="mb-4">
                <Link href="/remisiones/historial">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Volver al historial
                </Link>
            </Button>
            <Card>
                <CardHeader>
                    <CardTitle>Gestionar Remisión: {initialData.consecutivo}</CardTitle>
                    <CardDescription>Confirma la recepción de los elementos o elimina la remisión si fue un error.</CardDescription>
                </CardHeader>
                <CardContent>
                    <RemisionStatusActions remisionId={id} onActionSuccess={fetchAndSetData} />
                    <div className="mt-4">
                        <DynamicRemisionPreviewLoader remision={initialData} />
                    </div>
                </CardContent>
            </Card>
        </div>

        <h2 className="text-xl font-bold mt-8">Formulario de Recepción</h2>
        <RemisionForm
          initialData={initialData}
          onSubmit={handleSubmit}
          isLoading={isLoading}
          readOnly={isReadOnly}
        />
    </div>
  );
}


export default function RemisionManagePage() {
    return (
        <AppShell>
            <RemisionManagePageComponent />
        </AppShell>
    );
}
