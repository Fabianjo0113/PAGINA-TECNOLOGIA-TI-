"use client";

import React, { useState, useEffect } from 'react';
import { getActa, saveActa as saveNewActa } from '@/lib/actions/actas';
import type { ActaData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";
import { useRouter, notFound, useParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { auth } from '@/lib/firebase';
import type { User } from 'firebase/auth';
import { ActaForm } from '@/components/acta-form';
import { PageHeader } from '@/components/page-header';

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
        const acta = await getActa(id);
        
        if (!acta) {
          notFound();
          return;
        }
        
        setOriginalConsecutivo(acta.consecutivo || id);
        
        // Ensure fechaMantenimiento is a valid Date object before setting it
        const fechaMantenimientoDate = acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento as string) : null;

        if (fechaMantenimientoDate && isNaN(fechaMantenimientoDate.getTime())) {
            console.error("Invalid maintenance date received from server:", acta.fechaMantenimiento);
            // Don't block, just log and maybe fallback
             toast({
                title: "Advertencia de Datos",
                description: "La fecha de mantenimiento original es inválida. Se usará la fecha actual.",
                variant: "default",
            });
            // Set a valid fallback
            acta.fechaMantenimiento = new Date().toISOString();
        }
        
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
          fechaMantenimiento: new Date(acta.fechaMantenimiento as string) || new Date(), // Fallback to current date
          componentes: acta.componentes,
          // Reset task lists, observations, and signatures for the new act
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
          title: "Error al Cargar el Acta",
          description: "No se pudieron obtener los datos para crear una nueva acta. Inténtalo de nuevo.",
          variant: "destructive",
        });
        router.push('/actas/historial');
      } finally {
        setLoadingData(false);
      }
    }
    fetchActa();
  }, [id, router, toast]);

  const handleSubmit = async (data: ActaData, status: 'Borrador' | 'Finalizado') => {
    setIsLoading(true);
    
    // Ensure all required fields for a new acta are present
    const dataToSave: ActaData = {
        ...data,
        status,
        firmaRecibiFirma: data.firmaRecibiFirma || '',
        firmaEntregaFirma: data.firmaEntregaFirma || '',
        firmaEntregaNombre: currentUser?.displayName || '',
        firmaRecibiNombre: data.nombreUsuario || '',
    };
    
    const result = await saveNewActa(dataToSave);
    setIsLoading(false);

    if (result.id) {
      toast({
        title: `Nueva Acta ${status === 'Borrador' ? 'Guardada como Borrador' : 'Finalizada'}`,
        description: `La nueva acta ha sido guardada con el consecutivo: ${result.consecutivoPlaceholder || 'N/A'}.`,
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
       <PageHeader 
        title={`Crear Nueva Acta (basada en ${originalConsecutivo})`}
        description="Estás creando un nuevo registro a partir de un acta anterior. Los checklists, observaciones y firmas han sido reiniciados."
       />
      <ActaForm
        onSaveDraft={handleSubmit}
        onFinalize={handleSubmit}
        isLoading={isLoading}
        initialData={initialData}
        userNameForSignature={currentUser?.displayName || ''}
      />
    </div>
  );
}

    
