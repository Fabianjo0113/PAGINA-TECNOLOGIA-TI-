

"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plane, Bus, Utensils, Search, Edit, Loader2, Check, ChevronsUpDown, PlusCircle, Trash2 } from 'lucide-react';
import { viaticosData as initialViaticosData, transporteUrbanoData, alimentacionData, getViaticoRates } from '@/lib/viaticos-data';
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
  const [localViaticosData, setLocalViaticosData] = useState(initialViaticosData);
  const cities = ['CARTAGENA', 'BARRANQUILLA', 'SANTA MARTA', 'MONTERIA', 'SINCELEJO', 'EL CARMEN', 'MAGANGUE'];
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRow, setSelectedRow] = useState<string | null>(null);
  const [isManageRatesOpen, setIsManageRatesOpen] = useState(false);
  
  const initialFormData = {
      municipio: '',
      newMunicipio: '',
      origen: '',
      pernoctado: '',
      sinPernoctar: '',
      transporte: '',
      section: ''
  };
  const [formData, setFormData] = useState(initialFormData);

  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);

  const allMunicipios = useMemo(() => 
    [...new Set(localViaticosData.map(item => item.municipio))]
    .sort()
    .map(m => ({ label: m, value: m })), [localViaticosData]);
    
  const uniqueSections = useMemo(() => [...new Set(localViaticosData.map(item => (item as any).section || 'INDEFINIDO'))], [localViaticosData]);

  // Effect to auto-fill form when selecting an existing municipality and origin
  useEffect(() => {
    if (formData.municipio && formData.origen) {
      const existingEntry = localViaticosData.find(item => item.municipio.toUpperCase() === formData.municipio.toUpperCase());
      if (existingEntry) {
          const rates = getViaticoRates(formData.municipio, formData.origen);
          setFormData(prev => ({
              ...prev,
              newMunicipio: '', // Clear new municipio field
              section: (existingEntry as any).section || prev.section,
              pernoctado: rates?.[0]?.toString() || '',
              sinPernoctar: rates?.[1]?.toString() || '',
              transporte: rates?.[2]?.toString() || ''
          }));
      }
    }
  }, [formData.municipio, formData.origen, localViaticosData]);
  
  const handleSaveRate = async () => {
    setIsSaving(true);
    
    // Simulate saving logic
    setTimeout(() => {
        const targetMunicipio = formData.newMunicipio.trim().toUpperCase() || formData.municipio;
        if (!targetMunicipio) {
            toast({ title: "Error", description: "El nombre del municipio no puede estar vacío.", variant: "destructive" });
            setIsSaving(false);
            return;
        }

        setLocalViaticosData(currentData => {
            const entryIndex = currentData.findIndex(item => item.municipio.toUpperCase() === targetMunicipio);
            const newRates: { [key: string]: any } = {};
            const cityKey = formData.origen.toLowerCase().replace(/ /g, ''); // e.g., 'elCarmen'

            newRates[cityKey] = [
                parseFloat(formData.pernoctado) || undefined,
                parseFloat(formData.sinPernoctar) || undefined,
                parseFloat(formData.transporte) || undefined
            ];

            if (entryIndex > -1) {
                // Update existing entry
                const updatedEntry = { ...currentData[entryIndex], ...newRates, section: formData.section };
                const newData = [...currentData];
                newData[entryIndex] = updatedEntry;
                return newData;
            } else {
                // Add new entry
                const newEntry = {
                    municipio: targetMunicipio,
                    section: formData.section,
                    cartagena: [], barranquilla: [], santaMarta: [], monteria: [], sincelejo: [], elCarmen: [], magangue: [],
                    ...newRates
                };
                return [...currentData, newEntry];
            }
        });
        
        toast({ title: "Cambios Guardados", description: `Las tarifas para ${targetMunicipio} han sido actualizadas localmente.`});
        setIsManageRatesOpen(false);
        setIsSaving(false);
    }, 1000);
  };
  
  const handleDeleteRate = () => {
    if (!formData.municipio) {
        toast({ title: "Error", description: "Por favor, seleccione un municipio para eliminar.", variant: "destructive" });
        return;
    }
    setLocalViaticosData(currentData => currentData.filter(item => item.municipio.toUpperCase() !== formData.municipio.toUpperCase()));
    toast({ title: "Municipio Eliminado", description: `El municipio ${formData.municipio} ha sido eliminado localmente.`});
    setIsManageRatesOpen(false);
  };


  const groupedData = useMemo(() => {
    const grouped = localViaticosData.reduce((acc, item) => {
      const section = (item as any).section || 'INDEFINIDO';
      if (!acc[section]) {
        acc[section] = [];
      }
      acc[section].push(item);
      return acc;
    }, {} as Record<string, typeof localViaticosData>);
    return grouped;
  }, [localViaticosData]);

  const filteredGroupedData = useMemo(() => {
    if (!searchTerm) {
      return groupedData;
    }

    const lowercasedFilter = searchTerm.toLowerCase();
    const filtered: Record<string, typeof localViaticosData> = {};

    for (const section in groupedData) {
      const matchingItems = groupedData[section].filter(item =>
        item.municipio.toLowerCase().includes(lowercasedFilter)
      );
      if (matchingItems.length > 0) {
        filtered[section] = matchingItems;
      }
    }
    return filtered;
  }, [searchTerm, groupedData]);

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
        <div className="flex justify-between items-center gap-4 mb-8">
            <div className="relative flex-grow-0">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                    type="search"
                    placeholder="Buscar municipio..."
                    className="pl-8"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            <div className="flex flex-grow justify-center items-center gap-4">
                <h1 className="text-3xl font-bold text-center">Tabla de Viáticos</h1>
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
                    <DialogHeader>
                        <DialogTitle>Gestionar Tarifas de Viáticos</DialogTitle>
                        <DialogDescription>
                            Seleccione un municipio para editar o agregue uno nuevo.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="space-y-2">
                            <Label>Editar Municipio Existente</Label>
                            <Select onValueChange={(value) => setFormData(prev => ({...prev, municipio: value, newMunicipio: ''}))} value={formData.municipio}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Seleccionar municipio..." />
                                </SelectTrigger>
                                <SelectContent>
                                    <ScrollArea className="h-[200px]">
                                        {allMunicipios.map(option => (
                                            <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                        ))}
                                    </ScrollArea>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="relative">
                          <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
                          <div className="relative flex justify-center text-xs uppercase"><span className="bg-background px-2 text-muted-foreground">O</span></div>
                       </div>
                        <div className="space-y-2">
                            <Label htmlFor="new-municipio">Agregar Nuevo Municipio</Label>
                            <Input 
                                id="new-municipio" 
                                placeholder="Escribir nombre del nuevo municipio" 
                                value={formData.newMunicipio} 
                                onChange={(e) => setFormData(prev => ({...prev, newMunicipio: e.target.value, municipio: ''}))} 
                            />
                        </div>
                        <hr/>
                       <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="section">Regional</Label>
                                <Select value={formData.section} onValueChange={(value) => setFormData({...formData, section: value})}>
                                    <SelectTrigger id="section"><SelectValue placeholder="Seleccionar Regional" /></SelectTrigger>
                                    <SelectContent>{uniqueSections.map(section => <SelectItem key={section} value={section}>{section}</SelectItem>)}</SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="origen">Origen (Hub)</Label>
                                <Select value={formData.origen} onValueChange={(value) => setFormData({...formData, origen: value})}>
                                    <SelectTrigger id="origen"><SelectValue placeholder="Seleccionar Origen" /></SelectTrigger>
                                    <SelectContent>{cities.map(city => <SelectItem key={city} value={city}>{city}</SelectItem>)}</SelectContent>
                                </Select>
                            </div>
                       </div>
                      <div className="grid grid-cols-3 gap-4">
                         <div className="space-y-2">
                           <Label htmlFor="pernoctado">V. Pernoctado</Label>
                           <Input id="pernoctado" type="number" value={formData.pernoctado} onChange={(e) => setFormData({...formData, pernoctado: e.target.value})} />
                         </div>
                         <div className="space-y-2">
                           <Label htmlFor="sinPernoctar">V. sin Pernoctar</Label>
                           <Input id="sinPernoctar" type="number" value={formData.sinPernoctar} onChange={(e) => setFormData({...formData, sinPernoctar: e.target.value})} />
                         </div>
                         <div className="space-y-2">
                           <Label htmlFor="transporte">Transporte</Label>
                           <Input id="transporte" type="number" value={formData.transporte} onChange={(e) => setFormData({...formData, transporte: e.target.value})} />
                         </div>
                      </div>
                    </div>
                    <DialogFooter className="justify-between">
                        <div>
                             <Button type="button" variant="destructive" onClick={handleDeleteRate} disabled={!formData.municipio}>
                                <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                            </Button>
                        </div>
                        <div className="flex gap-2">
                           <Button type="button" variant="ghost" onClick={() => setFormData(initialFormData)}>Limpiar</Button>
                           <Button type="button" onClick={handleSaveRate} disabled={isSaving}>
                             {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                             Guardar Cambios
                           </Button>
                        </div>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
            </div>
        </div>
      <div>
        <Card>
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
                                  className={cn(
                                    "cursor-pointer transition-colors duration-200 hover:bg-blue-50",
                                    selectedRow === item.municipio && 'bg-blue-100 hover:bg-blue-100/80 border-blue-200'
                                  )}
                                >
                                    <TableCell className="border p-2 font-medium">{item.municipio}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency(getViaticoRates(item.municipio, 'CARTAGENA')?.[0])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency(getViaticoRates(item.municipio, 'CARTAGENA')?.[1])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency(getViaticoRates(item.municipio, 'CARTAGENA')?.[2])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency(getViaticoRates(item.municipio, 'BARRANQUILLA')?.[0])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency(getViaticoRates(item.municipio, 'BARRANQUILLA')?.[1])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency(getViaticoRates(item.municipio, 'BARRANQUILLA')?.[2])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency(getViaticoRates(item.municipio, 'SANTA MARTA')?.[0])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency(getViaticoRates(item.municipio, 'SANTA MARTA')?.[1])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency(getViaticoRates(item.municipio, 'SANTA MARTA')?.[2])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency(getViaticoRates(item.municipio, 'MONTERIA')?.[0])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency(getViaticoRates(item.municipio, 'MONTERIA')?.[1])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency(getViaticoRates(item.municipio, 'MONTERIA')?.[2])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency(getViaticoRates(item.municipio, 'SINCELEJO')?.[0])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency(getViaticoRates(item.municipio, 'SINCELEJO')?.[1])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency(getViaticoRates(item.municipio, 'SINCELEJO')?.[2])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency(getViaticoRates(item.municipio, 'EL CARMEN')?.[0])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency(getViaticoRates(item.municipio, 'EL CARMEN')?.[1])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency(getViaticoRates(item.municipio, 'EL CARMEN')?.[2])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency(getViaticoRates(item.municipio, 'MAGANGUE')?.[0])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency(getViaticoRates(item.municipio, 'MAGANGUE')?.[1])}</TableCell>
                                    <TableCell className="border p-2 text-right">{formatCurrency(getViaticoRates(item.municipio, 'MAGANGUE')?.[2])}</TableCell>
                                </TableRow>
                                ))}
                            </React.Fragment>
                        ))
                    ) : (
                        <TableRow>
                            <TableCell colSpan={cities.length * 3 + 1} className="text-center h-24 text-muted-foreground">
                                {`No se encontraron municipios que coincidan con "${searchTerm}".`}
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
