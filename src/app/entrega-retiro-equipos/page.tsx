"use client";

import React, { useState } from 'react';
import { AppShell } from '@/components/app-shell';
import StepsTop from '@/components/ui/StepsTop';
import Paso1Identificacion from '@/components/actas/Paso1Identificacion';
import Paso2Equipo from '@/components/actas/Paso2Equipo';
import Paso3Firmas from '@/components/actas/Paso3Firmas';
import { useActa } from '@/store/actaStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/page-header';
import { saveEntregaRetiroActa } from '@/lib/actions/actas-entrega-retiro';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

function CreateEntregaRetiroActaPageComponent() {
  const { paso, setPaso, estado, data, setEstado, actaId, setActaId } = useActa();
  const { toast } = useToast();
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveDraft = async () => {
    setIsSaving(true);
    const result = await saveEntregaRetiroActa(data as any);
    setIsSaving(false);
    if (result.id) {
        if (!actaId) setActaId(result.id);
        toast({ title: 'Borrador Guardado', description: 'El acta ha sido guardada como borrador.' });
    } else {
        toast({ title: 'Error al Guardar Borrador', description: result.error, variant: 'destructive' });
    }
  };

  const handleNextStep = () => {
    // Aquí podrías agregar validaciones por paso si fuera necesario
    setPaso(Math.min(paso + 1, 3) as any);
  };
  
  const handlePrevStep = () => {
    setPaso(Math.max(paso - 1, 1) as any);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Actas TIC – FOR‑TIC‑07"
        description="Módulo oficial para la gestión de actas de entrega, retiro y reubicación de equipos."
      />
      <div className="flex justify-end items-center gap-2">
        <Badge>Estado: {estado}</Badge>
        <Badge variant="secondary">Tipo: {data.tipoActa}</Badge>
      </div>

      <StepsTop paso={paso} setPaso={setPaso}/>

      <Card>
        <CardContent className="p-4">
          {paso === 1 && <Paso1Identificacion />}
          {paso === 2 && <Paso2Equipo />}
          {paso === 3 && <Paso3Firmas />}
        </CardContent>
        <div className="p-4">
            <Progress value={paso * 33.3} />
        </div>
        <CardFooter className="flex justify-between">
          <Button variant="outline" disabled={paso === 1} onClick={handlePrevStep}>
            Atrás
          </Button>

          <div className="flex gap-2">
            <Button variant="secondary" onClick={handleSaveDraft} disabled={isSaving}>
              {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Guardar borrador
            </Button>

            {paso < 3 && (
              <Button onClick={handleNextStep}>
                Continuar
              </Button>
            )}
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}

export default function CreateEntregaRetiroActaPage() {
    return (
        <AppShell>
            <CreateEntregaRetiroActaPageComponent />
        </AppShell>
    );
}
