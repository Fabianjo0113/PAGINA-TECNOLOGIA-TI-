
"use client";

import React, { useState } from 'react';
import { ActaForm } from '@/components/acta-form';
import { type ActaData } from '@/lib/schema';
import { saveActa } from '@/app/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';

export default function CreateActaPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (data: ActaData) => {
    setIsLoading(true);
    const result = await saveActa(data);
    setIsLoading(false);

    if (result.id) {
      toast({
        title: "Acta Guardada",
        description: `El acta ha sido guardada con ID: ${result.id}`,
      });
      router.push(`/actas/${result.id}`); // Navigate to the preview page
    } else {
      toast({
        title: "Error al Guardar",
        description: result.error || "No se pudo guardar el acta.",
        variant: "destructive",
      });
      if (result.issues) {
        console.error("Validation Issues:", result.issues);
        // Optionally display validation issues in more detail
      }
    }
  };

  return <ActaForm onSubmit={handleSubmit} isLoading={isLoading} />;
}
