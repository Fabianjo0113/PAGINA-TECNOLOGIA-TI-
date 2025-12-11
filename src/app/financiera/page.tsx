
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from '@/components/page-header';
import { Bus, DollarSign, Globe, Map, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { ViaticosForm } from '@/components/viaticos-form';
import { getPlantaPersonal, getViaticosData } from '@/lib/actions';
import type { PlantaPersonalData } from '@/lib/schema';

export default function ViaticosSetupPage() {
    const router = useRouter();
    const [ambito, setAmbito] = useState<'regional' | 'interregional'>('interregional');
    const [municipio, setMunicipio] = useState<string>('');
    const [incluyeHospedaje, setIncluyeHospedaje] = useState(false);
    const [incluyeAlimentacion, setIncluyeAlimentacion] = useState(false);
    const [isFormOpen, setIsFormOpen] = useState(false);
    
    // State to hold preloaded data
    const [plantaPersonal, setPlantaPersonal] = useState<(PlantaPersonalData & { id: string })[]>([]);
    const [allViaticosData, setAllViaticosData] = useState<any[]>([]);
    const [isDataLoading, setIsDataLoading] = useState(true);

    useEffect(() => {
        async function preloadData() {
            setIsDataLoading(true);
            const [personalData, viaticosData] = await Promise.all([
                getPlantaPersonal(),
                getViaticosData(),
            ]);
            setPlantaPersonal(personalData || []);
            setAllViaticosData(viaticosData || []);
            setIsDataLoading(false);
        }
        preloadData();
    }, []);

    const municipiosOptions = React.useMemo(() => {
        if (allViaticosData.length === 0) return [];
        const uniqueMunicipios = [...new Set(allViaticosData.map(item => item.municipio.trim().toUpperCase()))];
        return uniqueMunicipios.sort().map(m => ({ label: m, value: m }));
    }, [allViaticosData]);

    const handleHospedajeChange = (checked: boolean) => {
        setIncluyeHospedaje(checked);
        if (ambito === 'interregional') {
            setIncluyeAlimentacion(checked);
        }
    };
    
    const handleAlimentacionChange = (checked: boolean) => {
        setIncluyeAlimentacion(checked);
        if (ambito === 'interregional') {
            setIncluyeHospedaje(checked);
        }
    };
    
    const handleAmbitoChange = (nuevoAmbito: 'regional' | 'interregional') => {
        setAmbito(nuevoAmbito);
        setIncluyeHospedaje(false);
        setIncluyeAlimentacion(false);
    };

    return (
        <div className="space-y-6">
            <PageHeader
                title="Gestión Estratégica de Viáticos"
                description="Solicita, documenta y valida tus desplazamientos institucionales con eficiencia y claridad."
            />

            <Card>
                <CardHeader>
                    <CardTitle>Definición del Ámbito y Alcance del Desplazamiento</CardTitle>
                    <CardDescription>Elige el ámbito y el medio de transporte para tu solicitud de viáticos.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <Label className="text-base font-semibold flex items-center gap-2"><Map/> Ámbito del Viaje</Label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div
                                className={cn(
                                    "p-4 border-2 rounded-lg cursor-pointer transition-all",
                                    ambito === 'regional' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
                                )}
                                onClick={() => handleAmbitoChange('regional')}
                            >
                                <div className="flex items-center gap-3">
                                    <div className={cn("w-5 h-5 rounded-full border-2 flex items-center justify-center", ambito === 'regional' ? 'border-primary' : 'border-muted-foreground')}>
                                        {ambito === 'regional' && <div className="w-2.5 h-2.5 bg-primary rounded-full" />}
                                    </div>
                                    <div>
                                        <p className="font-medium">Desplazamiento Regional</p>
                                        <p className="text-xs text-muted-foreground">Dentro de la misma ciudad o municipios cercanos.</p>
                                    </div>
                                </div>
                            </div>
                            <div
                                className={cn(
                                    "p-4 border-2 rounded-lg cursor-pointer transition-all",
                                    ambito === 'interregional' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
                                )}
                                onClick={() => handleAmbitoChange('interregional')}
                            >
                                <div className="flex items-center gap-3">
                                    <div className={cn("w-5 h-5 rounded-full border-2 flex items-center justify-center", ambito === 'interregional' ? 'border-primary' : 'border-muted-foreground')}>
                                        {ambito === 'interregional' && <div className="w-2.5 h-2.5 bg-primary rounded-full" />}
                                    </div>
                                    <div>
                                        <p className="font-medium">Desplazamiento Intermunicipal / Interregional</p>
                                        <p className="text-xs text-muted-foreground">El sistema calculará las tarifas según la ruta.</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div className="space-y-2">
                        <Label className="text-base font-semibold flex items-center gap-2"><DollarSign /> Selección de Tarifas y Destino</Label>
                        <div className="p-4 border rounded-lg grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                            <div className="space-y-1">
                                <Label htmlFor="municipio">Oficina de Destino</Label>
                                <Select value={municipio} onValueChange={setMunicipio}>
                                    <SelectTrigger id="municipio"><SelectValue placeholder="Seleccionar destino..." /></SelectTrigger>
                                    <SelectContent>
                                        {isDataLoading ? <div className="p-4 text-center text-sm">Cargando...</div> : municipiosOptions.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            {ambito === 'interregional' ? (
                                <div className="flex items-center space-x-2 pt-5 md:col-span-2">
                                  <Switch id="hospedajeAlimentacion" checked={incluyeHospedaje || incluyeAlimentacion} onCheckedChange={(checked) => {
                                      setIncluyeHospedaje(checked);
                                      setIncluyeAlimentacion(checked);
                                  }}/>
                                  <Label htmlFor="hospedajeAlimentacion">Incluye Hospedaje y Alimentación</Label>
                                </div>
                            ) : (
                                <>
                                  <div className="flex items-center space-x-2 pt-5">
                                      <Switch id="hospedaje" checked={incluyeHospedaje} onCheckedChange={setIncluyeHospedaje} />
                                      <Label htmlFor="hospedaje">¿Incluye Hospedaje?</Label>
                                  </div>
                                  <div className="flex items-center space-x-2 pt-5">
                                      <Switch id="alimentacion" checked={incluyeAlimentacion} onCheckedChange={setIncluyeAlimentacion} />
                                      <Label htmlFor="alimentacion">¿Incluye Alimentación?</Label>
                                  </div>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label className="text-base font-semibold flex items-center gap-2"><Globe/> Modalidad de Transporte Seleccionada</Label>
                        <div className="p-4 border rounded-lg">
                           <div className="flex items-center gap-3">
                                <div className="w-5 h-5 rounded-full border-2 border-primary flex items-center justify-center">
                                    <div className="w-2.5 h-2.5 bg-primary rounded-full" />
                                </div>
                                <div className="flex items-center gap-2">
                                    <Bus className="h-5 w-5 text-muted-foreground"/>
                                    <p className="font-medium">Transporte Terrestre</p>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div className="flex justify-end pt-4">
                        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                            <DialogTrigger asChild>
                                <Button disabled={!municipio || isDataLoading}>
                                    {isDataLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                                    Proceder con la Solicitud
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-7xl h-auto max-h-[90vh] flex flex-col p-0">
                                {isDataLoading ? (<div className="flex items-center justify-center p-8"><Loader2 className="h-8 w-8 animate-spin" /></div>) : (
                                  <ViaticosForm
                                      ambito={ambito}
                                      aplicaHotel={incluyeHospedaje}
                                      aplicaAlimentacion={incluyeAlimentacion}
                                      municipioDestino={municipio}
                                      onSuccess={() => setIsFormOpen(false)}
                                      plantaPersonal={plantaPersonal}
                                      allViaticosData={allViaticosData}
                                  />
                                )}
                            </DialogContent>
                        </Dialog>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
