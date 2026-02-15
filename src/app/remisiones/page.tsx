"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { RemisionForm } from '@/components/remision-form';
import type { RemisionData } from '@/lib/schema';
import { saveRemision } from '@/lib/actions/remisiones';
import { useToast } from "@/hooks/use-toast";
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import RemisionesLoading from './loading';
import { PageHeader } from '@/components/page-header';
import { AppShell } from '@/components/app-shell';

function CreateRemisionPageContent() {
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  const [initialData, setInitialData] = useState<Partial<RemisionData> | null>(null);
  const [isDataLoading, setIsDataLoading] = useState(true);

  useEffect(() => {
    const origen = searchParams.get('origen');
    const destino = searchParams.get('destino');
    const elementosString = searchParams.get('elementos');
    const observaciones = searchParams.get('observaciones');
    const entregaNombre = searchParams.get('entregaNombre');
    const entregaCC = searchParams.get('entregaCC');
    
    if (destino && elementosString) {
        try {
            const elementos = JSON.parse(elementosString);
            const prefilledData: Partial<RemisionData> = {
                origen: origen || 'Bodega Principal',
                destino: destino,
                elementos: elementos,
                observaciones: observaciones || '',
                entregaNombre: entregaNombre || '',
                entregaCC: entregaCC || '',
                tiposItems: { equipos: true, otros: true }
            };
            setInitialData(prefilledData);
        } catch (e) {
            console.error("Failed to parse remision data from URL", e);
        }
    }
    setIsDataLoading(false);
  }, [searchParams]);

  const handleSubmit = async (data: RemisionData) => {
    setIsLoading(true);
    const result = await saveRemision(data);
    setIsLoading(false);

    if (result.id) {
      toast({
        title: "Remisión Guardada",
        description: `La remisión ha sido guardada con consecutivo: ${result.consecutivoPlaceholder || 'N/A'}`,
      });
      router.push(`/remisiones/historial`);
    } else {
      toast({
        title: "Error al Guardar",
        description: result.error || "No se pudo guardar la remisión.",
        variant: "destructive",
      });
      if (result.issues) {
        console.error("Validation Issues:", result.issues);
      }
       if (result.error) {
        console.error("Detailed error from saveRemision:", result.error);
      }
    }
  };

  if (isDataLoading) {
    return <RemisionesLoading />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Crear Remisión"
        description={initialData ? 'Revisa y confirma la información de la remisión generada por la devolución.' : 'Completa la información para registrar un nuevo envío.'}
      />
      <RemisionForm onSubmit={handleSubmit} isLoading={isLoading} initialData={initialData || undefined} />
    </div>
  );
}

export default function CreateRemisionPage() {
    return (
        <AppShell>
            <Suspense fallback={<RemisionesLoading />}>
                <CreateRemisionPageContent />
            </Suspense>
        </AppShell>
    )
}
