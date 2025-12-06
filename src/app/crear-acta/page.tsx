
"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { ActaForm } from '@/components/acta-form';
import { type ActaData } from '@/lib/schema';
import { saveActa, updateActa, getActa } from '@/lib/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter, useSearchParams } from 'next/navigation';
import { auth } from '@/lib/firebase';
import type { User } from 'firebase/auth';
import CreateActaLoading from './loading';
import { PageHeader } from '@/components/page-header';
import { findInventarioById } from '@/lib/actions';


function CreateActaPageContent() {
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [actaId, setActaId] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isDataLoading, setIsDataLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [initialData, setInitialData] = useState<Partial<ActaData> | null>(null);

  useEffect(() => {
    const inventarioIdParam = searchParams.get('inventarioId');
    const editActaId = searchParams.get('editId');
    setActaId(editActaId);

    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      setCurrentUser(user);

      let dataForForm: Partial<ActaData> = {
          firmaEntregaNombre: user?.displayName || '',
      };

      if (editActaId) {
          const actaToEdit = await getActa(editActaId);
          if (actaToEdit) {
              dataForForm = actaToEdit;
              toast({ title: "Modo Edición", description: `Cargando borrador del acta ${actaToEdit.consecutivo || editActaId}.` });
          } else {
              toast({ title: "Error", description: "No se pudo encontrar el borrador del acta.", variant: "destructive" });
              router.push('/actas/historial');
          }
      } else if (inventarioIdParam) {
        const actaSource = await getActa(inventarioIdParam);
        
        if (actaSource) {
            toast({
                title: "Creando a partir de Acta Anterior",
                description: `Cargando datos del acta ${actaSource.consecutivo}.`,
            });
            
            // Set fields for a new record, but based on the old one.
            // Reset checklists, observations, and signatures.
            dataForForm = {
                ...dataForForm,
                nombreUsuario: actaSource.nombreUsuario,
                cedula: actaSource.cedula,
                semestre: actaSource.semestre,
                cargo: actaSource.cargo,
                nivel: actaSource.nivel,
                sede: actaSource.sede,
                piso: actaSource.piso,
                tel: actaSource.tel,
                equipos: actaSource.equipos,
                componentes: actaSource.componentes,
                // Do not copy tasks, observations, or signatures
            };
        } else {
             toast({
                title: "Acta no encontrada",
                description: "No se encontró el acta de origen. Cargando formulario vacío.",
                variant: "default"
            });
        }
      }
      
      setInitialData(dataForForm);
      setIsDataLoading(false);
    });

    return () => unsubscribe();
  }, [searchParams, toast, router]);

  const handleSave = async (data: ActaData, status: 'Borrador' | 'Finalizado') => {
    if (!auth.currentUser) {
      toast({
        title: "Error de Autenticación",
        description: "No estás autenticado o tu sesión ha expirado.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    const dataToSave = { ...data, status };

    const result = actaId
      ? await updateActa(actaId, dataToSave)
      : await saveActa(dataToSave);
      
    setIsLoading(false);

    if (result.success || result.id) {
        const newId = result.id || actaId;
        setActaId(newId); // Keep track of the ID for subsequent saves
        toast({
            title: status === 'Borrador' ? "Borrador Guardado" : "Acta Finalizada",
            description: status === 'Borrador' 
                ? `El borrador del acta ha sido guardado. Puedes continuar editándolo.`
                : `El acta ${result.consecutivoPlaceholder || 'N/A'} ha sido guardada y finalizada.`,
        });
        if (status === 'Finalizado') {
            router.push(`/actas/${newId}`);
        }
    } else {
        toast({
            title: "Error al Guardar",
            description: result.error || "No se pudo guardar el acta.",
            variant: "destructive",
        });
        if (result.issues) { console.error("Validation Issues:", result.issues); }
        if (result.error) { console.error("Detailed error from save/update Acta:", result.error); }
    }
  };


  if (isDataLoading) {
    return <CreateActaLoading />;
  }

  return (
    <div className="space-y-6">
      <PageHeader 
        title={actaId ? "Editar Acta de Mantenimiento" : "Nueva Acta de Mantenimiento"}
        description={actaId ? "Continúa editando tu borrador." : "Dirección Tecnología de la Información"}
      />
      <ActaForm 
        onSaveDraft={handleSave}
        onFinalize={handleSave}
        isLoading={isLoading} 
        userNameForSignature={currentUser?.displayName || ''} 
        initialData={initialData || undefined}
      />
    </div>
  );
}

export default function CreateActaPage() {
  return (
    <Suspense fallback={<CreateActaLoading />}>
      <CreateActaPageContent />
    </Suspense>
  );
}
