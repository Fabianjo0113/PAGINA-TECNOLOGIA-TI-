
"use client";

import { useState, useEffect } from 'react';
import { getViatico, updateViatico } from '@/lib/actions';
import { ViaticosForm } from '@/components/viaticos-form';
import type { ViaticosData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";
import { useRouter, notFound, useParams } from 'next/navigation';
import { Loader2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function EditViaticoPage() {
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [isLoading, setIsLoading] = useState(false);
  const [initialData, setInitialData] = useState<(ViaticosData & { id: string }) | null>(null);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    async function fetchViatico() {
      if (!id) return;
      const viatico = await getViatico(id);
      if (!viatico || viatico.status !== 'Rechazado') {
        notFound();
      } else {
        setInitialData(viatico);
      }
      setLoadingData(false);
    }
    fetchViatico();
  }, [id]);

  const handleSubmit = async (data: ViaticosData) => {
    setIsLoading(true);
    const result = await updateViatico(id, data);
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Viático Actualizado y Reenviado",
        description: `El viático ${initialData?.consecutivo || id} ha sido actualizado y puesto en estado 'Pendiente'.`,
      });
      router.push(`/financiera/viaticos/historial`);
    } else {
      toast({
        title: "Error al Actualizar",
        description: result.error || "No se pudo actualizar el viático.",
        variant: "destructive",
      });
    }
  };
  
  if (loadingData || !initialData) {
      return (
        <div className="flex items-center justify-center min-h-[400px]">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
        </div>
      );
  }

  return (
    <div className="space-y-6">
        <Button variant="outline" asChild className="mb-4">
            <Link href="/financiera/viaticos/historial">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Volver al historial
            </Link>
        </Button>
        <header
            className="relative w-full h-52 bg-cover bg-center rounded-lg overflow-hidden flex flex-col justify-center items-center text-white"
            style={{ backgroundImage: "url('https://i.ibb.co/ZRdhRNcr/descarga-31.png')" }}
            data-ai-hint="financial planning"
        >
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-black/20 z-0" />
            <div className="relative z-10 text-center">
                <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
                    Editar Viático Rechazado: {initialData?.consecutivo}
                </h1>
                <p className="text-muted-foreground mt-2 text-white/90 max-w-xl">
                    Motivo del rechazo: <span className="italic">{initialData.rejectionReason || 'No especificado.'}</span>
                </p>
            </div>
        </header>
      <ViaticosForm 
        onSubmit={handleSubmit} 
        isLoading={isLoading} 
        initialData={{
            ...initialData,
            fecha: new Date(initialData.fecha!),
            items: initialData.items.map(item => ({
                ...item,
                fechaSalida: item.fechaSalida ? new Date(item.fechaSalida) : null,
                fechaRetorno: item.fechaRetorno ? new Date(item.fechaRetorno) : null,
            }))
        }}
        ambito="intermunicipal" // Provide a default or derive from data if available
        transporteUrbanoConfig={null}
        alimentacionConfig={null}
        aplicaHotel={false}
      />
    </div>
  );
}

    