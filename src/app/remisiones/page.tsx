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
        <Button asChild variant="outline" className="mb-4">
            <Link href="/remisiones/historial">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Volver al historial
            </Link>
        </Button>
       <header
        className="relative w-full h-52 bg-cover bg-center rounded-lg overflow-hidden flex flex-col justify-center items-center text-white"
        style={{ backgroundImage: "url('https://i.ibb.co/sJRX9CtC/descarga-12.png')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-black/20 z-0" />
        <div className="relative z-10 text-center">
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
               Generar Nueva Remisión
            </h1>
        </div>
      </header>
      <RemisionForm onSubmit={handleSubmit} isLoading={isLoading} />
    </div>
  );
}
