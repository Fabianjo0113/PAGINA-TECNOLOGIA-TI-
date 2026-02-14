"use client";
import React from 'react';
import { Badge } from '@/components/ui/badge';
import StepsTop from '@/components/ui/StepsTop';
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import type { TipoActa } from '@/lib/schema';

interface PageToolbarProps {
  tipo: "ENTREGA" | "RETIRO" | "REUBICACION";
  onChangeTipo: (tipo: TipoActa) => void;
  pasoActivo: 1 | 2 | 3;
  estado?: string;
  onSetPaso?: (paso: number) => void;
}

export function PageToolbar({ tipo, onChangeTipo, pasoActivo, estado, onSetPaso }: PageToolbarProps) {
  return (
    <div className="sticky top-0 z-50 bg-background shadow-sm -mx-4 lg:-mx-8 -mt-4 lg:-mt-8 p-4 md:p-6 lg:p-8 mb-4 border-b">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h1 className="text-xl font-semibold">Actas TIC – FOR‑TIC‑07</h1>
          <p className="text-sm text-muted-foreground">Módulo oficial para la gestión de actas de entrega, retiro y reubicación de equipos.</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {estado && <Badge>Estado: {estado}</Badge>}
        </div>
      </div>
      
      <div className="flex flex-col md:flex-row items-center justify-between mt-4 gap-4">
        <div className="flex-1 w-full">
          <StepsTop paso={pasoActivo} setPaso={onSetPaso} />
        </div>
        <div className="flex items-center gap-4 pl-0 md:pl-8">
            <Label>Tipo de Acta</Label>
            <RadioGroup onValueChange={onChangeTipo} value={tipo || ''} className="flex items-center space-x-4">
                <div className="flex items-center space-x-2"><RadioGroupItem value="ENTREGA" id="r1-toolbar" /><Label htmlFor="r1-toolbar" className="font-normal cursor-pointer">Entrega</Label></div>
                <div className="flex items-center space-x-2"><RadioGroupItem value="RETIRO" id="r2-toolbar" /><Label htmlFor="r2-toolbar" className="font-normal cursor-pointer">Retiro</Label></div>
                <div className="flex items-center space-x-2"><RadioGroupItem value="REUBICACION" id="r3-toolbar" /><Label htmlFor="r3-toolbar" className="font-normal cursor-pointer">Reubicación</Label></div>
            </RadioGroup>
        </div>
      </div>
    </div>
  );
}
