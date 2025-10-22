
"use client";

import React, { useState, useEffect } from 'react';
import { EntregaRetiroForm } from '@/components/entrega-retiro-form';
import { type EntregaRetiroActaData } from '@/lib/schema';
import { saveEntregaRetiroActa } from '@/app/actions';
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
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Acta de Entrega y Retiro</h1>
        <p className="text-muted-foreground">Registra la entrega o el retiro de equipos tecnológicos.</p>
      </header>
      <EntregaRetiroForm onSubmit={handleSubmit} isLoading={isLoading} />
    </div>
  );
}
