"use client";

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { ArrowRight, Plane, Bus, Map, Globe } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function FinancieraConfigPage() {
  const [ambito, setAmbito] = useState<string>('intermunicipal');
  const [medio, setMedio] = useState<string>('terrestre');
  const router = useRouter();

  const handleContinue = () => {
    // Here you would typically pass the configuration to the next step,
    // for example, via query parameters.
    router.push('/financiera/viaticos');
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8">
       <header
        className="relative w-full h-52 bg-cover bg-center rounded-lg overflow-hidden flex flex-col justify-center items-center text-white"
        style={{ backgroundImage: "url('https://i.ibb.co/ZRdhRNcr/descarga-31.png')" }}
        data-ai-hint="financial planning"
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-black/20 z-0" />
        <div className="relative z-10 text-center">
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
               Configuración de Viáticos
            </h1>
            <p className="text-muted-foreground mt-2 text-white/90">
                Selecciona el tipo de viático que vas a registrar.
            </p>
        </div>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Paso 1: Define el Tipo de Viaje</CardTitle>
          <CardDescription>
            Elige el ámbito y el medio de transporte para tu solicitud de viáticos.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <Label className="text-lg font-semibold flex items-center"><Map className="mr-2 h-5 w-5 text-primary" />Ámbito del Viaje</Label>
            <RadioGroup
              value={ambito}
              onValueChange={setAmbito}
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <Label htmlFor="intermunicipal" className="flex flex-col items-start gap-3 rounded-md border p-4 hover:bg-accent hover:text-accent-foreground [&:has([data-state=checked])]:border-primary">
                 <RadioGroupItem value="intermunicipal" id="intermunicipal" />
                 <div>
                    <span className="font-semibold">Intermunicipal</span>
                    <p className="text-sm text-muted-foreground">Viajes entre municipios de la misma regional.</p>
                 </div>
              </Label>
              <Label htmlFor="interregional" className="flex flex-col items-start gap-3 rounded-md border p-4 hover:bg-accent hover:text-accent-foreground [&:has([data-state=checked])]:border-primary">
                 <RadioGroupItem value="interregional" id="interregional" />
                 <div>
                    <span className="font-semibold">Entre Regionales</span>
                    <p className="text-sm text-muted-foreground">Viajes que cruzan los límites de las regionales.</p>
                 </div>
              </Label>
            </RadioGroup>
          </div>

          <Separator />

          <div className="space-y-4">
            <Label className="text-lg font-semibold flex items-center"><Globe className="mr-2 h-5 w-5 text-primary" />Medio de Transporte</Label>
            <RadioGroup
              value={medio}
              onValueChange={setMedio}
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <Label htmlFor="terrestre" className="flex items-center gap-3 rounded-md border p-4 hover:bg-accent hover:text-accent-foreground [&:has([data-state=checked])]:border-primary">
                <Bus className="h-6 w-6" />
                <RadioGroupItem value="terrestre" id="terrestre" />
                <span className="font-semibold">Terrestre</span>
              </Label>
              <Label htmlFor="aereo" className="flex items-center gap-3 rounded-md border p-4 hover:bg-accent hover:text-accent-foreground [&:has([data-state=checked])]:border-primary">
                <Plane className="h-6 w-6" />
                <RadioGroupItem value="aereo" id="aereo" />
                <span className="font-semibold">Aéreo</span>
              </Label>
            </RadioGroup>
          </div>
        </CardContent>
      </Card>
      <div className="flex justify-end">
        <Button size="lg" onClick={handleContinue}>
            Continuar al Formulario
            <ArrowRight className="ml-2 h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
