
"use client";

import { useState, useEffect } from 'react';
import { getInventarioEquipo, updateInventarioEquipo } from '@/app/actions';
import type { InventarioEquipoData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";
import { useRouter, useParams, notFound } from 'next/navigation';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { InventarioEquipoForm } from '@/components/inventario-equipo-form';

export default function EditInventarioPage() {
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [isLoading, setIsLoading] = useState(false);
  const [initialData, setInitialData] = useState<InventarioEquipoData | null>(null);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    async function fetchItem() {
      if (!id) return;
      const item = await getInventarioEquipo(id);
      if (!item) {
        notFound();
      } else {
        setInitialData(item);
      }
      setLoadingData(false);
    }
    fetchItem();
  }, [id]);

  const handleSubmit = async (data: InventarioEquipoData) => {
    setIsLoading(true);
    const result = await updateInventarioEquipo(id, data);
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Equipo Actualizado",
        description: `El equipo "${data.nombreEquipo}" ha sido actualizado.`,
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
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <Button variant="outline" asChild>
        <Link href="/inventario">
          <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Inventario
        </Link>
      </Button>
      <InventarioEquipoForm 
        onSubmit={handleSubmit} 
        isLoading={isLoading} 
        initialData={initialData}
        isEditing={true}
      />
    </div>
  );
}
