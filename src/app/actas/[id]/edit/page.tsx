"use client";

import React, { useState, useEffect } from 'react';
import { getActa, saveActa } from '@/lib/actions';
import { ActaForm } from '@/components/acta-form';
import type { ActaData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";
import { useRouter, notFound, useParams } from 'next/navigation';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { auth } from '@/lib/firebase';
import type { User } from 'firebase/auth';

export default function EditActaPage() {
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [isLoading, setIsLoading] = useState(false);
  const [initialData, setInitialData] = useState<Partial<ActaData> | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [originalConsecutivo, setOriginalConsecutivo] = useState('');

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(user => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    async function fetchActa() {
      if (!id) return;
      setLoadingData(true);
      const acta = await getActa(id);
      if (!acta) {
        notFound();
      } else {
        setOriginalConsecutivo(acta.consecutivo || id);
        
        // Selectively copy only the data we want to pre-fill for the new acta.
        // This prevents carrying over checklist data, observations, and signatures.
        const dataForNewActa = {
          // User and location data
          nombreUsuario: acta.nombreUsuario,
          cedula: acta.cedula,
          semestre: acta.semestre,
          cargo: acta.cargo,
          nivel: acta.nivel,
          sede: acta.sede,
          piso: acta.piso,
          tel: acta.tel,
          
          // Equipment data
          equipos: acta.equipos,
        };

        setInitialData(dataForNewActa);
      }
      setLoadingData(false);
    }
    fetchActa();
  }, [id]);

  const handleSubmit = async (data: ActaData) => {
    setIsLoading(true);
    const result = await saveActa(data);
    setIsLoading(false);

    if (result.id) {
      toast({
        title: "Nueva Acta Guardada",
        description: `La nueva acta ha sido guardada con consecutivo: ${result.consecutivoPlaceholder || 'N/A'}.`,
      });
      router.push(`/actas/${result.id}`);
    } else {
      toast({
        title: "Error al Guardar",
        description: result.error || "No se pudo guardar la nueva acta.",
        variant: "destructive",
      });
      if (result.issues) {
        console.error("Validation Issues:", result.issues);
      }
      if (result.error) {
        console.error("Detailed error from saveActa:", result.error);
      }
    }
  };

  if (loadingData || !initialData) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
        <Button variant="outline" onClick={() => router.back()} className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver
        </Button>
       <header
        className="relative w-full h-52 bg-cover bg-center rounded-lg overflow-hidden flex flex-col justify-center items-center text-white"
        style={{ backgroundImage: "url('https://i.ibb.co/sJRX9CtC/descarga-12.png')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-black/20 z-0" />
        <div className="relative z-10 text-center">
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
               Crear Acta (basada en {originalConsecutivo})
            </h1>
            <p className="text-muted-foreground text-white/90 mt-2">
                Estás editando la información de un acta anterior para crear un nuevo registro.
            </p>
        </div>
      </header>
      <ActaForm
        onSubmit={handleSubmit}
        isLoading={isLoading}
        initialData={initialData}
        userNameForSignature={currentUser?.displayName || ''}
      />
    </div>
  );
}
