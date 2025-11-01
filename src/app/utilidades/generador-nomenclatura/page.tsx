
"use client";

import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Copy, Check, Wand2, Users, User, Server, Info } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { nomenclatureData, regionalData } from '@/lib/nomenclatura-data';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  DialogTrigger,
} from "@/components/ui/dialog";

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
        return `${gerenciasState.cargo || 'CARGO'}-${(gerenciasState.iniciales || 'INICIALES').toUpperCase()}-${gerenciasState.regional || 'REG'}`;
    }, [gerenciasState]);

    const soporteName = useMemo(() => {
        return `${soporteState.tipo || 'TIPO'}-${soporteState.consecutivo.padStart(3, '0')}-${soporteState.ciudad || 'CIUDAD'}-${soporteState.regional || 'REG'}`;
    }, [soporteState]);

    const handleCopy = (text: string, id: string) => {
        navigator.clipboard.writeText(text);
        setCopied(id);
        setTimeout(() => setCopied(null), 2000);
    };
    
    const uniqueCities = [...new Map(regionalData.map(item => [item.municipio, item])).values()].sort((a,b) => a.municipio.localeCompare(b.municipio));
    const uniqueDepartments = [...new Map(regionalData.map(item => [item.departamento, item])).values()].sort((a,b) => a.departamento.localeCompare(b.departamento));
    
    const cargoOptions = useMemo(() => nomenclatureData.map(c => ({ value: c.nom, label: c.cargo })), []);
    const regionalOptions = useMemo(() => uniqueDepartments.map(d => ({ value: d.nom, label: d.departamento })), [uniqueDepartments]);
    const cityOptions = useMemo(() => uniqueCities.map(city => ({ value: city.nom, label: city.municipio })), [uniqueCities]);


    return (
        <div className="w-full space-y-6">
            <header className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight">Generador de Nomenclatura</h1>
                 <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                            <Info className="h-5 w-5 text-muted-foreground" />
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Generador de Nomenclatura</DialogTitle>
                            <DialogDescription>
                                Crea nombres de equipo estandarizados de forma rápida y sencilla.
                            </DialogDescription>
                        </DialogHeader>
                         <DialogFooter>
                            <DialogClose asChild>
                                <Button type="button">Cerrar</Button>
                            </DialogClose>
                        </DialogFooter>
                    </DialogContent>
                  </Dialog>
            </header>

            <Card className="shadow-lg">
                <CardContent className="p-0">
                    <Tabs defaultValue="gerencias" className="w-full">
                        <TabsList className="grid w-full grid-cols-3 bg-muted p-1 h-auto rounded-t-lg rounded-b-none">
                            <TabsTrigger value="gerencias" className="py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm">
                            <Users className="mr-2 h-4 w-4" /> Usuarios Gerencias
                            </TabsTrigger>
                            <TabsTrigger value="atus" className="py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm">
                            <User className="mr-2 h-4 w-4" /> Usuarios ATUS
                            </TabsTrigger>
                            <TabsTrigger value="soporte" className="py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm">
                            <Server className="mr-2 h-4 w-4" /> Equipos Soporte
                            </TabsTrigger>
                        </TabsList>

                        <div className="p-6">
                            {/* Gerencias */}
                            <TabsContent value="gerencias">
                                <div className="space-y-6">
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                                        <div className="space-y-2">
                                            <Label>Cargo</Label>
                                            <Select value={gerenciasState.cargo} onValueChange={(value) => setGerenciasState(s => ({ ...s, cargo: value }))}>
                                                <SelectTrigger><SelectValue placeholder="Seleccionar Cargo..." /></SelectTrigger>
                                                <SelectContent><ScrollArea className="h-[200px]">{cargoOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</ScrollArea></SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Iniciales del Usuario</Label>
                                            <Input placeholder="Ej: JPEREZ" className="h-10 text-base" onChange={(e) => setGerenciasState(s => ({ ...s, iniciales: e.target.value }))} />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Regional</Label>
                                             <Select value={gerenciasState.regional} onValueChange={(value) => setGerenciasState(s => ({ ...s, regional: value }))}>
                                                <SelectTrigger><SelectValue placeholder="Seleccionar Regional..." /></SelectTrigger>
                                                <SelectContent><ScrollArea className="h-[200px]">{regionalOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</ScrollArea></SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                    <div className="bg-muted/50 p-4 rounded-lg flex justify-between items-center transition-all">
                                        <span className="font-mono font-semibold text-xl sm:text-2xl text-foreground tracking-wider">{gerenciasName}</span>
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
                                        <div className="space-y-2">
                                            <Label>Módulo</Label>
                                            <Input placeholder="Módulo (ej: UNO)" defaultValue="UNO" className="h-10 text-base" onChange={(e) => setAtusState(s => ({ ...s, modulo: e.target.value }))} />
                                        </div>
                                         <div className="space-y-2">
                                            <Label>Ciudad/Municipio</Label>
                                            <Select value={atusState.ciudad} onValueChange={(value) => setAtusState(s => ({ ...s, ciudad: value }))}>
                                                <SelectTrigger><SelectValue placeholder="Seleccionar Ciudad..." /></SelectTrigger>
                                                <SelectContent><ScrollArea className="h-[200px]">{cityOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</ScrollArea></SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Regional</Label>
                                            <Select value={atusState.regional} onValueChange={(value) => setAtusState(s => ({ ...s, regional: value }))}>
                                                <SelectTrigger><SelectValue placeholder="Seleccionar Regional..." /></SelectTrigger>
                                                <SelectContent><ScrollArea className="h-[200px]">{regionalOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</ScrollArea></SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                    <div className="bg-muted/50 p-4 rounded-lg flex justify-between items-center transition-all">
                                        <span className="font-mono font-semibold text-xl sm:text-2xl text-foreground tracking-wider">{atusName}</span>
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
                                        <div className="space-y-2">
                                            <Label>Tipo Equipo</Label>
                                            <Input placeholder="Tipo Equipo" defaultValue="SOP" className="h-10 text-base" onChange={(e) => setSoporteState(s => ({ ...s, tipo: e.target.value }))} />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Consecutivo</Label>
                                            <Input type="number" placeholder="001" defaultValue="001" className="h-10 text-base" onChange={(e) => setSoporteState(s => ({ ...s, consecutivo: e.target.value }))} />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Ciudad/Municipio</Label>
                                            <Select value={soporteState.ciudad} onValueChange={(value) => setSoporteState(s => ({ ...s, ciudad: value }))}>
                                                <SelectTrigger><SelectValue placeholder="Seleccionar Ciudad..." /></SelectTrigger>
                                                <SelectContent><ScrollArea className="h-[200px]">{cityOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</ScrollArea></SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Regional</Label>
                                            <Select value={soporteState.regional} onValueChange={(value) => setSoporteState(s => ({ ...s, regional: value }))}>
                                                <SelectTrigger><SelectValue placeholder="Seleccionar Regional..." /></SelectTrigger>
                                                <SelectContent><ScrollArea className="h-[200px]">{regionalOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</ScrollArea></SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                    <div className="bg-muted/50 p-4 rounded-lg flex justify-between items-center transition-all">
                                        <span className="font-mono font-semibold text-xl sm:text-2xl text-foreground tracking-wider">{soporteName}</span>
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
        </div>
    );
};

export default NomenclatureGenerator;

    