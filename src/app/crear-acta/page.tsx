"use client";

import React, { useState, useEffect } from 'react';
import { ActaForm } from '@/components/acta-form';
import { type ActaData } from '@/lib/schema';
import { saveActa } from '@/app/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import { auth } from '@/lib/firebase'; // Import auth
import type { User } from 'firebase/auth';

export default function CreateActaPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(user => {
      setCurrentUser(user);
      setIsMounted(true);
    });
    return () => unsubscribe();
  }, []);

  const handleSubmit = async (data: ActaData) => {
    console.log("Attempting to save Acta. Data:", data);

    console.log("Current Firebase user (from auth.currentUser) before calling saveActa:", auth.currentUser);
    if (!auth.currentUser) {
      console.error("User is not authenticated. Aborting saveActa call.");
      toast({
        title: "Error de Autenticación",
        description: "No estás autenticado o tu sesión ha expirado. Por favor, inicia sesión de nuevo e inténtalo otra vez.",
        variant: "destructive",
      });
      setIsLoading(false);
      // Podrías considerar redirigir al login: router.push('/login');
      return; 
    }
    
    setIsLoading(true);
    const result = await saveActa(data);
    setIsLoading(false);

    if (result.id) {
      toast({
        title: "Acta Guardada",
        description: `El acta ha sido guardada con ID: ${result.id}. Consecutivo: ${data.consecutivo || result.consecutivoPlaceholder || 'N/A'}`,
      });
      router.push(`/actas/${result.id}`);
    } else {
      toast({
        title: "Error al Guardar",
        description: result.error || "No se pudo guardar el acta.",
        variant: "destructive",
      });
      if (result.issues) {
        console.error("Validation Issues:", result.issues);
      }
       // Loguear el error completo que viene de saveActa si existe
      if (result.error) {
        console.error("Detailed error from saveActa:", result.error);
      }
    }
  };

  if (!isMounted) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8 flex justify-center">
        <div className="w-full max-w-5xl space-y-6">
          <Skeleton className="h-12 w-1/4 mb-6 rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-48 w-full rounded-lg" />
          <Skeleton className="h-[500px] w-full rounded-lg" />
          <Skeleton className="h-12 w-1/3 mx-auto rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <ActaForm 
      onSubmit={handleSubmit} 
      isLoading={isLoading} 
      userNameForSignature={currentUser?.displayName || ''} 
    />
  );
}
