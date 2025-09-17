
"use client";

import { InventarioEquipoForm } from '@/components/inventario-equipo-form';
import { type InventarioEquipoData } from '@/lib/schema';
import { saveInventarioEquipo } from '@/lib/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function NewInventarioEquipoPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (data: InventarioEquipoData) => {
    setIsLoading(true);
    const result = await saveInventarioEquipo(data);
    setIsLoading(false);

    if (result.id) {
      toast({
        title: "Equipo Creado",
        description: `El equipo ha sido añadido al inventario exitosamente.`,
      });
      router.push('/inventario');
    } else {
      toast({
        title: "Error al Crear",
        description: result.error || "No se pudo añadir el equipo al inventario.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold">Añadir Nuevo Equipo al Inventario</h1>
        <p className="text-muted-foreground">Complete los campos para registrar un nuevo activo tecnológico.</p>
      </header>
      <InventarioEquipoForm onSubmit={handleSubmit} isLoading={isLoading} />
    </div>
  );
}
