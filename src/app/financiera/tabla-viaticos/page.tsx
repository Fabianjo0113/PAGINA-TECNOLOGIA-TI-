
"use client";

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plane, Bus, Utensils, Search, Edit, Loader2 } from 'lucide-react';
import { viaticosData as staticViaticosData, transporteUrbanoData, alimentacionData } from '@/lib/viaticos-data';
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
  const [formData, setFormData] = useState({
      municipio: '',
      origen: '',
      pernoctado: '',
      sinPernoctar: '',
      transporte: '',
      section: ''
  });
  const [viaticosData, setViaticosData] = useState<typeof staticViaticosData>(staticViaticosData);
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);

  // No longer fetching from DB as it wasn't implemented. We'll manipulate the static data.
  const fetchRates = useCallback(() => {
    // In a real scenario, this would fetch from a database.
    // For now, it just resets to the static data.
    setViaticosData(staticViaticosData);
  }, []);

  useEffect(() => {
    fetchRates();
  }, [fetchRates]);

  const handleSaveRate = async () => {
    setIsSaving(true);
    // This is a simulation. In a real app, this would be an API call.
    // The change won't persist on page reload as the data is static.
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Logic to add/update the static data in the component's state
    const newViaticosData = [...viaticosData];
    const { municipio, origen, pernoctado, sinPernoctar, transporte, section } = formData;
    const existingIndex = newViaticosData.findIndex(item => item.municipio.toUpperCase() === municipio.toUpperCase());
    const originKey = origen.toLowerCase().replace(/ /g, '') as keyof typeof newViaticosData[0];

    const rates: [number, number, number] = [
        parseInt(pernoctado, 10) || 0,
        parseInt(sinPernoctar, 10) || 0,
        parseInt(transporte, 10) || 0,
    ];

    if (existingIndex > -1) {
        // Update existing municipality
        const existingItem = { ...newViaticosData[existingIndex] };
        (existingItem as any)[originKey] = rates;
        if (section) {
          (existingItem as any).section = section;
        }
        newViaticosData[existingIndex] = existingItem;
    } else {
        // Add new municipality
        const newItem: any = {
            municipio: municipio.toUpperCase(),
            section: section || 'INDEFINIDO',
        };
        newItem[originKey] = rates;
        newViaticosData.push(newItem);
    }
    
    setViaticosData(newViaticosData);
    setIsSaving(false);
    toast({ title: "Tarifa Guardada", description: `La tarifa para ${municipio} desde ${origen} ha sido guardada.`});
    setIsManageRatesOpen(false);
    setFormData({ municipio: '', origen: '', pernoctado: '', sinPernoctar: '', transporte: '', section: '' });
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
                <Dialog open={isManageRatesOpen} onOpenChange={setIsManageRatesOpen}>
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
                        Añada o actualice las tarifas para un municipio y origen específicos.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="municipio" className="text-right">Municipio</Label>
                        <Input id="municipio" value={formData.municipio} onChange={(e) => setFormData({...formData, municipio: e.target.value})} className="col-span-3" />
                      </div>
                       <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="section" className="text-right">Regional</Label>
                        <Select onValueChange={(value) => setFormData({...formData, section: value})}>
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
                        <Select onValueChange={(value) => setFormData({...formData, origen: value})}>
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
