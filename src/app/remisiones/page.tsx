
"use client";

import React, { useState } from 'react';
import { RemisionForm } from '@/components/remision-form';
import type { RemisionData } from '@/lib/schema';
import { saveRemision } from '@/lib/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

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
    <div className="space-y-6">
       <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Generar Nueva Remisión</h1>
        <p className="text-muted-foreground">Completa la información para registrar un nuevo envío.</p>
      </header>
      <RemisionForm onSubmit={handleSubmit} isLoading={isLoading} />
    </div>
  );
}
