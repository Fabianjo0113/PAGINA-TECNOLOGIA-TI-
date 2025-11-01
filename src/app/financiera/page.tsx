
"use client";

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { ArrowRight, Plane, Bus, Map, Globe, DollarSign, Utensils, Hotel, Info } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { viaticosData } from '@/lib/viaticos-data';
import { cn } from '@/lib/utils';
import { useToast } from "@/hooks/use-toast";
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/page-header';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { transporteUrbanoData, alimentacionData } from '@/lib/viaticos-data';

const formatCurrency = (value: number | undefined | null) => {
    if (value === undefined || value === null) return 'N/A';
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(value);
};

export default function FinancieraConfigPage() {
  const [ambito, setAmbito] = useState<string>('intermunicipal');
  const [medio, setMedio] = useState<string>('terrestre');
  const [transporteUrbano, setTransporteUrbano] = useState('');
  const [aplicaHotel, setAplicaHotel] = useState(false);
  const [aplicaAlimentacion, setAplicaAlimentacion] = useState(false);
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
    

    const query = new URLSearchParams({
      ambito,
      medio: (ambito === 'ciudad_principal' && aplicaAereo) ? 'aereo' : 'terrestre',
    });
    
    if (ambito === 'interregional' || ambito === 'intermunicipal' || ambito === 'ciudad_principal') {
        query.set('transporteUrbano', transporteUrbano);
        query.set('aplicaAlimentacion', String(aplicaAlimentacion)); 
        if (aplicaAlimentacion && transporteUrbano) query.set('alimentacion', transporteUrbano);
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
      <PageHeader 
        title="Gestión Estratégica de Viáticos"
        description="Solicita, documenta y valida tus desplazamientos institucionales con eficiencia y claridad"
      />

      <Card>
        <CardHeader>
          <CardTitle>Definición del Ámbito y Alcance del Desplazamiento</CardTitle>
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
                    <span className="font-semibold">🚌 Desplazamiento Regional</span>
                    <p className="text-sm text-muted-foreground">Viajes entre municipios de la misma regional.</p>
                 </div>
              </Label>
              <Label htmlFor="ciudad_principal" className="flex flex-col items-start gap-3 rounded-md border p-4 hover:bg-accent hover:text-accent-foreground [&:has([data-state=checked])]:border-primary">
                 <RadioGroupItem value="ciudad_principal" id="ciudad_principal" />
                 <div>
                    <span className="font-semibold">🌆 Desplazamiento Interregional</span>
                    <p className="text-sm text-muted-foreground">Viajes que cruzan los límites de las regionales.</p>
                 </div>
              </Label>
            </RadioGroup>
          </div>
          
           <div className={cn("space-y-4 transition-all duration-300 ease-in-out", showTarifasEspeciales ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0 overflow-hidden')}>
                <Separator />
                <div className="flex items-center gap-2">
                    <Label className="text-lg font-semibold flex items-center"><DollarSign className="mr-2 h-5 w-5 text-primary" />Selección de Medios de Transporte y Aplicabilidad de Tarifas</Label>
                    <Dialog>
                        <DialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-6 w-6"><Info className="h-4 w-4 text-muted-foreground" /></Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Información de Tarifas</DialogTitle>
                                <DialogDescription>Las tarifas se calculan automáticamente según el municipio seleccionado.</DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                                <Table>
                                    <TableHeader><TableRow><TableHead>Ciudad</TableHead><TableHead className="text-right">Transporte Urbano Diario</TableHead></TableRow></TableHeader>
                                    <TableBody>{transporteUrbanoData.map(item => (<TableRow key={item.ciudad}><TableCell>{item.ciudad}</TableCell><TableCell className="text-right">{formatCurrency(item.valorDiario)}</TableCell></TableRow>))}</TableBody>
                                </Table>
                                <Table>
                                    <TableHeader><TableRow><TableHead>Ciudad</TableHead><TableHead className="text-right">Alimentación Diaria</TableHead></TableRow></TableHeader>
                                    <TableBody>{alimentacionData.map(item => (<TableRow key={item.ciudad}><TableCell>{item.ciudad}</TableCell><TableCell className="text-right">{formatCurrency(item.valorDiario)}</TableCell></TableRow>))}</TableBody>
                                </Table>
                            </div>
                            <DialogFooter><DialogClose asChild><Button>Cerrar</Button></DialogClose></DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4 items-end">
                    <div className="space-y-2">
                        <Label htmlFor="transporteUrbano" className="flex items-center"><Bus className="mr-2 h-4 w-4"/>Municipio</Label>
                        <Select value={transporteUrbano} onValueChange={setTransporteUrbano}>
                          <SelectTrigger id="transporteUrbano"><SelectValue placeholder="Seleccionar municipio..." /></SelectTrigger>
                          <SelectContent>{getOptionsForAmbito().sort().map(municipio => (<SelectItem key={`transporte-${municipio}`} value={municipio}>{municipio}</SelectItem>))}</SelectContent>
                        </Select>
                    </div>
                    <div className="flex items-center space-x-2">
                        <Switch id="aplicaHotel" checked={aplicaHotel} onCheckedChange={setAplicaHotel} />
                        <Label htmlFor="aplicaHotel" className="flex items-center"><Hotel className="mr-2 h-4 w-4"/>¿Incluye Hospedaje?</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <Switch id="aplicaAlimentacion" checked={aplicaAlimentacion} onCheckedChange={setAplicaAlimentacion} />
                        <Label htmlFor="aplicaAlimentacion" className="flex items-center"><Utensils className="mr-2 h-4 w-4"/>Alimentacion</Label>
                    </div>
                </div>
           </div>

          <Separator />

          <div className="space-y-4">
            <Label className="text-lg font-semibold flex items-center"><Globe className="mr-2 h-5 w-5 text-primary" />Modalidad de Transporte Seleccionada</Label>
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
                <span className="font-semibold">🚍 Terrestre</span>
              </Label>
              {ambito === 'ciudad_principal' && (
                <Label htmlFor="aereo" className="flex items-center gap-3 rounded-md border p-4 hover:bg-accent hover:text-accent-foreground [&:has([data-state=checked])]:border-primary">
                    <Plane className="h-6 w-6" />
                    <RadioGroupItem value="aereo" id="aereo" />
                    <span className="font-semibold">✈️ Aéreo</span>
                </Label>
              )}
            </RadioGroup>
          </div>
        </CardContent>
      </Card>
      <div className="flex justify-end">
        <Button size="lg" onClick={handleContinue}>
            Proceder con la Solicitud
            <ArrowRight className="ml-2 h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
