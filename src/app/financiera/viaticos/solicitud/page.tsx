
"use client";

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ViaticosForm } from '@/components/viaticos-form';
import type { ViaticosData, PlantaPersonalData } from '@/lib/schema';
import { saveViatico, getViaticosData } from '@/lib/actions/viaticos';
import { getPlantaPersonal } from '@/lib/actions/planta-personal';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { AppShell } from '@/components/app-shell';

function CreateViaticoPageContent() {
    const { toast } = useToast();
    const router = useRouter();
    const searchParams = useSearchParams();

    const [isLoading, setIsLoading] = React.useState(false);
    const [initialDataLoading, setInitialDataLoading] = React.useState(true);
    const [plantaPersonal, setPlantaPersonal] = React.useState<(PlantaPersonalData & { id: string })[]>([]);
    const [allViaticosData, setAllViaticosData] = React.useState<any[]>([]);

    React.useEffect(() => {
        async function loadData() {
            const [personal, viaticosData] = await Promise.all([
                getPlantaPersonal(),
                getViaticosData()
            ]);
            setPlantaPersonal(personal);
            setAllViaticosData(viaticosData);
            setInitialDataLoading(false);
        }
        loadData();
    }, []);

    const ambito = searchParams.get('ambito') as 'regional' | 'interregional' | undefined;
    const aplicaHotel = searchParams.get('aplicaHotel') === 'true';
    const aplicaAlimentacion = searchParams.get('aplicaAlimentacion') === 'true';
    const aplicaTransporte = searchParams.get('aplicaTransporte') === 'true';
    const aplicaViaticoSinPernotar = searchParams.get('aplicaViaticoSinPernotar') === 'true';
    const municipioDestino = searchParams.get('municipioDestino');

    const handleSubmit = async (data: ViaticosData) => {
        setIsLoading(true);
        const result = await saveViatico(data);
        setIsLoading(false);

        if (result.id) {
            toast({
                title: "Solicitud de Viático Guardada",
                description: `La solicitud ha sido guardada con consecutivo: ${result.consecutivoPlaceholder || 'N/A'}`,
            });
            router.push('/financiera/viaticos/historial');
        } else {
            toast({
                title: "Error al Guardar",
                description: result.error || "No se pudo guardar la solicitud.",
                variant: "destructive",
            });
             if (result.issues) {
                console.error("Validation Issues:", result.issues);
            }
        }
    };

    if (initialDataLoading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
            </div>
        );
    }
    
    return (
        <div className="main-unified-container">
           <PageHeader
                title="Diligenciar Solicitud de Viático"
                description="Completa la información del solicitante, itinerario y costos del viaje."
                className="mb-4 px-6"
            />
            <ViaticosForm
                onSubmit={handleSubmit}
                isLoading={isLoading}
                ambito={ambito}
                aplicaHotel={aplicaHotel}
                aplicaAlimentacion={aplicaAlimentacion}
                aplicaTransporte={aplicaTransporte}
                aplicaViaticoSinPernotar={aplicaViaticoSinPernotar}
                municipioDestino={municipioDestino}
                plantaPersonal={plantaPersonal}
                allViaticosData={allViaticosData}
            />
        </div>
    );
}

export default function CreateViaticoPage() {
    return (
        <AppShell>
            <Suspense fallback={<div className="flex justify-center items-center h-full"><Loader2 className="h-8 w-8 animate-spin"/></div>}>
                <CreateViaticoPageContent />
            </Suspense>
        </AppShell>
    );
}
