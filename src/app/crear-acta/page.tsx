
"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { ActaForm } from '@/components/acta-form';
import { type ActaData, hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, ComponentesEnum } from '@/lib/schema';
import { saveActa, findInventarioByCedula } from '@/lib/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter, useSearchParams } from 'next/navigation';
import { auth } from '@/lib/firebase';
import type { User } from 'firebase/auth';
import CreateActaLoading from './loading';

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
        
        // Find the main device (Desktop/Laptop) in inventory using the cedula
        const mainInventoryItem = await findInventarioByCedula(cedulaParam);
        
        if (mainInventoryItem) {
            toast({
                title: "Equipo Encontrado",
                description: `Cargando datos para el equipo de ${mainInventoryItem.usuarioAsignado}.`,
            });
            
            // Start with the main device
            const allEquipos = [{
                tipo: mainInventoryItem.tipo as any,
                modelo: mainInventoryItem.modelo || '',
                serial: mainInventoryItem.serial || '',
                placa: mainInventoryItem.placa || '',
            }];

            // Add all associated peripherals
            if (mainInventoryItem.dispositivosAdicionales && mainInventoryItem.dispositivosAdicionales.length > 0) {
                mainInventoryItem.dispositivosAdicionales.forEach(p => {
                    allEquipos.push({
                        tipo: p.tipo as any, // Cast to any if type is a string
                        modelo: p.modelo || '',
                        serial: p.serial || '',
                        placa: p.placa || '',
                    });
                });
            }

            // Pre-fill all tasks and components to be checked by default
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
                tel: user?.phoneNumber || '', // Or from a different source if available
                equipos: allEquipos,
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
                title: "Equipo no encontrado en inventario",
                description: "No se encontró un equipo principal (Desktop/Portátil) para esta cédula. Se cargará un formulario vacío.",
                variant: "default"
            });
        }
      }
      
      setInitialData(dataForForm);
      setIsDataLoading(false);
    });

    return () => unsubscribe();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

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
