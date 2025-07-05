
"use client";

import { InventarioEquipoForm } from '@/components/inventario-equipo-form';
import type { InventarioEquipoData } from '@/lib/schema';
import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import { saveInventarioEquipo } from '@/app/actions';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function NuevoEquipoPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  async function onSubmit(data: InventarioEquipoData) {
    setIsLoading(true);
    const result = await saveInventarioEquipo(data);
    setIsLoading(false);

    if (result.id) {
      toast({
        title: "Equipo Guardado",
        description: `El equipo "${data.nombreEquipo}" ha sido guardado en el inventario.`,
      });
      router.push('/inventario');
    } else {
      toast({
        title: "Error al Guardar",
        description: result.error || "No se pudo guardar el equipo.",
        variant: "destructive",
      });
    }
  }
  
  return (
    <div className="w-full space-y-6">
       <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Agregar Nuevo Equipo al Inventario</h1>
        <Button asChild variant="outline">
          <Link href="/inventario">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Inventario
          </Link>
        </Button>
      </div>
      <InventarioEquipoForm 
        onSubmit={onSubmit} 
        isLoading={isLoading} 
        isEditing={false}
      />
    </div>
  );
}
