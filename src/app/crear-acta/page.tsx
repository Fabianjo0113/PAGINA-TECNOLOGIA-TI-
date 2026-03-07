
"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { ActaForm } from '@/components/acta-form';
import { type ActaData } from '@/lib/schema';
import { saveActa, updateActa, getActa } from '@/lib/actions/actas';
import { findInventarioById } from '@/lib/actions/inventory';
import { useToast } from "@/hooks/use-toast";
import { useRouter, useSearchParams } from 'next/navigation';
import { auth } from '@/lib/firebase';
import type { User } from 'firebase/auth';
import MantenimientoLoading from './loading'; // The loading file from crear-acta/loading.tsx
import { AppShell } from '@/components/app-shell';
import { PageHeader } from '@/components/page-header';

function CreateActaPageContent() {
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [actaId, setActaId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDataLoading, setIsDataLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [initialData, setInitialData] = useState<Partial<ActaData> | null>(null);
  const [pageTitle, setPageTitle] = useState('Crear Nueva Acta de Mantenimiento');
  const [pageDescription, setPageDescription] = useState('Diligencia la información para un nuevo registro de mantenimiento.');

  useEffect(() => {
    const fromInventarioId = searchParams.get('fromInventarioId');
    const editId = searchParams.get('editId');
    const fromActaId = searchParams.get('fromActaId');

    if (editId) {
      setActaId(editId);
    }

    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      setCurrentUser(user);
      let dataForForm: Partial<ActaData> = { firmaEntregaNombre: user?.displayName || '' };

      if (editId) {
        setPageTitle(`Editando Borrador`);
        setPageDescription('Modifica los datos del acta guardada como borrador.');
        const actaToEdit = await getActa(editId);
        if (actaToEdit) {
            dataForForm = actaToEdit;
            setPageTitle(`Editando Borrador: ${actaToEdit.consecutivo || editId}`);
        } else {
            toast({ title: "Error", description: "No se pudo encontrar el borrador del acta.", variant: "destructive" });
            router.push('/actas/historial');
        }
      } else if (fromActaId) {
        setPageTitle('Creando Acta desde Plantilla');
        setPageDescription('Creando un nuevo registro a partir de un acta anterior. Los checklists, observaciones y firmas han sido reiniciados.');
        const baseActa = await getActa(fromActaId);
        if (baseActa) {
             setPageTitle(`Nueva Acta (basada en ${baseActa.consecutivo})`);
             dataForForm = {
                nombreUsuario: baseActa.nombreUsuario,
                cedula: baseActa.cedula,
                semestre: baseActa.semestre,
                cargo: baseActa.cargo,
                nivel: baseActa.nivel,
                sede: baseActa.sede,
                piso: baseActa.piso,
                tel: baseActa.tel,
                equipos: baseActa.equipos,
                componentes: baseActa.componentes,
                // Reset fields
                hardwareSoftwareTasks: undefined,
                conectividadTasks: undefined,
                capacitacionTasks: undefined,
                evidenciasTasks: undefined,
                observaciones: '',
                firmaRecibiFirma: '',
                firmaEntregaFirma: '',
                firmaEntregaNombre: user?.displayName || '',
             };
        } else {
            toast({ title: "Error", description: "No se pudo encontrar el acta base.", variant: "destructive" });
        }
      } else if (fromInventarioId) {
        setPageTitle('Creando Acta desde Inventario');
        setPageDescription('Cargando datos desde un equipo del inventario.');
        const equipoSource = await findInventarioById(fromInventarioId);
        if (equipoSource) {
            dataForForm = {
                ...dataForForm,
                nombreUsuario: equipoSource.usuarioAsignado,
                cedula: equipoSource.cedula,
                cargo: equipoSource.cargo,
                sede: equipoSource.ubicacion,
                equipos: [{
                    tipo: equipoSource.tipo || '',
                    marca: equipoSource.marca || '',
                    modelo: equipoSource.modelo || '',
                    serial: equipoSource.serial || '',
                    placa: equipoSource.placa || '',
                }, ...(equipoSource.dispositivosAdicionales || [])],
            };
        }
      }
      
      setInitialData(dataForForm);
      setIsDataLoading(false);
    });

    return () => unsubscribe();
  }, [searchParams, toast, router]);

  const handleSave = async (data: ActaData, status: 'Borrador' | 'Finalizado') => {
    if (!currentUser) {
      toast({ title: "Error de Autenticación", variant: "destructive" });
      return;
    }

    setIsLoading(true);
    const dataToSave: ActaData = { ...data, status, firmaEntregaNombre: currentUser.displayName || '' };

    const result = actaId
      ? await updateActa(actaId, dataToSave)
      : await saveActa(dataToSave);
      
    setIsLoading(false);

    if (result.success || result.id) {
        const newId = result.id || actaId;
        
        if (status === 'Finalizado' && newId) {
             toast({ title: "Acta Finalizada", description: `El acta ${result.consecutivoPlaceholder || ''} ha sido guardada. Redirigiendo...` });
             router.push(`/actas/${newId}`);
        } else if (newId) {
             if(!actaId) setActaId(newId);
             toast({ title: "Borrador Guardado", description: `El borrador ha sido guardado. Puedes continuar editándolo.` });
        }
    } else {
        toast({ title: "Error al Guardar", description: result.error || "No se pudo guardar el acta.", variant: "destructive" });
        if (result.issues) console.error("Validation Issues:", result.issues);
    }
  };


  if (isDataLoading) {
    return <MantenimientoLoading />;
  }

  return (
    <div className="w-full space-y-6">
       <PageHeader title={pageTitle} description={pageDescription} />
      <ActaForm 
        onSaveDraft={(data) => handleSave(data, 'Borrador')}
        onFinalize={(data) => handleSave(data, 'Finalizado')}
        isLoading={isLoading} 
        userNameForSignature={currentUser?.displayName || ''} 
        initialData={initialData || undefined}
        actaId={actaId || undefined}
      />
    </div>
  );
}

export default function CreateActaPage() {
  return (
    <Suspense fallback={<MantenimientoLoading />}>
        <AppShell>
            <CreateActaPageContent />
        </AppShell>
    </Suspense>
  );
}
