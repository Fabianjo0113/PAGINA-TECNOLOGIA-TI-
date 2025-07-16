
"use client";

import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Copy, Check, Wand2, Users, User, Server } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { nomenclatureData, regionalData } from '@/lib/nomenclatura-data';
import { cn } from '@/lib/utils';

const NomenclatureGenerator = () => {
    const [atusState, setAtusState] = useState({ modulo: 'UNO', ciudad: '', regional: '' });
    const [gerenciasState, setGerenciasState] = useState({ cargo: '', iniciales: '', regional: '' });
    const [soporteState, setSoporteState] = useState({ tipo: 'SOP', consecutivo: '001', ciudad: '', regional: '' });
    const [copied, setCopied] = useState<string | null>(null);

    const atusName = useMemo(() => {
        const regionalInfo = regionalData.find(r => r.nom === atusState.regional);
        return `ATU-${atusState.modulo || 'MODULO'}-${atusState.ciudad || 'CIUDAD'}-${regionalInfo?.nom || 'REG'}`;
    }, [atusState]);

    const gerenciasName = useMemo(() => {
        const cargoInfo = nomenclatureData.find(c => c.nom === gerenciasState.cargo);
        return `${gerenciasState.cargo || 'CARGO'}-${(gerenciasState.iniciales || 'INICIALES').toUpperCase()}-${gerenciasState.regional || 'REG'}`;
    }, [gerenciasState]);

    const soporteName = useMemo(() => {
        const regionalInfo = regionalData.find(r => r.nom === soporteState.regional);
        return `${soporteState.tipo || 'TIPO'}-${soporteState.consecutivo.padStart(3, '0')}-${soporteState.ciudad || 'CIUDAD'}-${soporteState.regional || 'REG'}`;
    }, [soporteState]);

    const handleCopy = (text: string, id: string) => {
        navigator.clipboard.writeText(text);
        setCopied(id);
        setTimeout(() => setCopied(null), 2000);
    };
    
    const uniqueCities = [...new Map(regionalData.map(item => [item.municipio, item])).values()].sort((a,b) => a.municipio.localeCompare(b.municipio));
    const uniqueDepartments = [...new Map(regionalData.map(item => [item.departamento, item])).values()].sort((a,b) => a.departamento.localeCompare(b.departamento));

    return (
        <Card className="w-full max-w-4xl mx-auto shadow-lg">
            <CardHeader className="text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 mb-4">
                    <Wand2 className="h-6 w-6 text-primary"/>
                </div>
                <CardTitle className="text-2xl font-bold">
                    Generador de Nomenclatura
                </CardTitle>
                <CardDescription>
                    Selecciona las opciones para generar automáticamente el nombre del equipo según las convenciones.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Tabs defaultValue="gerencias" className="w-full">
                    <TabsList className="grid w-full grid-cols-3 bg-muted p-1 h-auto">
                         <TabsTrigger value="gerencias" className="flex gap-2 items-center text-xs sm:text-sm py-2.5 transition-all duration-200">
                           <Users className="h-4 w-4" /> Usuarios Gerencias
                         </TabsTrigger>
                         <TabsTrigger value="atus" className="flex gap-2 items-center text-xs sm:text-sm py-2.5 transition-all duration-200">
                           <User className="h-4 w-4" /> Usuarios ATUS
                         </TabsTrigger>
                         <TabsTrigger value="soporte" className="flex gap-2 items-center text-xs sm:text-sm py-2.5 transition-all duration-200">
                           <Server className="h-4 w-4" /> Equipos Soporte
                         </TabsTrigger>
                    </TabsList>

                    <div className="mt-6">
                        {/* Gerencias */}
                        <TabsContent value="gerencias">
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                                   <Select onValueChange={(value) => setGerenciasState(s => ({ ...s, cargo: value }))}>
                                        <SelectTrigger className="h-10 text-base"><SelectValue placeholder="Cargo..." /></SelectTrigger>
                                        <SelectContent>
                                            {nomenclatureData.map(c => <SelectItem key={`${c.item}-${c.nom}`} value={c.nom}>{c.cargo}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                    <Input placeholder="Iniciales Usuario" className="h-10 text-base" onChange={(e) => setGerenciasState(s => ({ ...s, iniciales: e.target.value }))} />
                                    <Select onValueChange={(value) => setGerenciasState(s => ({ ...s, regional: value }))}>
                                        <SelectTrigger className="h-10 text-base"><SelectValue placeholder="Regional..." /></SelectTrigger>
                                        <SelectContent>
                                           {uniqueDepartments.map(d => <SelectItem key={`${d.departamento}-${d.nom}`} value={d.nom}>{d.departamento}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="bg-primary/5 border-2 border-dashed border-primary/20 p-4 rounded-lg flex justify-between items-center transition-all hover:border-primary/50">
                                    <span className="font-mono font-semibold text-xl sm:text-2xl text-primary tracking-wider">{gerenciasName}</span>
                                    <Button size="icon" variant="ghost" className="h-10 w-10" onClick={() => handleCopy(gerenciasName, 'gerencias')}>
                                        {copied === 'gerencias' ? <Check className="h-5 w-5 text-green-500" /> : <Copy className="h-5 w-5" />}
                                    </Button>
                                </div>
                            </div>
                        </TabsContent>

                        {/* ATUS */}
                        <TabsContent value="atus">
                             <div className="space-y-6">
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                                    <Input placeholder="Módulo (ej: UNO)" defaultValue="UNO" className="h-10 text-base" onChange={(e) => setAtusState(s => ({ ...s, modulo: e.target.value }))} />
                                    <Select onValueChange={(value) => setAtusState(s => ({ ...s, ciudad: value }))}>
                                        <SelectTrigger className="h-10 text-base"><SelectValue placeholder="Ciudad..." /></SelectTrigger>
                                        <SelectContent>
                                             {uniqueCities.map(city => <SelectItem key={`${city.municipio}-${city.nom}`} value={city.nom}>{city.municipio}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                    <Select onValueChange={(value) => setAtusState(s => ({ ...s, regional: value }))}>
                                        <SelectTrigger className="h-10 text-base"><SelectValue placeholder="Regional..." /></SelectTrigger>
                                         <SelectContent>
                                           {uniqueDepartments.map(d => <SelectItem key={`${d.departamento}-${d.nom}`} value={d.nom}>{d.departamento}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="bg-primary/5 border-2 border-dashed border-primary/20 p-4 rounded-lg flex justify-between items-center transition-all hover:border-primary/50">
                                    <span className="font-mono font-semibold text-xl sm:text-2xl text-primary tracking-wider">{atusName}</span>
                                    <Button size="icon" variant="ghost" className="h-10 w-10" onClick={() => handleCopy(atusName, 'atus')}>
                                        {copied === 'atus' ? <Check className="h-5 w-5 text-green-500" /> : <Copy className="h-5 w-5" />}
                                    </Button>
                                </div>
                            </div>
                        </TabsContent>

                        {/* Soporte */}
                        <TabsContent value="soporte">
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
                                   <Input placeholder="Tipo Equipo" defaultValue="SOP" className="h-10 text-base" onChange={(e) => setSoporteState(s => ({ ...s, tipo: e.target.value }))} />
                                    <Input type="number" placeholder="Consecutivo" defaultValue="001" className="h-10 text-base" onChange={(e) => setSoporteState(s => ({ ...s, consecutivo: e.target.value }))} />
                                    <Select onValueChange={(value) => setSoporteState(s => ({ ...s, ciudad: value }))}>
                                        <SelectTrigger className="h-10 text-base"><SelectValue placeholder="Ciudad..." /></SelectTrigger>
                                         <SelectContent>
                                             {uniqueCities.map(city => <SelectItem key={`${city.municipio}-${city.nom}`} value={city.nom}>{city.municipio}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                    <Select onValueChange={(value) => setSoporteState(s => ({ ...s, regional: value }))}>
                                        <SelectTrigger className="h-10 text-base"><SelectValue placeholder="Regional..." /></SelectTrigger>
                                         <SelectContent>
                                           {uniqueDepartments.map(d => <SelectItem key={`${d.departamento}-${d.nom}`} value={d.nom}>{d.departamento}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="bg-primary/5 border-2 border-dashed border-primary/20 p-4 rounded-lg flex justify-between items-center transition-all hover:border-primary/50">
                                    <span className="font-mono font-semibold text-xl sm:text-2xl text-primary tracking-wider">{soporteName}</span>
                                    <Button size="icon" variant="ghost" className="h-10 w-10" onClick={() => handleCopy(soporteName, 'soporte')}>
                                        {copied === 'soporte' ? <Check className="h-5 w-5 text-green-500" /> : <Copy className="h-5 w-5" />}
                                    </Button>
                                </div>
                            </div>
                        </TabsContent>
                    </div>
                </Tabs>
            </CardContent>
        </Card>
    );
};

export default NomenclatureGenerator;
