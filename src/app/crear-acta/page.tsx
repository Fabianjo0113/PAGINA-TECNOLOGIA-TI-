
"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { ActaForm } from '@/components/acta-form';
import { type ActaData, EquiposEnum } from '@/lib/schema';
import { saveActa, getInventarioEquipo } from '@/app/actions';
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
    const inventarioId = searchParams.get('inventarioId');
    const cedulaParam = searchParams.get('cedula');

    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      setCurrentUser(user);

      let data: Partial<ActaData> = {};

      if (inventarioId) {
        const item = await getInventarioEquipo(inventarioId);
        if (item) {
          const equiposActa: ActaData['equipos'] = [];
          const tipoMapping: { [key: string]: typeof EquiposEnum[number] | undefined } = {
            'computador': 'ESCRITORIO', // For legacy data
            'escritorio': 'ESCRITORIO',
            'portatil': 'PORTATIL',
            'monitor': 'MONITOR',
            'impresora': 'IMPRESORA',
            'escaner': 'ESCANER',
            'telefono_ip': 'TELEFONO',
          };

          // Use toLowerCase() for case-insensitive matching.
          const mainTipo = item.tipoEquipo ? tipoMapping[item.tipoEquipo.toLowerCase()] : undefined;
          
          if (mainTipo) {
            equiposActa.push({
              tipo: mainTipo,
              modelo: item.modelo || '',
              serial: item.numeroSerie || '',
              placa: item.activoFijo || '',
            });
          }

          if (item.monitor?.serial) { equiposActa.push({ tipo: 'MONITOR', modelo: item.monitor.marcaModelo || '', serial: item.monitor.serial, placa: item.monitor.placa || '' }); }
          if (item.impresora?.serial) { equiposActa.push({ tipo: 'IMPRESORA', modelo: item.impresora.marcaModelo || '', serial: item.impresora.serial, placa: item.impresora.placa || '' }); }
          if (item.escaner?.serial) { equiposActa.push({ tipo: 'ESCANER', modelo: item.escaner.marcaModelo || '', serial: item.escaner.serial, placa: item.escaner.placa || '' }); }
          if (item.telefonoIp?.serial) { equiposActa.push({ tipo: 'TELEFONO', modelo: item.telefonoIp.marcaModelo || '', serial: item.telefonoIp.serial, placa: item.telefonoIp.placa || '' }); }
          
          data = {
            ...data,
            nombreUsuario: item.responsable || '',
            cedula: item.documentoIdentidad || '',
            cargo: item.cargo || '',
            sede: item.ubicacion || '',
            equipos: equiposActa,
          };
        }
      } else if (cedulaParam) {
        // If coming from the maintenance page for a user without equipment
        data = {
          ...data,
          cedula: cedulaParam,
        };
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
        description: `El acta ha sido guardada con ID: ${result.id}. Consecutivo: ${data.consecutivo || result.consecutivoPlaceholder || 'N/A'}`,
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
      <header
        className="relative w-full h-52 bg-cover bg-center rounded-lg overflow-hidden flex flex-col justify-center items-center text-white"
        style={{ backgroundImage: "url('https://i.ibb.co/sJRX9CtC/descarga-12.png')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-black/20 z-0" />
        <div className="relative z-10 text-center">
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
               Crear Nueva Acta de Mantenimiento
            </h1>
        </div>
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
