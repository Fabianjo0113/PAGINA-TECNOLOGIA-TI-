"use client";

import React, { useState, useEffect } from 'react';
import { getEntregaRetiroActa, updateEntregaRetiroActa } from '@/lib/actions';
import { EntregaRetiroForm } from '@/components/entrega-retiro-form';
import type { EntregaRetiroActaData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";
import { useRouter, notFound, useParams } from 'next/navigation';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function EditEntregaRetiroActaPage() {
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [isLoading, setIsLoading] = useState(false);
  const [initialData, setInitialData] = useState<(EntregaRetiroActaData & { id: string }) | null>(null);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    async function fetchActa() {
      if (!id) return;
      const acta = await getEntregaRetiroActa(id);
      if (!acta) {
        notFound();
      } else {
        setInitialData(acta);
      }
      setLoadingData(false);
    }
    fetchActa();
  }, [id]);

  const handleSubmit = async (data: EntregaRetiroActaData) => {
    setIsLoading(true);
    const result = await updateEntregaRetiroActa(id, data);
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Acta Actualizada",
        description: `El acta ${initialData?.consecutivo || id} ha sido actualizada correctamente.`,
      });
      router.push(`/actas-entrega-retiro/${id}`);
    } else {
      toast({
        title: "Error al Actualizar",
        description: result.error || "No se pudo actualizar el acta.",
        variant: "destructive",
      });
    }
  };
  
  if (loadingData || !initialData) {
      return (
          <div className="flex items-center justify-center min-h-screen bg-background">
              <Loader2 className="h-10 w-10 animate-spin text-primary" />
          </div>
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
        style={{ backgroundImage: "url('https://i.ibb.co/sJRX9CtC/descarga-12.png')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-black/20 z-0" />
        <div className="relative z-10 text-center">
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
               Editar Acta de Entrega/Retiro: {initialData?.consecutivo}
            </h1>
        </div>
      </header>
      <EntregaRetiroForm 
        onSubmit={handleSubmit} 
        isLoading={isLoading} 
        initialData={initialData}
        isEditing={true}
      />
    </div>
  );
}
