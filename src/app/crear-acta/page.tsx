
"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { ActaForm } from '@/components/acta-form';
import { type ActaData } from '@/lib/schema';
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

      let data: Partial<ActaData> = {};

      if (cedulaParam) {
        data.cedula = cedulaParam;
        
        // Fetch inventory item by cedula to pre-populate form
        const inventoryItem = await findInventarioByCedula(cedulaParam);
        
        if (inventoryItem) {
            toast({
                title: "Equipo Encontrado",
                description: `Cargando datos para el equipo de ${inventoryItem.usuarioAsignado}.`,
            });
            data = {
                ...data,
                nombreUsuario: inventoryItem.usuarioAsignado,
                cargo: inventoryItem.cargo,
                sede: inventoryItem.ubicacion,
                regional: inventoryItem.regional,
                // Pre-populate the equipment details
                equipos: [{
                    tipo: inventoryItem.tipo as any,
                    modelo: inventoryItem.modelo,
                    serial: inventoryItem.serial,
                    placa: inventoryItem.placa,
                }],
            };
        }
      }
      
      setInitialData(data);
      setIsDataLoading(false);
    });

    return () => unsubscribe();
  }, [searchParams, toast]);

  const handleSubmit = async (data: ActaData) => {
    console.log("Attempting to save Acta. Data:", data);

    if (!auth.currentUser) {
      console.error("User is not authenticated. Aborting saveActa call.");
      toast({
        title: "Error de Autenticación",
        description: "No estás autenticado o tu sesión ha expirado. Por favor, inicia sesión de nuevo e inténtalo otra vez.",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    const result = await saveActa(data);
    setIsLoading(false);

    if (result.id) {
      toast({
        title: "Acta Guardada",
        description: `El acta ha sido guardada con ID: ${result.id}. Consecutivo: ${result.consecutivoPlaceholder || 'N/A'}`,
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
