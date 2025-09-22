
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
import { viaticosData } from '@/lib/viaticos-data';
import { cn } from '@/lib/utils';
import { useToast } from "@/hooks/use-toast";
import { Input } from '@/components/ui/input';


export default function FinancieraConfigPage() {
  const [ambito, setAmbito] = useState<string>('intermunicipal');
  const [medio, setMedio] = useState<string>('terrestre');
  const [transporteUrbano, setTransporteUrbano] = useState('');
  const [alimentacion, setAlimentacion] = useState('');
  const [aplicaAlimentacion, setAplicaAlimentacion] = useState(false);
  const [aplicaHotel, setAplicaHotel] = useState(false);
  const [aplicaAereo, setAplicaAereo] = useState(false);

  const router = useRouter();
  const { toast } = useToast();

  const handleContinue = () => {
    if ((ambito === 'interregional' || ambito === 'intermunicipal' || ambito === 'ciudad_principal') && !transporteUrbano) {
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
            description: "Por favor, selecciona una ciudad para la alimentación.",
            variant: "destructive",
        });
        return;
    }

    const query = new URLSearchParams({
      ambito,
      medio: (ambito === 'ciudad_principal' && aplicaAereo) ? 'aereo' : 'terrestre',
    });
    
    if (ambito === 'interregional' || ambito === 'intermunicipal' || ambito === 'ciudad_principal') {
        query.set('transporteUrbano', transporteUrbano);
        query.set('aplicaAlimentacion', String(aplicaAlimentacion));
        if (aplicaAlimentacion && alimentacion) query.set('alimentacion', alimentacion);
        query.set('aplicaAereo', String(aplicaAereo));
        query.set('aplicaHotel', String(aplicaHotel));
    }

    router.push(`/financiera/viaticos?${query.toString()}`);
  };
  
  const showTarifasEspeciales = ambito === 'interregional' || ambito === 'intermunicipal' || ambito === 'ciudad_principal';
  
  const allMunicipios = [...new Set(viaticosData.map(item => item.municipio))];
  const ciudadesPrincipales = ['CARTAGENA', 'BARRANQUILLA', 'SANTA MARTA', 'MONTERIA', 'SINCELEJO', 'EL CARMEN DE BOLIVAR', 'MAGANGUE', 'BOGOTA'];

  const getOptionsForAmbito = () => {
    return ambito === 'ciudad_principal' ? ciudadesPrincipales : allMunicipios;
  }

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
              <Label htmlFor="ciudad_principal" className="flex flex-col items-start gap-3 rounded-md border p-4 hover:bg-accent hover:text-accent-foreground [&:has([data-state=checked])]:border-primary">
                 <RadioGroupItem value="ciudad_principal" id="ciudad_principal" />
                 <div>
                    <span className="font-semibold">CIUDAD PRINCIPAL</span>
                    <p className="text-sm text-muted-foreground">Viajes que cruzan los límites de las regionales.</p>
                 </div>
              </Label>
            </RadioGroup>
          </div>
          
           <div className={cn("space-y-4 transition-all duration-300 ease-in-out", showTarifasEspeciales ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0 overflow-hidden')}>
                <Separator />
                <Label className="text-lg font-semibold flex items-center"><DollarSign className="mr-2 h-5 w-5 text-primary" />Tarifas Especiales</Label>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4 items-end">
                    <div className="space-y-2">
                        <Label htmlFor="transporteUrbano" className="flex items-center"><Bus className="mr-2 h-4 w-4"/>Transporte Urbano</Label>
                        <Select
                          value={transporteUrbano}
                          onValueChange={setTransporteUrbano}
                        >
                          <SelectTrigger id="transporteUrbano">
                            <SelectValue placeholder="Seleccionar municipio..." />
                          </SelectTrigger>
                          <SelectContent>
                            {getOptionsForAmbito().sort().map(municipio => (
                                <SelectItem key={`transporte-${municipio}`} value={municipio}>{municipio}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                    </div>

                    <div className="flex items-center space-x-2 justify-center">
                        <Switch id="aplicaAlimentacion" checked={aplicaAlimentacion} onCheckedChange={setAplicaAlimentacion} />
                        <Label htmlFor="aplicaAlimentacion" className="flex items-center"><Utensils className="mr-2 h-4 w-4"/>¿Aplica alimentación?</Label>
                    </div>
                     
                    <div className="space-y-2">
                        <Label htmlFor="alimentacion" className="flex items-center"><Utensils className="mr-2 h-4 w-4"/>Alimentación</Label>
                        <Select
                          value={alimentacion}
                          onValueChange={setAlimentacion}
                          disabled={!aplicaAlimentacion}
                        >
                          <SelectTrigger id="alimentacion">
                            <SelectValue placeholder="Seleccionar municipio..." />
                          </SelectTrigger>
                          <SelectContent>
                           {getOptionsForAmbito().sort().map(municipio => (
                                <SelectItem key={`alimentacion-${municipio}`} value={municipio}>{municipio}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                    </div>
                     <div className="md:col-span-3 flex items-center justify-center space-x-6 pt-4">
                        <div className="flex items-center space-x-2">
                            <Switch id="aplicaHotel" checked={aplicaHotel} onCheckedChange={setAplicaHotel} />
                            <Label htmlFor="aplicaHotel" className="flex items-center"><Hotel className="mr-2 h-4 w-4"/>¿Aplica Hotel?</Label>
                        </div>
                    </div>
                </div>
           </div>

          <Separator />

          <div className="space-y-4">
            <Label className="text-lg font-semibold flex items-center"><Globe className="mr-2 h-5 w-5 text-primary" />Medio de Transporte Principal</Label>
            <RadioGroup
              value={(ambito === 'ciudad_principal' && aplicaAereo) ? 'aereo' : 'terrestre'}
              onValueChange={value => {
                if (value === 'aereo') {
                  setAplicaAereo(true);
                  setMedio('aereo');
                } else {
                  setAplicaAereo(false);
                  setMedio('terrestre');
                }
              }}
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <Label htmlFor="terrestre" className="flex items-center gap-3 rounded-md border p-4 hover:bg-accent hover:text-accent-foreground [&:has([data-state=checked])]:border-primary">
                <Bus className="h-6 w-6" />
                <RadioGroupItem value="terrestre" id="terrestre" />
                <span className="font-semibold">Terrestre</span>
              </Label>
              {ambito === 'ciudad_principal' && (
                <Label htmlFor="aereo" className="flex items-center gap-3 rounded-md border p-4 hover:bg-accent hover:text-accent-foreground [&:has([data-state=checked])]:border-primary">
                    <Plane className="h-6 w-6" />
                    <RadioGroupItem value="aereo" id="aereo" />
                    <span className="font-semibold">Aéreo</span>
                </Label>
              )}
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
