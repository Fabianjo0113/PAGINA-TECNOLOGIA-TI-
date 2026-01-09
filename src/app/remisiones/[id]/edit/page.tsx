
"use client";

import { useState, useEffect } from 'react';
import { getRemision, updateRemision } from '@/lib/actions'; 
import { RemisionForm } from '@/components/remision-form';
import type { RemisionData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";
import { useRouter, notFound, useParams } from 'next/navigation';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import EditRemisionLoading from './loading';
import { AppShell } from '@/components/app-shell';

function EditRemisionPageComponent() {
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [isLoading, setIsLoading] = useState(false);
  const [initialData, setInitialData] = useState<(RemisionData & { id: string }) | null>(null);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    async function fetchRemision() {
      if (!id) return;
      const remision = await getRemision(id);
      if (!remision) {
        notFound();
      } else {
        setInitialData(remision);
      }
      setLoadingData(false);
    }
    fetchRemision();
  }, [id]);

  const handleSubmit = async (data: RemisionData) => {
    setIsLoading(true);
    // The ID from params must be passed to the update function.
    const result = await updateRemision(id, data);
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Remisión Actualizada",
        description: `La remisión ${initialData?.consecutivo || id} ha sido actualizada.`,
      });
      router.push(`/remisiones/historial`);
    } else {
      toast({
        title: "Error al Actualizar",
        description: result.error || "No se pudo actualizar la remisión.",
        variant: "destructive",
      });
    }
  };
  
  if (loadingData || !initialData) {
      return (
        <EditRemisionLoading />
      );
  }

  return (
    <div className="space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">
            Editar Remisión: {initialData?.consecutivo}
          </h1>
          <p className="text-muted-foreground">Modifica la información de la remisión.</p>
        </header>
      <RemisionForm 
        onSubmit={handleSubmit} 
        isLoading={isLoading}
        initialData={initialData}
      />
    </div>
  );
}

export default function EditRemisionPage() {
    return (
        <AppShell>
            <EditRemisionPageComponent />
        </AppShell>
    );
}
