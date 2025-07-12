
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
        if (userProfile) {
          setInitialData({
            nombreTrabajador: userProfile.displayName || '',
            documentoIdentidad: userProfile.documentoIdentidad || '',
            cargo: userProfile.cargo || '',
            dependencia: userProfile.dependencia || '',
            nombreSuperior: userProfile.nombreSuperior || '',
            firmaSolicitanteNombre: userProfile.displayName || '',
          });
        }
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
  
  return <ViaticosForm onSubmit={handleSubmit} isLoading={isLoading} initialData={initialData || {}} />;
}
