"use client";

import { useState, useEffect } from 'react';
import { ViaticosForm } from '@/components/viaticos-form';
import type { ViaticosData } from '@/lib/schema';
import { saveViatico, getUserProfile } from '@/app/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import { auth } from '@/lib/firebase';

export default function ViaticosPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [initialData, setInitialData] = useState<Partial<ViaticosData> | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (user) {
        const userProfile = await getUserProfile(user.uid);
        let defaultData: Partial<ViaticosData> = {
            regional: '',
            ciudadMunicipio: 'EL CARMEN DE BOLIVAR',
            fecha: new Date(),
            nombreTrabajador: user.displayName || '',
            documentoIdentidad: '',
            cargo: '',
            dependencia: '',
            nombreSuperior: '',
            descripcion: '',
            items: [{
              fechaSalida: new Date(),
              fechaRetorno: new Date(),
              origen: '',
              destino: '',
              transporteIntermunicipal: 0,
              transporteUrbano: 0,
              viaticoPernoctado: 0,
              viaticosSinPernoctar: 0,
              alimentacion: 0
            }],
            valorEnLetras: '',
            status: 'Pendiente',
            firmaSolicitanteNombre: user.displayName || '',
        };

        if (userProfile) {
          defaultData = {
            ...defaultData,
            nombreTrabajador: userProfile.displayName || user.displayName || '',
            documentoIdentidad: userProfile.documentoIdentidad || '',
            cargo: userProfile.cargo || '',
            dependencia: userProfile.dependencia || '',
            nombreSuperior: userProfile.nombreSuperior || '',
            firmaSolicitanteNombre: userProfile.displayName || user.displayName || '',
          };
        }
        setInitialData(defaultData);
      }
      setLoadingProfile(false);
    });
    return () => unsubscribe();
  }, []);


  const handleSubmit = async (data: ViaticosData) => {
    setIsLoading(true);
    const result = await saveViatico(data);
    setIsLoading(false);

    if (result.id) {
      toast({
        title: "Viático Guardado",
        description: `El viático ha sido guardado con consecutivo: ${result.consecutivoPlaceholder || 'N/A'}.`,
      });
      router.push(`/financiera/viaticos/historial`);
    } else {
      toast({
        title: "Error al Guardar",
        description: result.error || "No se pudo guardar el viático.",
        variant: "destructive",
      });
    }
  };
  
  if (loadingProfile) {
    return (
      <div className="w-full space-y-4">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-40 w-full" />
        <div className="flex justify-end">
          <Skeleton className="h-10 w-32" />
        </div>
      </div>
    );
  }
  
  return (
    <div className="space-y-6">
        <h1 className="text-2xl font-bold">Solicitud de Viáticos</h1>
        <ViaticosForm onSubmit={handleSubmit} isLoading={isLoading} initialData={initialData || undefined} />
    </div>
  );
}
