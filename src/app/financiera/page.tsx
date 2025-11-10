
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
    
    const handleContinue = () => {
        const params = new URLSearchParams();
        params.set('ambito', ambito);
        router.push(`/financiera/viaticos?${params.toString()}`);
    };

    return (
        <div className="flex justify-center items-start pt-10">
            <Card className="w-full max-w-2xl">
                <CardHeader>
                    <CardTitle>Nueva Solicitud de Viáticos</CardTitle>
                    <CardDescription>Paso 1: Define el ámbito general de tu solicitud de viaje.</CardDescription>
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
                        <p className="text-xs text-muted-foreground pt-2">
                            Selecciona "Intermunicipal" para viajes entre diferentes municipios o "Ciudad Principal" para viajes entre las ciudades principales (Cartagena, Barranquilla, etc.). Los conceptos de alimentación y transporte se configuran en el siguiente paso.
                        </p>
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
