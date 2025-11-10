"use client";

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowRight, Plane, Building2, Utensils, BedDouble } from 'lucide-react';
import { viaticosData } from '@/lib/viaticos-data';

export default function FinancieraPage() {
    const router = useRouter();
    const [ambito, setAmbito] = useState('intermunicipal');
    const [transporteUrbanoDestino, setTransporteUrbanoDestino] = useState('');
    const [aplicaAlimentacion, setAplicaAlimentacion] = useState(false);
    const [aplicaHotel, setAplicaHotel] = useState(false);

    const handleContinue = () => {
        const params = new URLSearchParams();
        params.set('ambito', ambito);
        if (transporteUrbanoDestino) {
            params.set('transporteUrbano', transporteUrbanoDestino);
        }
        if (aplicaAlimentacion) {
            params.set('aplicaAlimentacion', 'true');
        }
        if (aplicaHotel) {
            params.set('aplicaHotel', 'true');
        }
        router.push(`/financiera/viaticos?${params.toString()}`);
    };
    
    const allLocationsOptions = useMemo(() => {
        const uniqueMunicipios = [...new Set(viaticosData.map(item => item.municipio.toUpperCase()))].sort();
        return uniqueMunicipios.map((m) => ({ label: m, value: m }));
    }, []);

    return (
        <div className="flex justify-center items-start pt-10">
            <Card className="w-full max-w-2xl">
                <CardHeader>
                    <CardTitle>Nueva Solicitud de Viáticos</CardTitle>
                    <CardDescription>Paso 1: Define el ámbito y los conceptos de tu solicitud de viaje.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <Label className="flex items-center gap-2"><Plane className="h-4 w-4"/> Ámbito del Viaje</Label>
                        <Select value={ambito} onValueChange={setAmbito}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="intermunicipal"><div className="flex items-center gap-2">Intermunicipal</div></SelectItem>
                                <SelectItem value="ciudad_principal"><div className="flex items-center gap-2">Ciudad Principal</div></SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                      <Label className="flex items-center gap-2"><Building2 className="h-4 w-4"/> Ciudad de Destino (para Transporte Urbano)</Label>
                      <Select value={transporteUrbanoDestino} onValueChange={setTransporteUrbanoDestino}>
                          <SelectTrigger><SelectValue placeholder="Seleccionar ciudad..." /></SelectTrigger>
                          <SelectContent>
                            {allLocationsOptions.map(option => (
                                <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                            ))}
                          </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground pt-1">
                        Define la ciudad donde se requiere transporte urbano. Este valor se usará para calcular el costo.
                      </p>
                    </div>
                    
                    <Card className="p-4 bg-muted/50">
                        <CardHeader className="p-0 pb-4">
                            <CardTitle className="text-base">Conceptos Adicionales</CardTitle>
                        </CardHeader>
                        <CardContent className="p-0 space-y-4">
                            <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm">
                                <div className="flex items-center space-x-3">
                                    <Utensils className="h-5 w-5 text-primary"/>
                                    <Label htmlFor="aplica-alimentacion" className="cursor-pointer">¿Aplica Alimentación?</Label>
                                </div>
                                <Switch id="aplica-alimentacion" checked={aplicaAlimentacion} onCheckedChange={setAplicaAlimentacion} />
                            </div>

                            <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm">
                                <div className="flex items-center space-x-3">
                                    <BedDouble className="h-5 w-5 text-primary"/>
                                    <Label htmlFor="aplica-hotel" className="cursor-pointer">¿Aplica Hotel/Pernoctado?</Label>
                                </div>
                                <Switch id="aplica-hotel" checked={aplicaHotel} onCheckedChange={setAplicaHotel} />
                            </div>
                        </CardContent>
                    </Card>
                </CardContent>
                <CardFooter className="flex justify-end">
                    <Button onClick={handleContinue} size="lg">
                        Continuar al Formulario <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}

