"use client";

import { useState, useRef, Suspense } from 'react';
import { ViaticosForm } from '@/components/viaticos-form';
import type { ViaticosData } from '@/lib/schema';
import { saveViatico } from '@/lib/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Info } from 'lucide-react';
import Link from 'next/link';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PageHeader } from '@/components/page-header';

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
      router.push(`/financiera/viaticos/gestion`);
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
      <div className="flex items-center justify-between">
        <PageHeader
            title="Nueva Solicitud de Viáticos"
            description="Sigue los pasos para completar tu solicitud."
        />
        <Button asChild variant="outline">
          <Link href="/financiera">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Paso 1
          </Link>
        </Button>
      </div>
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
