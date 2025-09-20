
"use client";

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { ArrowRight, Plane, Bus, Map, Globe, DollarSign, Utensils, Hotel } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { transporteUrbanoData, alimentacionData } from '@/lib/viaticos-data';
import { cn } from '@/lib/utils';
import { useToast } from "@/hooks/use-toast";


export default function FinancieraConfigPage() {
  const [ambito, setAmbito] = useState<string>('intermunicipal');
  const [medio, setMedio] = useState<string>('terrestre');
  const [transporteUrbano, setTransporteUrbano] = useState('');
  const [alimentacion, setAlimentacion] = useState('');
  const [aplicaAereo, setAplicaAereo] = useState(false);
  const [aplicaAlimentacion, setAplicaAlimentacion] = useState(false);
  const [aplicaHotel, setAplicaHotel] = useState(false);

  const router = useRouter();
  const { toast } = useToast();

  const handleContinue = () => {
    // Validation logic
    if (ambito === 'interregional') {
        if (!transporteUrbano) {
            toast({
                title: "Campo requerido",
                description: "Por favor, selecciona una ciudad para el transporte urbano.",
                variant: "destructive",
            });
            return;
        }
        if (aplicaAlimentacion && !alimentacion) {
            toast({
                title: "Campo requerido",
                description: "Has indicado que aplica alimentación, por favor selecciona una ciudad.",
                variant: "destructive",
            });
            return;
        }
    }

    // Pass the configuration to the next step via query parameters.
    const query = new URLSearchParams({
      ambito,
      medio,
    });
    
    if (ambito === 'interregional') {
        query.set('transporteUrbano', transporteUrbano);
        query.set('aplicaAlimentacion', String(aplicaAlimentacion));
        if (aplicaAlimentacion && alimentacion) query.set('alimentacion', alimentacion);
        query.set('aplicaAereo', String(aplicaAereo));
        query.set('aplicaHotel', String(aplicaHotel));
    }

    router.push(`/financiera/viaticos?${query.toString()}`);
  };

  const showInterregionalOptions = ambito === 'interregional';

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
          
           <div className={cn("space-y-6 transition-all duration-300 ease-in-out", showInterregionalOptions ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0 overflow-hidden')}>
                <Separator />
                <Label className="text-lg font-semibold flex items-center"><DollarSign className="mr-2 h-5 w-5 text-primary" />Tarifas Especiales (Entre Regionales)</Label>
                
                <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 items-end">
                        <div className="space-y-2">
                            <Label htmlFor="transporteUrbano" className="flex items-center"><Bus className="mr-2 h-4 w-4"/>Transporte Urbano</Label>
                            <Select value={transporteUrbano} onValueChange={setTransporteUrbano}>
                                <SelectTrigger id="transporteUrbano"><SelectValue placeholder="Seleccionar ciudad..." /></SelectTrigger>
                                <SelectContent>
                                    {transporteUrbanoData.map(item => (
                                        <SelectItem key={item.ciudad} value={item.ciudad}>{item.ciudad}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex items-center space-x-2">
                            <Switch id="aplicaAlimentacion" checked={aplicaAlimentacion} onCheckedChange={setAplicaAlimentacion} />
                            <Label htmlFor="aplicaAlimentacion" className="flex items-center"><Utensils className="mr-2 h-4 w-4"/>¿Aplica alimentación?</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <Switch id="aplicaHotel" checked={aplicaHotel} onCheckedChange={setAplicaHotel} />
                            <Label htmlFor="aplicaHotel" className="flex items-center"><Hotel className="mr-2 h-4 w-4"/>¿Aplica Hotel?</Label>
                        </div>
                    </div>
                     {aplicaAlimentacion && (
                        <div className="space-y-2">
                            <Label htmlFor="alimentacion" className="text-sm font-medium text-muted-foreground">Ciudad para Alimentación</Label>
                            <Select value={alimentacion} onValueChange={setAlimentacion}>
                                <SelectTrigger id="alimentacion"><SelectValue placeholder="Seleccionar ciudad para alimentación..." /></SelectTrigger>
                                <SelectContent>
                                    {alimentacionData.map(item => (
                                        <SelectItem key={item.ciudad} value={item.ciudad}>{item.ciudad}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}
                </div>

           </div>

          <Separator />

          <div className="space-y-4">
            <Label className="text-lg font-semibold flex items-center"><Globe className="mr-2 h-5 w-5 text-primary" />Medio de Transporte Principal</Label>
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
