
"use client";

import { useState, useEffect } from 'react';
import { getPlantaPersonalById, updatePlantaPersonal } from '@/lib/actions';
import { PersonalForm } from '@/components/personal-form';
import type { PlantaPersonalData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";
import { useRouter, useParams, notFound } from 'next/navigation';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export default function EditPlantaPersonalPage() {
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;
  
  const [isLoading, setIsLoading] = useState(false);
  const [initialData, setInitialData] = useState<(PlantaPersonalData & { id: string }) | null>(null);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    async function fetchPersonal() {
      const personal = await getPlantaPersonalById(id);
      if (!personal) {
        notFound();
      } else {
        setInitialData(personal);
      }
      setLoadingData(false);
    }
    
    if (id) {
        fetchPersonal();
    }
  }, [id, notFound]);

  const handleSubmit = async (data: PlantaPersonalData) => {
    setIsLoading(true);
    const result = await updatePlantaPersonal(id, data);
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Registro Actualizado",
        description: `Los datos de ${data.nombres} ${data.apellidos} han sido actualizados.`,
      });
      router.push('/admin/planta-personal');
    } else {
      toast({
        title: "Error al Actualizar",
        description: result.error || "No se pudo actualizar el registro.",
        variant: "destructive",
      });
    }
  };

  if (loadingData) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Button asChild variant="outline" className="mb-4">
        <Link href="/admin/planta-personal">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver al listado
        </Link>
      </Button>
      <Card>
        <CardHeader>
          <CardTitle>Editar Registro de Personal</CardTitle>
          <CardDescription>
            Modifica la información para {initialData?.nombres} {initialData?.apellidos}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {initialData && (
            <PersonalForm 
              onSubmit={handleSubmit} 
              isLoading={isLoading} 
              initialData={initialData}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
