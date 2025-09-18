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
    <div>
      <div className="container mx-auto py-6 px-4">
         <Button variant="outline" asChild className="mb-6">
          <Link href="/actas">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Listado
          </Link>
        </Button>
        <h1 className="text-2xl font-bold mb-4">Crear Nueva Acta (basada en {originalConsecutivo})</h1>
        <p className="text-muted-foreground mb-4">Estás editando la información de un acta anterior para crear un nuevo registro. El número de consecutivo y la fecha de creación se generarán automáticamente al guardar.</p>
      </div>
      <ActaForm
        onSubmit={handleSubmit}
        isLoading={isLoading}
        initialData={initialData}
        userNameForSignature={currentUser?.displayName || ''}
      />
    </div>
  );
}
