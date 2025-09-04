
"use client";

import { useState, useRef } from 'react';
import { ViaticosForm } from '@/components/viaticos-form';
import type { ViaticosData } from '@/lib/schema';
import { saveViatico } from '@/app/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';

export default function ViaticosPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleFinalSubmit = async (data: ViaticosData) => {
    setIsLoading(true);
    const result = await saveViatico(data);
    
    if (result.id && result.consecutivoPlaceholder) {
      toast({
        title: "Viático Guardado",
        description: `El viático ha sido guardado con consecutivo: ${result.consecutivoPlaceholder}.`,
      });
      router.push(`/financiera/viaticos/${result.id}`);
    } else {
      toast({
        title: "Error al Guardar",
        description: result.error || "No se pudo guardar el viático.",
        variant: "destructive",
      });
    }
     setIsLoading(false);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Nueva Solicitud de Viáticos</h1>
      <p className="text-muted-foreground">
        Sigue los pasos para completar tu solicitud. El formulario validará los campos antes de guardar.
      </p>
      <ViaticosForm 
        onSubmit={handleFinalSubmit} 
        isLoading={isLoading} 
      />
    </div>
  );
}
