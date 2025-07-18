"use client";

import { useState, useEffect } from 'react';
import { getRemision } from '@/app/actions'; // We'll need a way to get and update remisiones
import { RemisionForm } from '@/components/remision-form';
import type { RemisionData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";
import { useRouter, notFound, useParams } from 'next/navigation';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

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
    // This part is a placeholder as `updateRemision` is not defined yet.
    // In a real implementation, you would call an action to update the data.
    console.log("Submitting updated remision data:", data);
    toast({
      title: "Función no implementada",
      description: "La actualización de remisiones aún no está disponible.",
    });
    // Example of what it would look like:
    /*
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
    */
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
          <Link href="/remisiones/historial">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Historial
          </Link>
        </Button>
        <h1 className="text-2xl font-bold mb-4">Editar Remisión: {initialData?.consecutivo}</h1>
      </div>
      <RemisionForm 
        onSubmit={handleSubmit} 
        isLoading={isLoading} 
        initialData={initialData}
      />
    </div>
  );
}
