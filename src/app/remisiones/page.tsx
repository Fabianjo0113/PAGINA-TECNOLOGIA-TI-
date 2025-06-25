
"use client";

import React, { useState } from 'react';
import { RemisionForm } from '@/components/remision-form';
import type { RemisionData } from '@/lib/schema';
import { saveRemision } from '@/app/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';

export default function CreateRemisionPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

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

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">Generar Nueva Remisión</h1>
      <RemisionForm onSubmit={handleSubmit} isLoading={isLoading} />
    </div>
  );
}
