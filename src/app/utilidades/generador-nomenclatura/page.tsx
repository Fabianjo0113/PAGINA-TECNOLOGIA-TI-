
"use client";

import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Copy, Check, Wand2 } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { nomenclatureData, regionalData } from '@/lib/nomenclatura-data';

const NomenclatureGenerator = () => {
    const [atusState, setAtusState] = useState({ modulo: 'UNO', ciudad: '', regional: '' });
    const [gerenciasState, setGerenciasState] = useState({ cargo: '', iniciales: '', regional: '' });
    const [soporteState, setSoporteState] = useState({ tipo: 'SOP', consecutivo: '001', ciudad: '', regional: '' });
    const [copied, setCopied] = useState<string | null>(null);

    const atusName = useMemo(() => {
        const regionalInfo = regionalData.find(r => r.nom === atusState.regional);
        return `ATU-${atusState.modulo}-${atusState.regional || 'XXX'}-${regionalInfo?.nom || 'XXX'}`;
    }, [atusState]);

    const gerenciasName = useMemo(() => {
        const cargoInfo = nomenclatureData.find(c => c.nom === gerenciasState.cargo);
        const regionalInfo = regionalData.find(r => r.nom === gerenciasState.regional);
        return `${gerenciasState.cargo || 'CARGO'}-${(gerenciasState.iniciales || 'XXX').toUpperCase()}-${gerenciasState.regional || 'XXX'}`;
    }, [gerenciasState]);

    const soporteName = useMemo(() => {
        const regionalInfo = regionalData.find(r => r.nom === soporteState.regional);
        return `${soporteState.tipo}-${soporteState.consecutivo.padStart(3, '0')}-${soporteState.ciudad || 'XXX'}-${soporteState.regional || 'XXX'}`;
    }, [soporteState]);

    const handleCopy = (text: string, id: string) => {
        navigator.clipboard.writeText(text);
        setCopied(id);
        setTimeout(() => setCopied(null), 2000);
    };
    
    // Filtro para ciudades únicas
    const uniqueCities = [...new Map(regionalData.map(item => [item.municipio, item])).values()].sort((a,b) => a.municipio.localeCompare(b.municipio));
    const uniqueDepartments = [...new Map(regionalData.map(item => [item.departamento, item])).values()].sort((a,b) => a.departamento.localeCompare(b.departamento));


    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Wand2 className="text-primary"/>
                    Generador de Nomenclatura
                </CardTitle>
                <CardDescription>
                    Selecciona las opciones para generar automáticamente el nombre del equipo según las convenciones.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Tabs defaultValue="gerencias" className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="gerencias">Usuarios Gerencias</TabsTrigger>
                        <TabsTrigger value="atus">Usuarios ATUS</TabsTrigger>
                        <TabsTrigger value="soporte">Equipos Soporte</TabsTrigger>
                    </TabsList>

                    {/* Gerencias */}
                    <TabsContent value="gerencias">
                        <div className="p-4 border rounded-lg mt-4 space-y-4">
                            <h3 className="font-semibold">Generador para Usuarios de Gerencia</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                               <Select onValueChange={(value) => setGerenciasState(s => ({ ...s, cargo: value }))}>
                                    <SelectTrigger><SelectValue placeholder="Seleccionar Cargo..." /></SelectTrigger>
                                    <SelectContent>
                                        {nomenclatureData.map(c => <SelectItem key={`${c.item}-${c.nom}`} value={c.nom}>{c.cargo}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                <Input placeholder="Iniciales Usuario (ej: JPEREZ)" onChange={(e) => setGerenciasState(s => ({ ...s, iniciales: e.target.value }))} />
                                <Select onValueChange={(value) => setGerenciasState(s => ({ ...s, regional: value }))}>
                                    <SelectTrigger><SelectValue placeholder="Seleccionar Regional..." /></SelectTrigger>
                                    <SelectContent>
                                       {uniqueDepartments.map(d => <SelectItem key={d.nom} value={d.nom}>{d.departamento}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="bg-muted p-3 rounded-md flex justify-between items-center">
                                <span className="font-mono font-semibold text-lg">{gerenciasName}</span>
                                <Button size="icon" variant="ghost" onClick={() => handleCopy(gerenciasName, 'gerencias')}>
                                    {copied === 'gerencias' ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                                </Button>
                            </div>
                        </div>
                    </TabsContent>

                    {/* ATUS */}
                    <TabsContent value="atus">
                         <div className="p-4 border rounded-lg mt-4 space-y-4">
                            <h3 className="font-semibold">Generador para Usuarios ATUS</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <Input placeholder="Módulo (ej: UNO)" defaultValue="UNO" onChange={(e) => setAtusState(s => ({ ...s, modulo: e.target.value }))} />
                                <Select onValueChange={(value) => setAtusState(s => ({ ...s, ciudad: value }))}>
                                    <SelectTrigger><SelectValue placeholder="Seleccionar Ciudad..." /></SelectTrigger>
                                    <SelectContent>
                                         {uniqueCities.map(city => <SelectItem key={city.nom} value={city.nom}>{city.municipio}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                <Select onValueChange={(value) => setAtusState(s => ({ ...s, regional: value }))}>
                                    <SelectTrigger><SelectValue placeholder="Seleccionar Regional..." /></SelectTrigger>
                                     <SelectContent>
                                       {uniqueDepartments.map(d => <SelectItem key={d.nom} value={d.nom}>{d.departamento}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="bg-muted p-3 rounded-md flex justify-between items-center">
                                <span className="font-mono font-semibold text-lg">{atusName}</span>
                                <Button size="icon" variant="ghost" onClick={() => handleCopy(atusName, 'atus')}>
                                    {copied === 'atus' ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                                </Button>
                            </div>
                        </div>
                    </TabsContent>

                    {/* Soporte */}
                    <TabsContent value="soporte">
                          <div className="p-4 border rounded-lg mt-4 space-y-4">
                            <h3 className="font-semibold">Generador para Equipos de Soporte</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                               <Input placeholder="Tipo Equipo" defaultValue="SOP" onChange={(e) => setSoporteState(s => ({ ...s, tipo: e.target.value }))} />
                                <Input type="number" placeholder="Consecutivo" defaultValue="001" onChange={(e) => setSoporteState(s => ({ ...s, consecutivo: e.target.value }))} />
                                <Select onValueChange={(value) => setSoporteState(s => ({ ...s, ciudad: value }))}>
                                    <SelectTrigger><SelectValue placeholder="Seleccionar Ciudad..." /></SelectTrigger>
                                     <SelectContent>
                                         {uniqueCities.map(city => <SelectItem key={city.nom} value={city.nom}>{city.municipio}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                <Select onValueChange={(value) => setSoporteState(s => ({ ...s, regional: value }))}>
                                    <SelectTrigger><SelectValue placeholder="Seleccionar Regional..." /></SelectTrigger>
                                     <SelectContent>
                                       {uniqueDepartments.map(d => <SelectItem key={d.nom} value={d.nom}>{d.departamento}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="bg-muted p-3 rounded-md flex justify-between items-center">
                                <span className="font-mono font-semibold text-lg">{soporteName}</span>
                                <Button size="icon" variant="ghost" onClick={() => handleCopy(soporteName, 'soporte')}>
                                    {copied === 'soporte' ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                                </Button>
                            </div>
                        </div>
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    );
};

export default NomenclatureGenerator;
