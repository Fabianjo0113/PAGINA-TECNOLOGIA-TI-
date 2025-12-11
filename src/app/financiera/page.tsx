
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from '@/components/page-header';
import { Bus, DollarSign, Globe, Map, Loader2, ArrowRight, CheckCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getViaticosData } from '@/lib/actions';
import { ScrollArea } from '@/components/ui/scroll-area';

export default function ViaticosSetupPage() {
    const router = useRouter();
    const [ambito, setAmbito] = useState<'regional' | 'interregional'>('interregional');
    const [municipio, setMunicipio] = useState<string>('');
    const [incluyeHospedaje, setIncluyeHospedaje] = useState(false);
    const [incluyeAlimentacion, setIncluyeAlimentacion] = useState(false);
    const [allViaticosData, setAllViaticosData] = useState<any[]>([]);
    const [isDataLoading, setIsDataLoading] = useState(true);

    useEffect(() => {
        async function preloadData() {
            setIsDataLoading(true);
            const viaticosData = await getViaticosData();
            setAllViaticosData(viaticosData || []);
            setIsDataLoading(false);
        }
        preloadData();
    }, []);

    const municipiosOptions = useMemo(() => {
        if (allViaticosData.length === 0) return [];
        const uniqueMunicipios = [...new Set(allViaticosData.map(item => item.municipio.trim().toUpperCase()))];
        return uniqueMunicipios.sort().map(m => ({ label: m, value: m }));
    }, [allViaticosData]);
    
    const handleAmbitoChange = (nuevoAmbito: 'regional' | 'interregional') => {
        setAmbito(nuevoAmbito);
        setIncluyeHospedaje(false);
        setIncluyeAlimentacion(false);
    };

    const handleProceed = () => {
        const params = new URLSearchParams();
        params.set('ambito', ambito);
        params.set('aplicaHotel', String(incluyeHospedaje));
        params.set('aplicaAlimentacion', String(incluyeAlimentacion));
        params.set('municipioDestino', municipio);
        router.push(`/financiera/viaticos?${params.toString()}`);
    };

    return (
        <div className="space-y-4">
            <PageHeader
                title="Configuración de la Solicitud de Viático"
                description="Define el ámbito, destino y tipo de transporte para tu solicitud."
                className="p-3 text-xs"
            />

            <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                    {/* Step 1: Ámbito del Viaje */}
                    <Card className="flex flex-col">
                        <CardHeader className="p-4">
                            <CardTitle className="flex items-center gap-2 text-xs">
                                <Map className="h-4 w-4"/> 
                                Paso 1: Ámbito del Viaje
                            </CardTitle>
                            <CardDescription className="text-xxs">Selecciona el tipo de desplazamiento.</CardDescription>
                        </CardHeader>
                        <CardContent className="flex flex-row gap-2 flex-grow p-4 pt-0">
                            <div
                                className={cn(
                                    "p-2 border-2 rounded-lg cursor-pointer transition-all relative flex-1 flex flex-col justify-center",
                                    ambito === 'regional' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
                                )}
                                onClick={() => handleAmbitoChange('regional')}
                            >
                                {ambito === 'regional' && <CheckCircle className="h-3 w-3 text-primary absolute top-1 right-1" />}
                                <h4 className="font-semibold text-xs">Desplazamiento Regional</h4>
                                <p className="text-[10px] text-muted-foreground mt-1">Dentro de la misma ciudad o a municipios cercanos.</p>
                            </div>
                            <div
                                className={cn(
                                    "p-2 border-2 rounded-lg cursor-pointer transition-all relative flex-1 flex flex-col justify-center",
                                    ambito === 'interregional' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
                                )}
                                onClick={() => handleAmbitoChange('interregional')}
                            >
                                 {ambito === 'interregional' && <CheckCircle className="h-3 w-3 text-primary absolute top-1 right-1" />}
                                <h4 className="font-semibold text-xs">Desplazamiento Intermunicipal</h4>
                                <p className="text-[10px] text-muted-foreground mt-1">El sistema calculará las tarifas según la ruta.</p>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Step 2: Destino y Tarifas */}
                    <Card className="flex flex-col">
                        <CardHeader className="p-4">
                           <CardTitle className="flex items-center gap-2 text-xs">
                                <DollarSign className="h-4 w-4"/> 
                                Paso 2: Destino y Tarifas
                            </CardTitle>
                            <CardDescription className="text-xxs">Selecciona tu destino y las tarifas que aplican.</CardDescription>
                        </CardHeader>
                        <CardContent className="flex flex-row items-center justify-between flex-grow gap-4 p-4 pt-0">
                            <div className="space-y-1 flex-1">
                                <Label htmlFor="municipio" className="text-xxs">Oficina de Destino</Label>
                                <Select value={municipio} onValueChange={setMunicipio}>
                                    <SelectTrigger id="municipio" className="h-8 text-xs"><SelectValue placeholder="Seleccionar destino..." /></SelectTrigger>
                                    <SelectContent>
                                        {isDataLoading ? <div className="p-4 text-center text-xs">Cargando...</div> : <ScrollArea className="h-60">{municipiosOptions.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</ScrollArea>}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2 pt-4">
                               {ambito === 'interregional' ? (
                                    <div className="flex items-center space-x-3 p-2 rounded-md bg-muted/50">
                                      <Switch id="hospedajeAlimentacion" checked={incluyeHospedaje || incluyeAlimentacion} onCheckedChange={(checked) => {
                                          setIncluyeHospedaje(checked);
                                          setIncluyeAlimentacion(checked);
                                      }}/>
                                      <Label htmlFor="hospedajeAlimentacion" className="text-xxs font-medium">Incluye Hospedaje y Alimentación</Label>
                                    </div>
                                ) : (
                                    <div className="flex items-center space-x-4">
                                      <div className="flex items-center space-x-2"><Switch id="hospedaje" checked={incluyeHospedaje} onCheckedChange={setIncluyeHospedaje} /><Label htmlFor="hospedaje" className="text-xxs font-medium">¿Hospedaje?</Label></div>
                                      <div className="flex items-center space-x-2"><Switch id="alimentacion" checked={incluyeAlimentacion} onCheckedChange={setIncluyeAlimentacion} /><Label htmlFor="alimentacion" className="text-xxs font-medium">¿Alimentación?</Label></div>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Step 3: Transporte */}
                <Card>
                    <CardHeader className="p-4">
                       <CardTitle className="flex items-center gap-2 text-xs">
                            <Globe className="h-4 w-4"/> 
                            Paso 3: Modalidad de Transporte
                        </CardTitle>
                    </CardHeader>
                     <CardContent className="p-4 pt-0">
                        <div className="p-3 border-2 rounded-lg border-primary bg-primary/5">
                           <div className="flex items-center gap-3">
                                <CheckCircle className="h-4 w-4 text-primary" />
                                <div className="flex items-center gap-2">
                                    <Bus className="h-4 w-4 text-primary"/>
                                    <p className="font-medium text-xs">Transporte Terrestre</p>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                
                <div className="flex justify-end pt-2">
                    <Button onClick={handleProceed} disabled={!municipio || isDataLoading} size="sm">
                        {isDataLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                        {isDataLoading ? 'Cargando...' : 'Continuar'}
                        {!isDataLoading && <ArrowRight className="ml-2 h-4 w-4" />}
                    </Button>
                </div>
            </div>
        </div>
    );
}
