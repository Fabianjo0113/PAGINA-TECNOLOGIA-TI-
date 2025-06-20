
"use client";

import React, { useState, useEffect } from 'react';
import { EntregaRetiroForm } from '@/components/entrega-retiro-form';
import { type EntregaRetiroActaData } from '@/lib/schema';
import { saveEntregaRetiroActa } from '@/app/actions'; // Placeholder, will be created
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { auth } from '@/lib/firebase';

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
    // const result = await saveEntregaRetiroActa(data); // Uncomment when action is implemented
    // Mock result for now
    const result = { id: undefined, error: "La función 'saveEntregaRetiroActa' aún no está implementada completamente para guardar en base de datos.", consecutivoPlaceholder: "PENDIENTE" };
    console.log("Simulated save result:", result);
    
    setIsLoading(false);

    if (result.id) {
      toast({
        title: "Acta de Entrega/Retiro Guardada",
        description: `El acta ha sido guardada con ID: ${result.id}. Consecutivo: ${data.consecutivo || result.consecutivoPlaceholder || 'N/A'}`,
      });
      // router.push(`/entrega-retiro-equipos/${result.id}`); // For future preview page
      router.push('/'); // Or back to main menu
    } else {
      toast({
        title: "Información (Maqueta)",
        description: result.error || "Esta es una maqueta. La funcionalidad de guardado real no está implementada.",
        variant: result.id ? "default" : "default", // default for info, destructive for real errors
      });
      if ((result as any).issues) {
        console.error("Validation Issues:", (result as any).issues);
      }
      if (result.error) {
        console.error("Detailed error from saveEntregaRetiroActa (simulated):", result.error);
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
    <div>
      <div className="container mx-auto py-6 px-4">
         <Button variant="outline" asChild className="mb-6">
          <Link href="/">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Menú Principal
          </Link>
        </Button>
      </div>
      <EntregaRetiroForm onSubmit={handleSubmit} isLoading={isLoading} />
    </div>
  );
}
