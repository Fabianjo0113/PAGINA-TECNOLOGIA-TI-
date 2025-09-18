
"use client";

import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Copy, Check, Wand2, Users, User, Server, ChevronsUpDown } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { nomenclatureData, regionalData } from '@/lib/nomenclatura-data';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Label } from '@/components/ui/label';

const Combobox = ({
  options,
  value,
  onChange,
  placeholder,
  label
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
}) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full h-10 justify-between text-base font-normal"
          >
            {value
              ? options.find((option) => option.value === value)?.label
              : placeholder}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
          <Command>
            <CommandInput placeholder="Buscar..." />
            <CommandList>
              <ScrollArea className="h-[200px]">
                  <CommandEmpty>No se encontraron resultados.</CommandEmpty>
                  <CommandGroup>
                  {options.map((option) => (
                      <CommandItem
                        key={option.value + option.label}
                        value={option.value}
                        onSelect={(currentValue) => {
                          onChange(currentValue === value ? "" : currentValue);
                          setOpen(false);
                        }}
                      >
                        <Check
                            className={cn(
                            "mr-2 h-4 w-4",
                            value === option.value ? "opacity-100" : "opacity-0"
                            )}
                        />
                        {option.label}
                      </CommandItem>
                  ))}
                  </CommandGroup>
              </ScrollArea>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
};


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
        <div className="w-full max-w-4xl mx-auto space-y-6">
            <header className="text-center space-y-2">
                <div className="inline-block p-3 bg-primary/10 rounded-full">
                    <Wand2 className="h-8 w-8 text-primary" />
                </div>
                <h1 className="text-3xl font-bold tracking-tight">Generador de Nomenclatura</h1>
                <p className="text-muted-foreground">
                    Selecciona las opciones para generar automáticamente el nombre del equipo según las convenciones.
                </p>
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
                                        <Combobox
                                            label="Cargo"
                                            options={cargoOptions}
                                            value={gerenciasState.cargo}
                                            onChange={(value) => setGerenciasState(s => ({ ...s, cargo: value }))}
                                            placeholder="Seleccionar Cargo..."
                                        />
                                        <div className="space-y-2">
                                            <Label>Iniciales del Usuario</Label>
                                            <Input placeholder="Ej: JPEREZ" className="h-10 text-base" onChange={(e) => setGerenciasState(s => ({ ...s, iniciales: e.target.value }))} />
                                        </div>
                                        <Combobox
                                            label="Regional"
                                            options={regionalOptions}
                                            value={gerenciasState.regional}
                                            onChange={(value) => setGerenciasState(s => ({ ...s, regional: value }))}
                                            placeholder="Seleccionar Regional..."
                                        />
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
                                        <Combobox
                                            label="Ciudad/Municipio"
                                            options={cityOptions}
                                            value={atusState.ciudad}
                                            onChange={(value) => setAtusState(s => ({ ...s, ciudad: value }))}
                                            placeholder="Seleccionar Ciudad..."
                                        />
                                        <Combobox
                                            label="Regional"
                                            options={regionalOptions}
                                            value={atusState.regional}
                                            onChange={(value) => setAtusState(s => ({ ...s, regional: value }))}
                                            placeholder="Seleccionar Regional..."
                                        />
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
                                        <Combobox
                                            label="Ciudad/Municipio"
                                            options={cityOptions}
                                            value={soporteState.ciudad}
                                            onChange={(value) => setSoporteState(s => ({ ...s, ciudad: value }))}
                                            placeholder="Seleccionar Ciudad..."
                                        />
                                        <Combobox
                                            label="Regional"
                                            options={regionalOptions}
                                            value={soporteState.regional}
                                            onChange={(value) => setSoporteState(s => ({ ...s, regional: value }))}
                                            placeholder="Seleccionar Regional..."
                                        />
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
