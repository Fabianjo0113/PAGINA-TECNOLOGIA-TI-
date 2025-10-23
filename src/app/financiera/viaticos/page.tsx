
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
      <header className="flex items-center gap-2">
        <h1 className="text-2xl font-bold tracking-tight">Nueva Solicitud de Viáticos</h1>
         <Dialog>
            <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                    <Info className="h-5 w-5 text-muted-foreground" />
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Nueva Solicitud</DialogTitle>
                    <DialogDescription>
                        Sigue los pasos para completar tu solicitud.
                    </DialogDescription>
                </DialogHeader>
                 <DialogFooter>
                    <DialogClose asChild>
                        <Button type="button">Cerrar</Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
          </Dialog>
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
