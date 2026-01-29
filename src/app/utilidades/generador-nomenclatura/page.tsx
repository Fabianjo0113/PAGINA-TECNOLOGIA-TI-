"use client";

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { nomenclatureData, regionalData } from '@/lib/nomenclatura-data';
import { Copy } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { PageHeader } from '@/components/page-header';
import { AppShell } from '@/components/app-shell';

function GeneradorNomenclaturaPageComponent() {
    const { toast } = useToast();
    const [tipo, setTipo] = useState<'usuario' | 'soporte' | 'atus'>('usuario');
    const [cargo, setCargo] = useState('');
    const [area, setArea] = useState('');
    const [iniciales, setIniciales] = useState('');
    const [regional, setRegional] = useState('');
    const [consecutivo, setConsecutivo] = useState('001');
    const [municipio, setMunicipio] = useState('');
    const [modulo, setModulo] = useState('');

    const nomenclaturaGenerada = useMemo(() => {
        const cargoNom = nomenclatureData.find(item => item.cargo === cargo)?.nom || 'CARGO';
        const areaNom = 'AREA'; // Placeholder as area mapping is not defined
        const regionalNom = regionalData.find(item => item.municipio === regional)?.nom || 'REG';
        const municipioNom = regionalData.find(item => item.municipio === municipio)?.nom || 'MUN';

        switch (tipo) {
            case 'usuario':
                return `${cargoNom.replace(/-/g, '')}-${area}-${iniciales.toUpperCase()}-${regionalNom}`;
            case 'soporte':
                return `SOP-${consecutivo.padStart(3, '0')}-${municipioNom}-${regionalNom}`;
            case 'atus':
                return `ATU-${modulo.toUpperCase()}-${municipioNom}-${regionalNom}`;
            default:
                return '';
        }
    }, [tipo, cargo, area, iniciales, regional, consecutivo, municipio, modulo]);

    const copyToClipboard = () => {
        navigator.clipboard.writeText(nomenclaturaGenerada);
        toast({ title: 'Copiado', description: 'Nomenclatura copiada al portapapeles.' });
    };
    
    return (
        <div className="w-full space-y-6">
            <PageHeader
                title="Generador de Nomenclatura"
                description="Crea nomenclaturas estandarizadas para los equipos de la organización."
            />
            <Card>
                <CardHeader>
                    <CardTitle>Selecciona el Tipo de Nomenclatura</CardTitle>
                </CardHeader>
                <CardContent>
                    <Select value={tipo} onValueChange={(value) => setTipo(value as any)}>
                        <SelectTrigger className="w-full md:w-1/2">
                            <SelectValue placeholder="Seleccionar tipo..." />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="usuario">Usuarios Gerencias</SelectItem>
                            <SelectItem value="soporte">Equipos Soporte</SelectItem>
                            <SelectItem value="atus">Usuarios ATUS</SelectItem>
                        </SelectContent>
                    </Select>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Completa los Campos</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {tipo === 'usuario' && (
                        <>
                            <Select value={cargo} onValueChange={setCargo}>
                                <SelectTrigger><SelectValue placeholder="Seleccionar Cargo..." /></SelectTrigger>
                                <SelectContent>{nomenclatureData.map(item => <SelectItem key={item.cargo} value={item.cargo}>{item.cargo}</SelectItem>)}</SelectContent>
                            </Select>
                            <Input placeholder="Área (Ej: FIN)" value={area} onChange={(e) => setArea(e.target.value.toUpperCase())} />
                            <Input placeholder="Iniciales Usuario (Ej: EMO)" value={iniciales} onChange={(e) => setIniciales(e.target.value)} />
                             <Select value={regional} onValueChange={setRegional}>
                                <SelectTrigger><SelectValue placeholder="Seleccionar Regional..." /></SelectTrigger>
                                <SelectContent>{[...new Set(regionalData.map(item => item.municipio))].map(dep => <SelectItem key={dep} value={dep}>{dep}</SelectItem>)}</SelectContent>
                            </Select>
                        </>
                    )}
                     {tipo === 'soporte' && (
                        <>
                            <Input type="number" placeholder="Consecutivo (Ej: 1)" value={consecutivo} onChange={(e) => setConsecutivo(e.target.value)} />
                            <Select value={municipio} onValueChange={setMunicipio}>
                                <SelectTrigger><SelectValue placeholder="Seleccionar Ciudad/Municipio..." /></SelectTrigger>
                                <SelectContent>{[...new Set(regionalData.map(item => item.municipio))].map(mun => <SelectItem key={mun} value={mun}>{mun}</SelectItem>)}</SelectContent>
                            </Select>
                            <Select value={regional} onValueChange={setRegional}>
                                <SelectTrigger><SelectValue placeholder="Seleccionar Regional..." /></SelectTrigger>
                                <SelectContent>{[...new Set(regionalData.map(item => item.departamento))].map(dep => <SelectItem key={dep} value={dep}>{dep}</SelectItem>)}</SelectContent>
                            </Select>
                        </>
                    )}
                    {tipo === 'atus' && (
                        <>
                            <Input placeholder="Módulo (Ej: UNO)" value={modulo} onChange={(e) => setModulo(e.target.value)} />
                            <Select value={municipio} onValueChange={setMunicipio}>
                                <SelectTrigger><SelectValue placeholder="Seleccionar Ciudad/Municipio..." /></SelectTrigger>
                                <SelectContent>{[...new Set(regionalData.map(item => item.municipio))].map(mun => <SelectItem key={mun} value={mun}>{mun}</SelectItem>)}</SelectContent>
                            </Select>
                            <Select value={regional} onValueChange={setRegional}>
                                <SelectTrigger><SelectValue placeholder="Seleccionar Regional..." /></SelectTrigger>
                                <SelectContent>{[...new Set(regionalData.map(item => item.departamento))].map(dep => <SelectItem key={dep} value={dep}>{dep}</SelectItem>)}</SelectContent>
                            </Select>
                        </>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Nomenclatura Generada</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center gap-2 p-4 border rounded-md bg-muted">
                        <Input readOnly value={nomenclaturaGenerada} className="font-mono text-lg flex-grow bg-muted border-none" />
                        <Button size="icon" onClick={copyToClipboard} disabled={!nomenclaturaGenerada}>
                            <Copy className="h-4 w-4" />
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}


export default function GeneradorNomenclaturaPage() {
    return (
        <AppShell>
            <GeneradorNomenclaturaPageComponent />
        </AppShell>
    )
}
