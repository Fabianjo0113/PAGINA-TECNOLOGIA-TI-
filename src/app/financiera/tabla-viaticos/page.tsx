
"use client";

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plane, Bus, Utensils, Search, Edit, Loader2, Check, ChevronsUpDown, PlusCircle } from 'lucide-react';
import { viaticosData as staticViaticosData, transporteUrbanoData, alimentacionData, getViaticoRates, type RateTuple } from '@/lib/viaticos-data';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { ScrollArea } from '@/components/ui/scroll-area';

const formatCurrency = (value: number | undefined | null) => {
    if (value === undefined || value === null) return 'N/A';
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(value);
};

export default function TablaViaticosPage() {
  const cities = ['CARTAGENA', 'BARRANQUILLA', 'SANTA MARTA', 'MONTERIA', 'SINCELEJO', 'EL CARMEN', 'MAGANGUE'];
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRow, setSelectedRow] = useState<string | null>(null);
  const [isManageRatesOpen, setIsManageRatesOpen] = useState(false);
  
  const initialFormData = {
      municipio: '',
      origen: '',
      pernoctado: '',
      sinPernoctar: '',
      transporte: '',
      section: ''
  };
  const [formData, setFormData] = useState(initialFormData);

  const [viaticosData, setViaticosData] = useState<typeof staticViaticosData>(staticViaticosData);
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  
  const allMunicipios = useMemo(() => 
    [...new Set(viaticosData.map(item => item.municipio))]
    .sort()
    .map(m => ({ label: m, value: m })), [viaticosData]);

  // Effect to auto-fill form when selecting an existing municipality and origin
  useEffect(() => {
    if (formData.municipio && formData.origen) {
      const existingEntry = viaticosData.find(item => item.municipio.toUpperCase() === formData.municipio.toUpperCase());
      if (existingEntry) {
          const rates = getViaticoRates(formData.municipio, formData.origen);
          setFormData(prev => ({
              ...prev,
              section: (existingEntry as any).section || prev.section,
              pernoctado: rates?.[0]?.toString() || '',
              sinPernoctar: rates?.[1]?.toString() || '',
              transporte: rates?.[2]?.toString() || ''
          }));
      }
    }
  }, [formData.municipio, formData.origen, viaticosData]);

  const handleSaveRate = async () => {
    setIsSaving(true);
    await new Promise(resolve => setTimeout(resolve, 500));
    
    setViaticosData(prevData => {
      const newData = [...prevData];
      const { municipio, origen, pernoctado, sinPernoctar, transporte, section } = formData;
      const municipioUpper = municipio.toUpperCase();
      const originKey = origen.toLowerCase().replace(/ /g, '') as keyof typeof newData[0];
      const existingIndex = newData.findIndex(item => item.municipio.toUpperCase() === municipioUpper);
      
      const rates: RateTuple = [
          parseInt(pernoctado, 10) || undefined,
          parseInt(sinPernoctar, 10) || undefined,
          parseInt(transporte, 10) || undefined,
      ];
      
      if (existingIndex > -1) {
          const updatedItem = { ...newData[existingIndex] };
          (updatedItem as any)[originKey] = rates;
          if (section) (updatedItem as any).section = section;
          newData[existingIndex] = updatedItem;
      } else {
          const newItem: any = { municipio: municipioUpper, section: section || 'INDEFINIDO' };
          newItem[originKey] = rates;
          newData.push(newItem);
      }
      return newData;
    });

    setIsSaving(false);
    toast({ title: "Tarifa Guardada", description: `La tarifa para ${formData.municipio} desde ${formData.origen} ha sido guardada.`});
    setIsManageRatesOpen(false);
  };

  const filteredGroupedData = useMemo(() => {
    const grouped = viaticosData.reduce((acc, item) => {
      const section = (item as any).section || 'INDEFINIDO';
      if (!acc[section]) {
        acc[section] = [];
      }
      acc[section].push(item);
      return acc;
    }, {} as Record<string, typeof viaticosData>);
  
    if (!searchTerm) {
      return grouped;
    }

    const lowercasedFilter = searchTerm.toLowerCase();
    const filtered: Record<string, typeof viaticosData> = {};

    for (const section in grouped) {
      const matchingItems = grouped[section].filter(item =>
        item.municipio.toLowerCase().includes(lowercasedFilter)
      );
      if (matchingItems.length > 0) {
        filtered[section] = matchingItems;
      }
    }
    return filtered;

  }, [searchTerm, viaticosData]);
  
  const uniqueSections = useMemo(() => [...new Set(staticViaticosData.map(item => (item as any).section || 'INDEFINIDO'))], []);

  useEffect(() => {
    if (searchTerm) {
      const sections = Object.values(filteredGroupedData);
      if (sections.length === 1 && sections[0].length === 1) {
        setSelectedRow(sections[0][0].municipio);
      } else {
        setSelectedRow(null);
      }
    } else {
        setSelectedRow(null);
    }
  }, [searchTerm, filteredGroupedData]);


  return (
    <div className="w-full space-y-8">
      <div>
        <div className="flex flex-col sm:flex-row justify-start items-start sm:items-center gap-4 mb-8">
            <h1 className="text-3xl font-bold">Tabla de Viáticos</h1>
             <div className="relative w-full sm:w-64">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                    type="search"
                    placeholder="Buscar municipio..."
                    className="pl-8"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
        </div>
        <Card>
            <CardHeader className="flex flex-row justify-between items-center">
              <CardTitle className="flex items-center gap-2">
                  <Plane />
                  <span>Tabla Principal de Viáticos</span>
              </CardTitle>
                <Dialog open={isManageRatesOpen} onOpenChange={(open) => {
                    setIsManageRatesOpen(open);
                    if (!open) setFormData(initialFormData);
                }}>
                  <DialogTrigger asChild>
                    <Button>
                      <Edit className="mr-2 h-4 w-4" />
                      Gestionar Tarifas
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader className="flex-row justify-between items-center">
                        <div>
                            <DialogTitle>Gestionar Tarifas de Viáticos</DialogTitle>
                            <DialogDescription>
                                Añada o actualice las tarifas para un municipio y origen específicos.
                            </DialogDescription>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => setFormData(initialFormData)}>
                          <PlusCircle className="mr-2 h-4 w-4" />
                          Nuevo Municipio
                        </Button>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                       <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="municipio" className="text-right">Municipio</Label>
                           <div className="col-span-3">
                              <Popover>
                                <PopoverTrigger asChild>
                                  <Button variant="outline" className="w-full justify-between font-normal">
                                    {formData.municipio || "Seleccionar o crear..."}
                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                  </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                                  <Command>
                                    <CommandInput 
                                      placeholder="Buscar o crear municipio..." 
                                      value={formData.municipio}
                                      onValueChange={(value) => setFormData({...formData, municipio: value})}
                                    />
                                    <CommandList>
                                      <ScrollArea className="h-48">
                                        <CommandEmpty>No se encontraron municipios. Puede crear uno nuevo.</CommandEmpty>
                                        <CommandGroup>
                                          {allMunicipios.map(m => (
                                            <CommandItem key={m.value} value={m.value} onSelect={(currentValue) => setFormData(prev => ({...prev, municipio: currentValue.toUpperCase()}))}>
                                              <Check className={cn("mr-2 h-4 w-4", formData.municipio === m.value ? "opacity-100" : "opacity-0")} />
                                              {m.label}
                                            </CommandItem>
                                          ))}
                                        </CommandGroup>
                                      </ScrollArea>
                                    </CommandList>
                                  </Command>
                                </PopoverContent>
                              </Popover>
                           </div>
                        </div>
                       <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="section" className="text-right">Regional</Label>
                        <Select value={formData.section} onValueChange={(value) => setFormData({...formData, section: value})}>
                            <SelectTrigger className="col-span-3">
                                <SelectValue placeholder="Seleccionar Regional" />
                            </SelectTrigger>
                            <SelectContent>
                                {uniqueSections.map(section => <SelectItem key={section} value={section}>{section}</SelectItem>)}
                            </SelectContent>
                        </Select>
                      </div>
                      <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="origen" className="text-right">Origen (Hub)</Label>
                        <Select value={formData.origen} onValueChange={(value) => setFormData({...formData, origen: value})}>
                            <SelectTrigger className="col-span-3">
                                <SelectValue placeholder="Seleccionar Origen" />
                            </SelectTrigger>
                            <SelectContent>
                                {cities.map(city => <SelectItem key={city} value={city}>{city}</SelectItem>)}
                            </SelectContent>
                        </Select>
                      </div>
                      <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="pernoctado" className="text-right">V. Pernoctado</Label>
                        <Input id="pernoctado" type="number" value={formData.pernoctado} onChange={(e) => setFormData({...formData, pernoctado: e.target.value})} className="col-span-3" />
                      </div>
                       <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="sinPernoctar" className="text-right">V. sin Pernoctar</Label>
                        <Input id="sinPernoctar" type="number" value={formData.sinPernoctar} onChange={(e) => setFormData({...formData, sinPernoctar: e.target.value})} className="col-span-3" />
                      </div>
                       <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="transporte" className="text-right">Transporte</Label>
                        <Input id="transporte" type="number" value={formData.transporte} onChange={(e) => setFormData({...formData, transporte: e.target.value})} className="col-span-3" />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button type="button" onClick={handleSaveRate} disabled={isSaving}>
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        Guardar Cambios
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
            </CardHeader>
            <CardContent>
            <div className="overflow-auto relative">
                <Table className="border border-collapse min-w-full">
                <TableHeader>
                    <TableRow className="bg-gray-100">
                    <TableHead rowSpan={2} className="border align-middle text-center font-semibold text-black p-1 min-w-[150px]">MUNICIPIO</TableHead>
                    {cities.map(city => (
                        <TableHead key={city} colSpan={3} className="border text-center font-semibold text-black p-1 bg-gray-100">{city}</TableHead>
                    ))}
                    </TableRow>
                    <TableRow className="bg-gray-100">
                    {cities.map(city => (
                        <React.Fragment key={`${city}-cols`}>
                        <TableHead className="border text-center font-semibold text-black text-xs p-1 bg-gray-100">VIATICOS PERNOCTADOS</TableHead>
                        <TableHead className="border text-center font-semibold text-black text-xs p-1 bg-gray-100">VIATICO SIN PERNOCTAR</TableHead>
                        <TableHead className="border text-center font-semibold text-black text-xs p-1 bg-gray-100">TRANSPORTE</TableHead>
                        </React.Fragment>
                    ))}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {Object.keys(filteredGroupedData).length > 0 ? (
                        Object.entries(filteredGroupedData).map(([sectionName, items]) => (
                            <React.Fragment key={sectionName}>
                                <TableRow>
                                    <TableCell className="font-bold border p-2 bg-gray-50">{sectionName}</TableCell>
                                    <TableCell colSpan={cities.length * 3} className="border p-2 bg-gray-50"></TableCell>
                                </TableRow>
                                {items.map((item) => (
                                <TableRow 
                                  key={item.municipio} 
                                  onClick={() => setSelectedRow(item.municipio)}
                                  className={cn("cursor-pointer", selectedRow === item.municipio && 'bg-primary/10')}
                                >
                                    <TableCell className="border p-2 font-medium">{item.municipio}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency((item as any).cartagena?.[0])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency((item as any).cartagena?.[1])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency((item as any).cartagena?.[2])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency((item as any).barranquilla?.[0])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency((item as any).barranquilla?.[1])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency((item as any).barranquilla?.[2])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency((item as any).santaMarta?.[0])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency((item as any).santaMarta?.[1])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency((item as any).santaMarta?.[2])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency((item as any).monteria?.[0])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency((item as any).monteria?.[1])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency((item as any).monteria?.[2])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency((item as any).sincelejo?.[0])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency((item as any).sincelejo?.[1])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency((item as any).sincelejo?.[2])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency((item as any).elCarmen?.[0])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency((item as any).elCarmen?.[1])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency((item as any).elCarmen?.[2])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency((item as any).magangue?.[0])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency((item as any).magangue?.[1])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency((item as any).magangue?.[2])}</TableCell>
                                </TableRow>
                                ))}
                            </React.Fragment>
                        ))
                    ) : (
                        <TableRow>
                            <TableCell colSpan={cities.length * 3 + 1} className="text-center h-24 text-muted-foreground">
                                No se encontraron municipios que coincidan con "{searchTerm}".
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
                </Table>
            </div>
            </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Bus /><span>Transporte Urbano - Taxi</span></CardTitle>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Ciudad</TableHead>
                            <TableHead className="text-right">Valor Diario</TableHead>
                            <TableHead className="text-right">Traslado Aeropuerto</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {transporteUrbanoData.map(item => (
                            <TableRow key={item.ciudad}>
                                <TableCell>{item.ciudad}</TableCell>
                                <TableCell className="text-right">{formatCurrency(item.valorDiario)}</TableCell>
                                <TableCell className="text-right">{formatCurrency(item.trasladoAeropuerto)}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
        <Card>
            <CardHeader>
                 <CardTitle className="flex items-center gap-2"><Utensils /><span>Alimentación por Día</span></CardTitle>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Ciudad</TableHead>
                            <TableHead className="text-right">Valor Diario</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {alimentacionData.map(item => (
                            <TableRow key={item.ciudad}>
                                <TableCell>{item.ciudad}</TableCell>
                                <TableCell className="text-right">{formatCurrency(item.valorDiario)}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
