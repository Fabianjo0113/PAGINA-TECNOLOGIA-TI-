"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from "@/hooks/use-toast";
import { type InformeTecnicoData } from "@/lib/schema";
import { saveInformeTecnico } from "@/lib/actions/informes-tecnicos";
import { InformeTecnicoForm } from '@/components/informe-tecnico-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { AppShell } from '@/components/app-shell';

function CreateInformeTecnicoPageComponent() {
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
    <div className="w-full space-y-6">
       <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Informe Técnico</h1>
        <p className="text-muted-foreground">Registra un nuevo informe técnico de diagnóstico.</p>
      </header>
       <InformeTecnicoForm 
        onSubmit={handleSubmit} 
        isLoading={isSaving} 
      />
    </div>
  );
}

export default function CreateInformeTecnicoPage() {
    return (
        <AppShell>
            <CreateInformeTecnicoPageComponent />
        </AppShell>
    );
}
