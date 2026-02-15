"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { PersonalForm } from '@/components/personal-form';
import type { PlantaPersonalData } from '@/lib/schema';
import { savePlantaPersonal } from '@/lib/actions/planta-personal';
import { useToast } from "@/hooks/use-toast";
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { AppShell } from '@/components/app-shell';

function NewPlantaPersonalPageComponent() {
  const { toast } = useToast();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (data: PlantaPersonalData) => {
    setIsLoading(true);
    const result = await savePlantaPersonal(data);
    setIsLoading(false);

    if (result.id) {
      toast({
        title: "Registro Creado",
        description: `El registro para ${data.nombres} ${data.apellidos} ha sido creado.`,
      });
      router.push('/admin/planta-personal');
    } else {
      toast({
        title: "Error al Crear",
        description: result.error || "No se pudo crear el registro.",
        variant: "destructive",
      });
    }
  };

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
          <CardTitle>Añadir Nuevo Funcionario</CardTitle>
          <CardDescription>
            Completa los datos para registrar un nuevo empleado en la planta de personal.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PersonalForm 
            onSubmit={handleSubmit} 
            isLoading={isLoading} 
          />
        </CardContent>
      </Card>
    </div>
  );
}

export default function NewPlantaPersonalPage() {
    return (
        <AppShell>
            <NewPlantaPersonalPageComponent />
        </AppShell>
    );
}
