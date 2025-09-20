"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from "@/hooks/use-toast";
import { type InformeTecnicoData } from "@/lib/schema";
import { saveInformeTecnico } from "@/lib/actions";
import { InformeTecnicoForm } from '@/components/informe-tecnico-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function CreateInformeTecnicoPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (data: InformeTecnicoData) => {
    setIsSaving(true);
    
    const result = await saveInformeTecnico(data);
    setIsSaving(false);
    
    if (result.id) {
        toast({
            title: "Informe Guardado",
            description: `El informe técnico ${result.consecutivoPlaceholder} ha sido creado.`,
        });
        router.push(`/gestion-actas/informe-tecnico/historial`);
    } else {
        toast({
            title: "Error al Guardar",
            description: result.error || "No se pudo crear el informe técnico.",
            variant: "destructive",
        });
        console.error("Validation issues:", result.issues);
    }
  };

  return (
    <div className="w-full space-y-4">
        <Button asChild variant="outline" className="mb-4">
            <Link href="/gestion-actas/informe-tecnico/historial">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Volver al historial
            </Link>
        </Button>
       <h1 className="text-3xl font-bold">Informe Técnico</h1>
       <InformeTecnicoForm 
        onSubmit={handleSubmit} 
        isLoading={isSaving} 
      />
    </div>
  );
}
