
"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { ActaForm } from '@/components/acta-form';
import { type ActaData, hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, ComponentesEnum, sanitizeTaskKey, EquiposEnum } from '@/lib/schema';
import { saveActa, findInventarioByCedula } from '@/app/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter, useSearchParams } from 'next/navigation';
import { auth } from '@/lib/firebase';
import type { User } from 'firebase/auth';
import CreateActaLoading from './loading';
import type { InventarioEquipoData } from '@/lib/schema';

function CreateActaPageContent() {
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [isLoading, setIsLoading] = useState(false);
  const [isDataLoading, setIsDataLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [initialData, setInitialData] = useState<Partial<ActaData> | null>(null);

  useEffect(() => {
    const cedulaParam = searchParams.get('cedula');

    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      setCurrentUser(user);

      let dataForForm: Partial<ActaData> = {};

      if (cedulaParam) {
        dataForForm.cedula = cedulaParam;
        
        const mainInventoryItem = await findInventarioByCedula(cedulaParam);
        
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
                description: "No se encontró un equipo principal para esta cédula en el inventario. Cargando formulario vacío.",
                variant: "default"
            });
        }
      }
      
      setInitialData(dataForForm);
      setIsDataLoading(false);
    });

    return () => unsubscribe();
  }, [searchParams, toast]);

  const handleSubmit = async (data: ActaData) => {
    if (!auth.currentUser) {
      toast({
        title: "Error de Autenticación",
        description: "No estás autenticado o tu sesión ha expirado.",
        variant: "destructive",
      });
      return;
    }
    
    setIsLoading(true);
    const result = await saveActa(data);
    setIsLoading(false);

    if (result.id) {
      toast({
        title: "Acta Guardada",
        description: `El acta ha sido guardada con consecutivo: ${result.consecutivoPlaceholder || 'N/A'}`,
      });
      router.push(`/actas/${result.id}`);
    } else {
      toast({
        title: "Error al Guardar",
        description: result.error || "No se pudo guardar el acta.",
        variant: "destructive",
      });
      if (result.issues) { console.error("Validation Issues:", result.issues); }
      if (result.error) { console.error("Detailed error from saveActa:", result.error); }
    }
  };

  if (isDataLoading) {
    return <CreateActaLoading />;
  }

  return (
    <div className="space-y-6">
      <header className="bg-[#003366] text-white p-4 rounded-lg shadow-md -mt-4">
        <h1 className="text-2xl font-bold">Nueva Acta de Mantenimiento</h1>
        <p className="text-sm text-gray-300">Dirección Tecnología de la Información</p>
      </header>
      <ActaForm 
        onSubmit={handleSubmit} 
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
