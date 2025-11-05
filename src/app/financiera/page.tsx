
"use client";

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { DollarSign, Globe, Bus, Utensils, Building, ArrowRight, Plane } from 'lucide-react';
import { cn } from '@/lib/utils';
import { viaticosData } from '@/lib/viaticos-data';
import { ScrollArea } from '@/components/ui/scroll-area';

const todosLosMunicipios = [...new Set(viaticosData.map(item => item.municipio.trim()))].sort();
const ciudadesPrincipales = [
    'CARTAGENA', 'BARRANQUILLA', 'SANTA MARTA', 'MONTERIA', 'SINCELEJO', 'EL CARMEN DE BOLIVAR', 'MAGANGUE'
].sort();

export default function ViaticosStartPage() {
    const router = useRouter();
    const [ambito, setAmbito] = useState('intermunicipal');
    const [transporteUrbano, setTransporteUrbano] = useState('');
    const [alimentacion, setAlimentacion] = useState('');
    const [aplicaHotel, setAplicaHotel] = useState(false);
    const [transportePrincipal, setTransportePrincipal] = useState('terrestre');
    const [aplicaAlimentacion, setAplicaAlimentacion] = useState(false);
    
    const handleContinue = () => {
        const queryParams = new URLSearchParams({
            ambito,
            transportePrincipal,
        });

        if (transporteUrbano) {
            queryParams.set('transporteUrbano', transporteUrbano);
        }
        
        if (aplicaHotel) {
            queryParams.set('aplicaHotel', 'true');
        }

        if (aplicaAlimentacion && alimentacion) {
            queryParams.set('aplicaAlimentacion', 'true');
            queryParams.set('alimentacion', alimentacion);
        }
        
        router.push(`/financiera/viaticos?${queryParams.toString()}`);
    };

    const municipiosDisponibles = useMemo(() => {
        return ambito === 'ciudad_principal' ? ciudadesPrincipales : todosLosMunicipios;
    }, [ambito]);

    return (
        <div className="w-full max-w-4xl mx-auto space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle className="text-xl">Paso 1: Define el Tipo de Viaje</CardTitle>
                    <CardDescription>
                        Configura las opciones principales para tu solicitud de viáticos. La selección del ámbito afectará las opciones de transporte y tarifas disponibles.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-8">
                     <div className="space-y-3">
                        <div className="flex items-center gap-2">
                             <Globe className="h-5 w-5 text-primary" />
                             <Label className="font-semibold text-sm">Ámbito del Viaje</Label>
                        </div>
                        <RadioGroup value={ambito} onValueChange={setAmbito} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Label htmlFor="intermunicipal" className={cn("flex flex-col p-4 border rounded-lg cursor-pointer transition-all", ambito === 'intermunicipal' && "border-primary ring-2 ring-primary")}>
                                <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="intermunicipal" id="intermunicipal" />
                                    <div className="flex-1 space-y-1">
                                        <p className="text-sm font-medium leading-none">Intermunicipal</p>
                                        <p className="text-xs text-muted-foreground">Viajes entre municipios de la misma regional.</p>
                                    </div>
                                </div>
                            </Label>
                             <Label htmlFor="ciudad-principal" className={cn("flex flex-col p-4 border rounded-lg cursor-pointer transition-all", ambito === 'ciudad_principal' && "border-primary ring-2 ring-primary")}>
                                <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="ciudad_principal" id="ciudad-principal" />
                                    <div className="flex-1 space-y-1">
                                        <p className="text-sm font-medium leading-none">CIUDAD PRINCIPAL</p>
                                        <p className="text-xs text-muted-foreground">Viajes que cruzan los límites de las regionales.</p>
                                    </div>
                                </div>
                            </Label>
                        </RadioGroup>
                    </div>

                    <div className="space-y-3">
                        <div className="flex items-center gap-2">
                            <DollarSign className="h-5 w-5 text-primary" />
                            <Label className="font-semibold text-sm">Conceptos Adicionales</Label>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 items-start">
                            <div className="space-y-1">
                                <Label htmlFor="transporte-urbano" className="text-xs flex items-center gap-1.5"><Bus className="h-4 w-4"/>Transporte Urbano (Opcional)</Label>
                                <Select value={transporteUrbano} onValueChange={setTransporteUrbano}>
                                    <SelectTrigger id="transporte-urbano"><SelectValue placeholder="Seleccionar ciudad..." /></SelectTrigger>
                                    <SelectContent>
                                        <ScrollArea className="h-72">
                                            {municipiosDisponibles.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                                        </ScrollArea>
                                    </SelectContent>
                                </Select>
                            </div>
                           
                             <div className="flex items-center space-x-6 pt-7">
                                 <div className="flex items-center space-x-2">
                                    <Switch id="aplica-hotel" checked={aplicaHotel} onCheckedChange={setAplicaHotel} />
                                    <Label htmlFor="aplica-hotel" className="text-xs flex items-center gap-1.5 cursor-pointer"><Building className="h-4 w-4"/>¿Aplica Hotel?</Label>
                                </div>
                                 <div className="flex items-center space-x-2">
                                    <Switch id="aplica-alimentacion" checked={aplicaAlimentacion} onCheckedChange={setAplicaAlimentacion} />
                                    <Label htmlFor="aplica-alimentacion" className="text-xs flex items-center gap-1.5 cursor-pointer"><Utensils className="h-4 w-4"/>¿Aplica Alimentación?</Label>
                                </div>
                            </div>
                            {aplicaAlimentacion && (
                                <div className="space-y-1 md:col-span-2">
                                    <Label htmlFor="alimentacion-ciudad" className="text-xs">Ciudad de Alimentación</Label>
                                    <Select value={alimentacion} onValueChange={setAlimentacion}>
                                        <SelectTrigger id="alimentacion-ciudad"><SelectValue placeholder="Seleccionar ciudad para alimentación..." /></SelectTrigger>
                                        <SelectContent>
                                            <ScrollArea className="h-72">
                                                {municipiosDisponibles.map(c => <SelectItem key={`alimentacion-${c}`} value={c}>{c}</SelectItem>)}
                                            </ScrollArea>
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                         </div>
                    </div>


                    <div className="space-y-3">
                         <div className="flex items-center gap-2">
                             <Bus className="h-5 w-5 text-primary" />
                             <Label className="font-semibold text-sm">Medio de Transporte Principal</Label>
                        </div>
                        <RadioGroup value={transportePrincipal} onValueChange={setTransportePrincipal} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Label htmlFor="terrestre" className={cn("flex items-center space-x-2 border p-4 rounded-lg cursor-pointer transition-colors", transportePrincipal === 'terrestre' && "border-primary ring-2 ring-primary")}>
                                <RadioGroupItem value="terrestre" id="terrestre" />
                                <div className="flex items-center gap-2 font-medium text-sm"><Bus className="h-4 w-4"/> Terrestre</div>
                            </Label>
                             {ambito === 'ciudad_principal' && (
                                <Label htmlFor="aereo" className={cn("flex items-center space-x-2 border p-4 rounded-lg cursor-pointer transition-colors", transportePrincipal === 'aereo' && "border-primary ring-2 ring-primary")}>
                                    <RadioGroupItem value="aereo" id="aereo" />
                                    <div className="flex items-center gap-2 font-medium text-sm"><Plane className="h-4 w-4"/> Aéreo</div>
                                </Label>
                             )}
                        </RadioGroup>
                    </div>

                </CardContent>
                <CardFooter className="justify-end">
                    <Button onClick={handleContinue} size="lg">
                        Continuar <ArrowRight className="ml-2 h-4 w-4"/>
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}
