
"use client";

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ViaticosForm } from '@/components/viaticos-form';
import { useAuth } from '@/hooks/use-auth';
import { getPlantaPersonal, getViaticosData, saveViatico } from '@/lib/actions';
import { useState, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import type { PlantaPersonalData, ViaticosData } from '@/lib/schema';
import { AppShell } from '@/components/app-shell';
import React from 'react';
import { useToast } from '@/hooks/use-toast';

function SolicitudViaticosPageComponent() {
  const { user, userProfile } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();
  
  const [plantaPersonal, setPlantaPersonal] = useState<(PlantaPersonalData & { id: string; })[]>([]);
  const [allViaticosData, setAllViaticosData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const ambito = searchParams.get('ambito') as 'regional' | 'interregional' | undefined;
  const municipioDestino = searchParams.get('municipioDestino');
  const descripcion = searchParams.get('descripcion');
  const fechaSalida = searchParams.get('fechaSalida');
  const fechaRetorno = searchParams.get('fechaRetorno');
  const sourceTaskId = searchParams.get('sourceTaskId');
  const aplicaHotel = searchParams.get('aplicaHotel') === 'true';
  const aplicaAlimentacion = searchParams.get('aplicaAlimentacion') === 'true';
  const aplicaTransporte = searchParams.get('aplicaTransporte') === 'true';
  const aplicaViaticoSinPernotar = searchParams.get('aplicaViaticoSinPernotar') === 'true';

  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const loadData = async () => {
        setLoading(true);
        const [personal, viaticosRates] = await Promise.all([
            getPlantaPersonal(),
            getViaticosData()
        ]);
        setPlantaPersonal(personal);
        setAllViaticosData(viaticosRates);
        setLoading(false);
    }
    loadData();
  }, []);

  const handleSaveViatico = async (data: ViaticosData) => {
    setIsSaving(true);
    const result = await saveViatico(data);
    setIsSaving(false);
    if (result.id && result.consecutivoPlaceholder) {
        toast({ title: "Solicitud Enviada", description: `Tu solicitud de viático (${result.consecutivoPlaceholder}) ha sido registrada.` });
        router.push(`/financiera/viaticos/solicitud/success?consecutivo=${result.consecutivoPlaceholder}`);
    } else {
        toast({ title: "Error al Guardar", description: result.error || "No se pudo guardar la solicitud.", variant: "destructive" });
    }
  };


  if (loading || !userProfile) {
      return (
          <div className="flex items-center justify-center min-h-[400px]">
              <Loader2 className="h-10 w-10 animate-spin text-primary" />
          </div>
      );
  }

  return (
    <ViaticosForm 
        onSubmit={handleSaveViatico}
        isLoading={isSaving}
        plantaPersonal={plantaPersonal}
        allViaticosData={allViaticosData}
        ambito={ambito}
        municipioDestino={municipioDestino}
        descripcion={descripcion}
        fechaSalida={fechaSalida}
        fechaRetorno={fechaRetorno}
        sourceTaskId={sourceTaskId}
        aplicaHotel={aplicaHotel}
        aplicaAlimentacion={aplicaAlimentacion}
        aplicaTransporte={aplicaTransporte}
        aplicaViaticoSinPernotar={aplicaViaticoSinPernotar}
    />
  );
}


export default function SolicitudViaticosPage() {
    return (
        <AppShell>
            <React.Suspense fallback={<div className="flex items-center justify-center min-h-[400px]"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>}>
                <SolicitudViaticosPageComponent />
            </React.Suspense>
        </AppShell>
    );
}

