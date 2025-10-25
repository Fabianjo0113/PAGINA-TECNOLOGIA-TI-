"use client";

import React, { useState, useEffect } from 'react';
import { getActa, saveActa, findActas } from '@/lib/actions';
import type { ActaData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";
import { useRouter, notFound, useParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { auth } from '@/lib/firebase';
import type { User } from 'firebase/auth';
import { ActaForm } from '@/components/acta-form';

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
      if (!id) {
        toast({
          title: "ID de Acta no válido",
          description: "No se puede cargar el acta para editar sin un ID válido.",
          variant: "destructive",
        });
        router.push('/actas/historial');
        return;
      }
      
      setLoadingData(true);
      try {
        let acta: (ActaData & { id: string }) | null = await getActa(id);
        
        // If not found by ID, try finding by consecutivo as a fallback
        if (!acta) {
          const results = await findActas(id);
          if (results.length > 0) {
            acta = results[0];
          }
        }
        
        if (!acta) {
          notFound();
          return;
        }
        
        setOriginalConsecutivo(acta.consecutivo || id);
        
        // Ensure dates are valid Date objects before setting them
        const fechaMantenimiento = acta.fechaMantenimiento && !isNaN(new Date(acta.fechaMantenimiento).getTime()) 
          ? new Date(acta.fechaMantenimiento)
          : new Date();
        
        const dataForNewActa: Partial<ActaData> = {
          nombreUsuario: acta.nombreUsuario,
          cedula: acta.cedula,
          semestre: acta.semestre,
          cargo: acta.cargo,
          nivel: acta.nivel,
          sede: acta.sede,
          piso: acta.piso,
          tel: acta.tel,
          equipos: acta.equipos,
          fechaMantenimiento: fechaMantenimiento,
          componentes: acta.componentes,
          hardwareSoftwareTasks: undefined,
          conectividadTasks: undefined,
          capacitacionTasks: undefined,
          evidenciasTasks: undefined,
          observaciones: '',
          firmaRecibiFirma: '',
          firmaEntregaFirma: '',
        };

        setInitialData(dataForNewActa);
      } catch (error) {
        console.error("Failed to fetch acta:", error);
        toast({
          title: "Error al cargar el acta",
          description: "No se pudieron obtener los datos para editar. Inténtalo de nuevo.",
          variant: "destructive",
        });
        router.push('/actas/historial');
      } finally {
        setLoadingData(false);
      }
    }
    fetchActa();
  }, [id, router, toast]);

  const handleSubmit = async (data: ActaData) => {
    setIsLoading(true);
    const dataToSave = {
        ...data,
        firmaRecibiFirma: data.firmaRecibiFirma || '',
        firmaEntregaFirma: data.firmaEntregaFirma || '',
        firmaEntregaNombre: currentUser?.displayName || '',
        firmaRecibiNombre: data.nombreUsuario || '',
    };
    
    const result = await saveActa(dataToSave);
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
       <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">
            Crear Acta (basada en {originalConsecutivo})
          </h1>
          <p className="text-muted-foreground">
              Estás creando un nuevo registro a partir de la información de un acta anterior. Los checklist, observaciones y firmas han sido reiniciados.
          </p>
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
