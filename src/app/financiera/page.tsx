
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
import { getViaticosData } from '@/lib/actions';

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

    const handleProceed = () => {
        const params = new URLSearchParams();
        params.set('ambito', ambito);
        params.set('aplicaHotel', String(incluyeHospedaje));
        params.set('aplicaAlimentacion', String(incluyeAlimentacion));
        params.set('municipioDestino', municipio);
        router.push(`/financiera/viaticos?${params.toString()}`);
    };

    return (
        <div className="space-y-6">
            <PageHeader
                title="Gestión Estratégica de Viáticos"
                description="Solicita, documenta y valida tus desplazamientos institucionales con eficiencia y claridad."
            />

            <Card>
                <CardHeader>
                    <CardTitle>Configuración de la Solicitud</CardTitle>
                    <CardDescription>Define el ámbito, destino y tipo de transporte para tu solicitud.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <Label className="text-base font-semibold flex items-center gap-2"><Map size={16}/> Ámbito del Viaje</Label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div
                                className={cn(
                                    "p-3 border-2 rounded-lg cursor-pointer transition-all",
                                    ambito === 'regional' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
                                )}
                                onClick={() => handleAmbitoChange('regional')}
                            >
                                <div className="flex items-center gap-3">
                                    <div className={cn("w-5 h-5 rounded-full border-2 flex items-center justify-center", ambito === 'regional' ? 'border-primary' : 'border-muted-foreground')}>
                                        {ambito === 'regional' && <div className="w-2.5 h-2.5 bg-primary rounded-full" />}
                                    </div>
                                    <div>
                                        <p className="font-medium text-sm">Desplazamiento Regional</p>
                                        <p className="text-xs text-muted-foreground">Dentro de la misma ciudad o municipios cercanos.</p>
                                    </div>
                                </div>
                            </div>
                            <div
                                className={cn(
                                    "p-3 border-2 rounded-lg cursor-pointer transition-all",
                                    ambito === 'interregional' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
                                )}
                                onClick={() => handleAmbitoChange('interregional')}
                            >
                                <div className="flex items-center gap-3">
                                    <div className={cn("w-5 h-5 rounded-full border-2 flex items-center justify-center", ambito === 'interregional' ? 'border-primary' : 'border-muted-foreground')}>
                                        {ambito === 'interregional' && <div className="w-2.5 h-2.5 bg-primary rounded-full" />}
                                    </div>
                                    <div>
                                        <p className="font-medium text-sm">Desplazamiento Intermunicipal</p>
                                        <p className="text-xs text-muted-foreground">El sistema calculará las tarifas según la ruta.</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div className="space-y-2">
                        <Label className="text-base font-semibold flex items-center gap-2"><DollarSign size={16} /> Selección de Tarifas y Destino</Label>
                        <div className="p-4 border rounded-lg grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                            <div className="space-y-1">
                                <Label htmlFor="municipio" className="text-xs">Oficina de Destino</Label>
                                <Select value={municipio} onValueChange={setMunicipio}>
                                    <SelectTrigger id="municipio" className="h-9 text-sm"><SelectValue placeholder="Seleccionar destino..." /></SelectTrigger>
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
                                  <Label htmlFor="hospedajeAlimentacion" className="text-sm">Incluye Hospedaje y Alimentación</Label>
                                </div>
                            ) : (
                                <>
                                  <div className="flex items-center space-x-2 pt-5">
                                      <Switch id="hospedaje" checked={incluyeHospedaje} onCheckedChange={setIncluyeHospedaje} />
                                      <Label htmlFor="hospedaje" className="text-sm">¿Hospedaje?</Label>
                                  </div>
                                  <div className="flex items-center space-x-2 pt-5">
                                      <Switch id="alimentacion" checked={incluyeAlimentacion} onCheckedChange={setIncluyeAlimentacion} />
                                      <Label htmlFor="alimentacion" className="text-sm">¿Alimentación?</Label>
                                  </div>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label className="text-base font-semibold flex items-center gap-2"><Globe size={16}/> Modalidad de Transporte</Label>
                        <div className="p-3 border rounded-lg">
                           <div className="flex items-center gap-3">
                                <div className="w-5 h-5 rounded-full border-2 border-primary flex items-center justify-center">
                                    <div className="w-2.5 h-2.5 bg-primary rounded-full" />
                                </div>
                                <div className="flex items-center gap-2">
                                    <Bus className="h-5 w-5 text-muted-foreground"/>
                                    <p className="font-medium text-sm">Transporte Terrestre</p>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div className="flex justify-end pt-4">
                        <Button onClick={handleProceed} disabled={!municipio || isDataLoading}>
                            {isDataLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                            Proceder con la Solicitud
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
