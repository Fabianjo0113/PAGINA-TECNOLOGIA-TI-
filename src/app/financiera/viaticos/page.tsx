
"use client";

import { useState, useEffect } from 'react';
import { ViaticosForm } from '@/components/viaticos-form';
import type { ViaticosData, UserProfileData } from '@/lib/schema';
import { saveViatico, getUserProfile } from '@/app/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import { auth } from '@/lib/firebase';
import { Loader2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { ViaticosPreview } from '@/components/viaticos-preview';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ViaticosDataSchema } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Save } from 'lucide-react';


export default function ViaticosPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);

  const methods = useForm<ViaticosData>({
    resolver: zodResolver(ViaticosDataSchema),
    defaultValues: {
        regional: '',
        ciudadMunicipio: 'EL CARMEN DE BOLIVAR',
        fecha: new Date(),
        nombreTrabajador: '',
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
            alimentacion: 0,
        }],
        valorEnLetras: '',
        firmaSolicitanteNombre: '',
        firmaAutorizaNombre: '',
    },
  });

  const formData = methods.watch();

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (user) {
        const userProfile = await getUserProfile(user.uid);
        if (userProfile) {
          methods.reset({
            nombreTrabajador: userProfile.displayName || '',
            documentoIdentidad: userProfile.documentoIdentidad || '',
            cargo: userProfile.cargo || '',
            dependencia: userProfile.dependencia || '',
            nombreSuperior: userProfile.nombreSuperior || '',
            firmaSolicitanteNombre: userProfile.displayName || '',
             regional: '',
            ciudadMunicipio: 'EL CARMEN DE BOLIVAR',
            fecha: new Date(),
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
                alimentacion: 0,
            }],
            valorEnLetras: '',
            firmaAutorizaNombre: '',
          });
        }
      }
      setLoadingProfile(false);
    });

    return () => unsubscribe();
  }, [methods]);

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
    <FormProvider {...methods}>
        <div className="space-y-6">
            <h1 className="text-2xl font-bold">Solicitud de Viáticos</h1>
            <ViaticosForm onSubmit={handleSubmit} isLoading={isLoading} />
            
            <div className="space-y-4">
                <h2 className="text-xl font-bold">Vista Previa</h2>
                <ViaticosPreview data={formData} />
            </div>

            <div className="flex justify-end">
                <Button onClick={methods.handleSubmit(handleSubmit)} disabled={isLoading}>
                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    {isLoading ? 'Guardando...' : 'Guardar Viático'}
                </Button>
            </div>
        </div>
    </FormProvider>
  );
}
