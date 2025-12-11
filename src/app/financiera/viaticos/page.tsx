
"use client";

import React, { Suspense, useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ViaticosForm } from '@/components/viaticos-form';
import { Loader2 } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { type ViaticosData, type PlantaPersonalData } from '@/lib/schema';
import { saveViatico, getPlantaPersonal, getViaticosData } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';

function ViaticosPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Preload data
  const [plantaPersonal, setPlantaPersonal] = useState<(PlantaPersonalData & { id: string })[]>([]);
  const [allViaticosData, setAllViaticosData] = useState<any[]>([]);
  const [isDataLoading, setIsDataLoading] = useState(true);

  const ambito = searchParams.get('ambito') as 'regional' | 'interregional' | undefined;
  const aplicaHotel = searchParams.get('aplicaHotel') === 'true';
  const aplicaAlimentacion = searchParams.get('aplicaAlimentacion') === 'true';
  const municipioDestino = searchParams.get('municipioDestino');

  const preloadData = useCallback(async () => {
    setIsDataLoading(true);
    try {
      const [personalData, viaticosData] = await Promise.all([
        getPlantaPersonal(),
        getViaticosData(),
      ]);
      setPlantaPersonal(personalData || []);
      setAllViaticosData(viaticosData || []);
    } catch (error) {
      console.error("Failed to preload data:", error);
      toast({ title: "Error", description: "No se pudieron cargar los datos necesarios para el formulario.", variant: "destructive" });
    } finally {
      setIsDataLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    preloadData();
  }, [preloadData]);
  

  const handleSubmit = async (data: ViaticosData) => {
    setIsSubmitting(true);
    const result = await saveViatico(data);
    setIsSubmitting(false);

    if (result.id) {
        toast({
          title: "Solicitud de Viático Creada",
          description: `Tu solicitud ha sido registrada con el consecutivo: ${result.consecutivoPlaceholder}.`,
        });
        router.push('/financiera/viaticos/gestion');
    } else {
        toast({
          title: "Error al Guardar",
          description: result.error || "No se pudo guardar la solicitud.",
          variant: "destructive",
        });
    }
  };

  if (isDataLoading) {
    return <div className="flex items-center justify-center h-96"><Loader2 className="h-8 w-8 animate-spin"/></div>;
  }

  return (
    <div className="space-y-6">
        <PageHeader
            title="Nueva Solicitud de Viáticos"
            description="Sigue los pasos para completar tu solicitud."
            className="p-3 text-xs"
        />
        <ViaticosForm
            onSubmit={handleSubmit}
            isLoading={isSubmitting}
            ambito={ambito}
            aplicaHotel={aplicaHotel}
            aplicaAlimentacion={aplicaAlimentacion}
            municipioDestino={municipioDestino}
            plantaPersonal={plantaPersonal}
            allViaticosData={allViaticosData}
        />
    </div>
  );
}

export default function ViaticosPage() {
    return (
        <Suspense fallback={<div className="flex items-center justify-center h-96"><Loader2 className="h-8 w-8 animate-spin"/></div>}>
            <ViaticosPageContent />
        </Suspense>
    );
}
