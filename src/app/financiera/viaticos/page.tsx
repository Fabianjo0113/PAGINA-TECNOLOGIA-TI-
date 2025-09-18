"use client";

import { useState, useRef } from 'react';
import { ViaticosForm } from '@/components/viaticos-form';
import type { ViaticosData } from '@/lib/schema';
import { saveViatico } from '@/lib/actions';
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
      <header
        className="relative w-full h-52 bg-cover bg-center rounded-lg overflow-hidden flex flex-col justify-center items-center text-white"
        style={{ backgroundImage: "url('https://i.ibb.co/ZRdhRNcr/descarga-31.png')" }}
        data-ai-hint="financial chart"
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-black/20 z-0" />
        <div className="relative z-10 text-center">
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
               Nueva Solicitud de Viáticos
            </h1>
            <p className="text-muted-foreground mt-2 text-white/90">
                Sigue los pasos para completar tu solicitud.
            </p>
        </div>
      </header>
      <ViaticosForm 
        onSubmit={handleFinalSubmit} 
        isLoading={isLoading} 
      />
    </div>
  );
}
