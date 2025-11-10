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

const ciudadesPrincipales = [
    { value: "CARTAGENA", label: "Cartagena" },
    { value: "BARRANQUILLA", label: "Barranquilla" },
    { value: "SANTA MARTA", label: "Santa Marta" },
    { value: "MONTERIA", label: "Montería" },
    { value: "SINCELEJO", label: "Sincelejo" },
    { value: "EL CARMEN DE BOLIVAR", label: "El Carmen de Bolívar" },
    { value: "MAGANGUE", label: "Magangué" },
    { value: "BOGOTA", label: "Bogotá" },
];

const todosLosMunicipios = [...new Set(viaticosData.map(item => item.municipio))]
    .sort()
    .map(municipio => ({ value: municipio.toUpperCase(), label: municipio }));


export default function FinancieraPage() {
    const router = useRouter();
    const [ambito, setAmbito] = useState('intermunicipal');
    const [aplicaTransporteUrbano, setAplicaTransporteUrbano] = useState(false);
    const [transporteUrbanoDestino, setTransporteUrbanoDestino] = useState('');
    const [aplicaAlimentacion, setAplicaAlimentacion] = useState(false);
    const [aplicaHotel, setAplicaHotel] = useState(false);
    
    const transporteUrbanoOptions = useMemo(() => {
        return ambito === 'intermunicipal' ? todosLosMunicipios : ciudadesPrincipales;
    }, [ambito]);

    const handleContinue = () => {
        const params = new URLSearchParams();
        params.set('ambito', ambito);
        if (aplicaTransporteUrbano && transporteUrbanoDestino) {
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

    return (
        <div className="flex justify-center items-start pt-10">
            <Card className="w-full max-w-2xl">
                <CardHeader>
                    <CardTitle>Nueva Solicitud de Viáticos</CardTitle>
                    <CardDescription>Paso 1: Define los parámetros generales de tu solicitud.</CardDescription>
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
                    </div>

                    <Card className="p-4 bg-muted/50">
                        <CardHeader className="p-2">
                            <CardTitle className="text-base">Conceptos Adicionales</CardTitle>
                        </CardHeader>
                        <CardContent className="p-2 space-y-4">
                            <div className="flex items-center justify-between p-3 rounded-md border bg-background">
                                <Label htmlFor="aplica-transporte" className="font-normal">¿Aplica Transporte Urbano?</Label>
                                <Switch id="aplica-transporte" checked={aplicaTransporteUrbano} onCheckedChange={setAplicaTransporteUrbano} />
                            </div>
                            {aplicaTransporteUrbano && (
                                <div className="space-y-2 pl-4">
                                    <Label>Ciudad de Destino para Transporte Urbano</Label>
                                    <Select value={transporteUrbanoDestino} onValueChange={setTransporteUrbanoDestino}>
                                        <SelectTrigger><SelectValue placeholder="Seleccionar ciudad..." /></SelectTrigger>
                                        <SelectContent>
                                            {transporteUrbanoOptions.map(opt => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                             <div className="flex items-center justify-between p-3 rounded-md border bg-background">
                                <Label htmlFor="aplica-alimentacion" className="font-normal">¿Aplica Alimentación?</Label>
                                <Switch id="aplica-alimentacion" checked={aplicaAlimentacion} onCheckedChange={setAplicaAlimentacion} />
                            </div>
                            <div className="flex items-center justify-between p-3 rounded-md border bg-background">
                                <Label htmlFor="aplica-hotel" className="font-normal">¿Aplica Hotel?</Label>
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
