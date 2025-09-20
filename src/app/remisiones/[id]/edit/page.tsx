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

export default function EditRemisionPage() {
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
        <Button variant="outline" onClick={() => router.back()} className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver
        </Button>
        <header
            className="relative w-full h-52 bg-cover bg-center rounded-lg overflow-hidden flex flex-col justify-center items-center text-white"
            style={{ backgroundImage: "url('https://i.ibb.co/W4jRJGbW/descarga-28.png')" }}
            data-ai-hint="delivery truck"
        >
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-black/20 z-0" />
            <div className="relative z-10 text-center">
                <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
                Editar Remisión: {initialData?.consecutivo}
                </h1>
            </div>
        </header>
      <RemisionForm 
        onSubmit={handleSubmit} 
        isLoading={isLoading} 
        initialData={initialData}
      />
    </div>
  );
}
