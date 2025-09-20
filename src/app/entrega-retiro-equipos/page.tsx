
"use client";

import React, { useState, useEffect } from 'react';
import { EntregaRetiroForm } from '@/components/entrega-retiro-form';
import { type EntregaRetiroActaData } from '@/lib/schema';
import { saveEntregaRetiroActa } from '@/lib/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import { auth } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function CreateEntregaRetiroActaPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleSubmit = async (data: EntregaRetiroActaData) => {
    console.log("Attempting to save Entrega/Retiro Acta. Data:", data);

    if (!auth.currentUser) {
      console.error("User is not authenticated. Aborting saveEntregaRetiroActa call.");
      toast({
        title: "Error de Autenticación",
        description: "No estás autenticado o tu sesión ha expirado. Por favor, inicia sesión de nuevo e inténtalo otra vez.",
        variant: "destructive",
      });
      setIsLoading(false);
      return; 
    }
    
    setIsLoading(true);
    const result = await saveEntregaRetiroActa(data);
    setIsLoading(false);

    if (result.id) {
      toast({
        title: "Acta de Entrega/Retiro Guardada",
        description: `El acta ha sido guardada con ID: ${result.id}. Consecutivo: ${result.consecutivoPlaceholder || 'N/A'}`,
      });
      router.push('/'); // Redirect to main menu after successful save
    } else {
      toast({
        title: "Error al Guardar Acta de Entrega/Retiro",
        description: result.error || "No se pudo guardar el acta de entrega/retiro.",
        variant: "destructive",
      });
      if (result.issues) {
        console.error("Validation Issues for Entrega/Retiro Acta:", result.issues);
      }
      if (result.error) {
        console.error("Detailed error from saveEntregaRetiroActa:", result.error);
      }
    }
  };

  if (!isMounted) {
    // Basic loading skeleton, can be replaced by a dedicated loading component
    return (
      <div className="min-h-screen bg-background p-4 md:p-8 flex justify-center">
        <div className="w-full max-w-5xl space-y-6">
          <Skeleton className="h-12 w-1/4 mb-6 rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-48 w-full rounded-lg" />
          <Skeleton className="h-[700px] w-full rounded-lg" />
          <Skeleton className="h-12 w-1/3 mx-auto rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
        <Button asChild variant="outline" className="mb-4">
            <Link href="/actas-entrega-retiro">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Volver al listado
            </Link>
        </Button>
      <header
        className="relative w-full h-52 bg-cover bg-center rounded-lg overflow-hidden flex flex-col justify-center items-center text-white"
        style={{ backgroundImage: "url('https://i.ibb.co/sJRX9CtC/descarga-12.png')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-black/20 z-0" />
        <div className="relative z-10 text-center">
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
               Acta de Entrega y Retiro
            </h1>
        </div>
      </header>
      <EntregaRetiroForm onSubmit={handleSubmit} isLoading={isLoading} />
    </div>
  );
}
