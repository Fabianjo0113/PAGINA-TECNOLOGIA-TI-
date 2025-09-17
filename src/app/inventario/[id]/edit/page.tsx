
"use client";

import { useState, useEffect } from 'react';
import { InventarioEquipoForm } from '@/components/inventario-equipo-form';
import type { InventarioEquipoData } from '@/lib/schema';
import { getInventarioEquipo, updateInventarioEquipo } from '@/lib/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter, useParams, notFound } from 'next/navigation';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

export default function EditInventarioPage() {
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;
  
  const [isLoading, setIsLoading] = useState(false);
  const [initialData, setInitialData] = useState<(InventarioEquipoData & { id: string }) | null>(null);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    async function fetchEquipo() {
      if (!id) return;
      const equipo = await getInventarioEquipo(id);
      if (!equipo) {
        notFound();
      } else {
        setInitialData(equipo);
      }
      setLoadingData(false);
    }
    fetchEquipo();
  }, [id]);

  const handleSubmit = async (data: InventarioEquipoData) => {
    setIsLoading(true);
    const result = await updateInventarioEquipo(id, data);
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Equipo Actualizado",
        description: `El equipo ha sido actualizado.`,
      });
      router.push('/inventario');
    } else {
      toast({
        title: "Error al Actualizar",
        description: result.error || "No se pudo actualizar el equipo.",
        variant: "destructive",
      });
    }
  };

  if (loadingData || !initialData) {
    return (
        <div className="space-y-6">
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-96 w-full" />
            <Skeleton className="h-96 w-full" />
        </div>
    );
  }

  return (
    <div className="space-y-6">
       <Button variant="outline" asChild>
        <Link href="/inventario">
          <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Inventario
        </Link>
      </Button>
      <header>
          <h1 className="text-3xl font-bold">Editar Equipo del Inventario</h1>
          <p className="text-muted-foreground">Modifica la información del activo tecnológico.</p>
      </header>
      <InventarioEquipoForm 
        onSubmit={handleSubmit} 
        isLoading={isLoading} 
        initialData={initialData}
        isEditing={true}
      />
    </div>
  );
}

