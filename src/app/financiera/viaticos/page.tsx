
"use client";

import { useState, useRef, Suspense } from 'react';
import { ViaticosForm } from '@/components/viaticos-form';
import type { ViaticosData } from '@/lib/schema';
import { saveViatico } from '@/lib/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

function ViaticosPageContent() {
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  
  const ambito = searchParams.get('ambito') || 'intermunicipal';
  const transporteUrbanoConfig = searchParams.get('transporteUrbano');
  const aplicaAlimentacion = searchParams.get('aplicaAlimentacion') === 'true';
  const alimentacionConfig = aplicaAlimentacion ? searchParams.get('alimentacion') : null;
  const aplicaHotel = searchParams.get('aplicaHotel') === 'true';

  const handleFinalSubmit = async (data: ViaticosData) => {
    setIsLoading(true);
    const result = await saveViatico(data);
    
    if (result.id && result.consecutivoPlaceholder) {
      toast({
        title: "Viático Guardado",
        description: `El viático ha sido guardado con consecutivo: ${result.consecutivoPlaceholder}.`,
      });
      router.push(`/financiera/viaticos/${result.id}`);
    } else {
      toast({
        title: "Error al Guardar",
        description: result.error || "No se pudo guardar el viático.",
        variant: "destructive",
      });
    }
     setIsLoading(false);
  };

  return (
    <div className="space-y-6">
        <Button asChild variant="outline" className="mb-4">
            <Link href="/financiera/viaticos/historial">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Volver al historial
            </Link>
        </Button>
      <header
        className="relative w-full h-52 bg-cover bg-center rounded-lg overflow-hidden flex flex-col justify-center items-center text-white"
        style={{ backgroundImage: "url('https://i.ibb.co/ZRdhRNcr/descarga-31.png')" }}
        data-ai-hint="financial chart"
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-black/20 z-0" />
        <div className="relative z-10 text-center">
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
               Nueva Solicitud de Viáticos
            </h1>
            <p className="text-muted-foreground mt-2 text-white/90">
                Sigue los pasos para completar tu solicitud.
            </p>
        </div>
      </header>
      <ViaticosForm 
        onSubmit={handleFinalSubmit} 
        isLoading={isLoading}
        ambito={ambito}
        transporteUrbanoConfig={transporteUrbanoConfig}
        alimentacionConfig={alimentacionConfig}
        aplicaHotel={aplicaHotel}
      />
    </div>
  );
}


export default function ViaticosPage() {
    return (
        <Suspense fallback={<div>Cargando...</div>}>
            <ViaticosPageContent />
        </Suspense>
    );
}
