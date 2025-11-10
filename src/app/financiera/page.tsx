"use client";

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowRight, Plane, Building2 } from 'lucide-react';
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
                        <Label>Ámbito del Viaje</Label>
                        <Select value={ambito} onValueChange={setAmbito}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="intermunicipal"><div className="flex items-center gap-2"><Plane className="h-4 w-4"/> Intermunicipal</div></SelectItem>
                                <SelectItem value="ciudad_principal"><div className="flex items-center gap-2"><Building2 className="h-4 w-4"/> Ciudad Principal</div></SelectItem>
                            </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground pt-1">
                            Define el tipo de desplazamiento para tu viaje.
                        </p>
                    </div>

                    <div className="space-y-2">
                      <Label>Transporte Urbano</Label>
                      <Select value={transporteUrbanoDestino} onValueChange={setTransporteUrbanoDestino}>
                          <SelectTrigger><SelectValue placeholder="Seleccionar ciudad..." /></SelectTrigger>
                          <SelectContent>
                            {allLocationsOptions.map(option => (
                                <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                            ))}
                          </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                        <Switch id="aplica-alimentacion" checked={aplicaAlimentacion} onCheckedChange={setAplicaAlimentacion} />
                        <Label htmlFor="aplica-alimentacion">¿Aplica Alimentación?</Label>
                    </div>

                    <div className="flex items-center space-x-2">
                        <Switch id="aplica-hotel" checked={aplicaHotel} onCheckedChange={setAplicaHotel} />
                        <Label htmlFor="aplica-hotel">¿Aplica Hotel/Pernoctado?</Label>
                    </div>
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