"use client";

import React, { useState } from 'react';
import { AppShell } from '@/components/app-shell';
import Paso1Identificacion from '@/components/actas/Paso1Identificacion';
import Paso2Equipo from '@/components/actas/Paso2Equipo';
import Paso3Firmas from '@/components/actas/Paso3Firmas';
import { useActa } from '@/store/actaStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { saveEntregaRetiroActa } from '@/lib/actions/actas-entrega-retiro';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { Loader2, ArrowLeft, ArrowRight } from 'lucide-react';
import { PageToolbar } from '@/components/ui/PageToolbar';
import StepsTop from '@/components/ui/StepsTop';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import type { TipoActa } from '@/lib/schema';

function CreateEntregaRetiroActaPageComponent() {
  const { paso, setPaso, estado, data, setEstado, actaId, setActaId, setTipo } = useActa();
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
    setPaso(Math.min(paso + 1, 3) as any);
  };
  
  const handlePrevStep = () => {
    setPaso(Math.max(paso - 1, 1) as any);
  };

  return (
    <div className="space-y-4">
      <PageToolbar
        tipo={data.tipo as "ENTREGA" | "RETIRO" | "REUBICACION"}
        estado={estado}
      />
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex-1 w-full">
          <StepsTop paso={paso} setPaso={setPaso} />
        </div>
        <div className="flex items-center gap-4 pl-0 md:pl-8">
            <Label>Tipo de Acta</Label>
            <RadioGroup onValueChange={(t) => setTipo(t as any)} value={data.tipo || ''} className="flex items-center space-x-4">
                <div className="flex items-center space-x-2"><RadioGroupItem value="ENTREGA" id="r1-toolbar" /><Label htmlFor="r1-toolbar" className="font-normal cursor-pointer">Entrega</Label></div>
                <div className="flex items-center space-x-2"><RadioGroupItem value="RETIRO" id="r2-toolbar" /><Label htmlFor="r2-toolbar" className="font-normal cursor-pointer">Retiro</Label></div>
                <div className="flex items-center space-x-2"><RadioGroupItem value="REUBICACION" id="r3-toolbar" /><Label htmlFor="r3-toolbar" className="font-normal cursor-pointer">Reubicación</Label></div>
            </RadioGroup>
        </div>
      </div>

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
            <ArrowLeft className="mr-2 h-4 w-4" />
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
                <ArrowRight className="ml-2 h-4 w-4" />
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
    )
}
