
"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { ActaForm } from '@/components/acta-form';
import { type ActaData, hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, ComponentesEnum, sanitizeTaskKey, EquiposEnum } from '@/lib/schema';
import { saveActa, updateActa } from '@/lib/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter, useSearchParams } from 'next/navigation';
import { auth } from '@/lib/firebase';
import type { User } from 'firebase/auth';
import CreateActaLoading from './loading';
import type { InventarioEquipoData } from '@/lib/schema';
import { PageHeader } from '@/components/page-header';
import { findInventarioById, getActa } from '@/lib/actions';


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

      let dataForForm: Partial<ActaData> = {};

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
        const mainInventoryItem = await findInventarioById(inventarioIdParam);
        
        if (mainInventoryItem) {
            toast({
                title: "Equipo Encontrado en Inventario",
                description: `Cargando datos para el equipo de ${mainInventoryItem.usuarioAsignado}.`,
            });
            
             const allEquipos = [{
                tipo: (mainInventoryItem.tipo?.toUpperCase() || ''),
                modelo: mainInventoryItem.modelo || '',
                serial: mainInventoryItem.serial || '',
                placa: mainInventoryItem.placa || '',
            }];

            if (mainInventoryItem.dispositivosAdicionales && mainInventoryItem.dispositivosAdicionales.length > 0) {
                mainInventoryItem.dispositivosAdicionales.forEach(p => {
                    allEquipos.push({
                        tipo: p.tipo?.toUpperCase() || '',
                        modelo: p.modelo || '',
                        serial: p.serial || '',
                        placa: p.placa || '',
                    });
                });
            }

            const prefilledHardwareTasks = Object.fromEntries(hardwareSoftwareTasksList.map(task => [sanitizeTaskKey(task), { aplica: true, noAplica: false }]));
            const prefilledConectividadTasks = Object.fromEntries(conectividadTasksList.map(task => [sanitizeTaskKey(task), { aplica: true, noAplica: false }]));
            const prefilledCapacitacionTasks = Object.fromEntries(capacitacionTasksList.map(task => [sanitizeTaskKey(task), { aplica: true, noAplica: false }]));
            const prefilledEvidenciasTasks = Object.fromEntries(evidenciasTasksList.map(task => [sanitizeTaskKey(task), { aplica: true, noAplica: false }]));
            const prefilledComponentes = Object.fromEntries(ComponentesEnum.map(comp => [comp, true]));


            dataForForm = {
                ...dataForForm,
                nombreUsuario: mainInventoryItem.usuarioAsignado,
                cedula: mainInventoryItem.cedula,
                cargo: mainInventoryItem.cargo,
                sede: mainInventoryItem.ubicacion,
                regional: mainInventoryItem.regional,
                tel: user?.phoneNumber || '',
                equipos: allEquipos as any,
                componentes: prefilledComponentes,
                hardwareSoftwareTasks: prefilledHardwareTasks,
                conectividadTasks: prefilledConectividadTasks,
                capacitacionTasks: prefilledCapacitacionTasks,
                evidenciasTasks: prefilledEvidenciasTasks,
                firmaRecibiNombre: mainInventoryItem.usuarioAsignado,
                firmaEntregaNombre: user?.displayName || '',
            };
        } else {
             toast({
                title: "Equipo no encontrado",
                description: "No se encontró un equipo con ese ID en el inventario. Cargando formulario vacío.",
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
