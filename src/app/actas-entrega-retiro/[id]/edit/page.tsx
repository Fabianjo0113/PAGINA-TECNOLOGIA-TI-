
"use client";

import React, { useState, useEffect } from 'react';
import { getEntregaRetiroActa, updateEntregaRetiroActa } from '@/app/actions';
import { EntregaRetiroForm } from '@/components/entrega-retiro-form';
import type { EntregaRetiroActaData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";
import { useRouter, notFound } from 'next/navigation';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

interface EditPageProps {
  params: {
    id: string;
  };
}

export default function EditEntregaRetiroActaPage({ params }: EditPageProps) {
  const { toast } = useToast();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [initialData, setInitialData] = useState<(EntregaRetiroActaData & { id: string }) | null>(null);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    async function fetchActa() {
      const acta = await getEntregaRetiroActa(params.id);
      if (!acta) {
        notFound();
      } else {
        setInitialData(acta);
      }
      setLoadingData(false);
    }
    fetchActa();
  }, [params.id]);

  const handleSubmit = async (data: EntregaRetiroActaData) => {
    setIsLoading(true);
    const result = await updateEntregaRetiroActa(params.id, data);
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Acta Actualizada",
        description: `El acta ${initialData?.consecutivo || params.id} ha sido actualizada correctamente.`,
      });
      router.push(`/actas-entrega-retiro/${params.id}`);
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
    <div>
      <div className="container mx-auto py-6 px-4">
         <Button variant="outline" asChild className="mb-6">
          <Link href="/actas-entrega-retiro">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Listado
          </Link>
        </Button>
        <h1 className="text-2xl font-bold mb-4">Editar Acta de Entrega/Retiro: {initialData?.consecutivo}</h1>
      </div>
      <EntregaRetiroForm 
        onSubmit={handleSubmit} 
        isLoading={isLoading} 
        initialData={initialData}
        isEditing={true}
      />
    </div>
  );
}
