
"use client";

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plane, Bus, Utensils, Search } from 'lucide-react';
import { viaticosData, transporteUrbanoData, alimentacionData, getViaticoRates } from '@/lib/viaticos-data';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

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

  const groupedData = useMemo(() => {
    const grouped = viaticosData.reduce((acc, item) => {
      const section = item.section || 'INDEFINIDO';
      if (!acc[section]) {
        acc[section] = [];
      }
      acc[section].push(item);
      return acc;
    }, {} as Record<string, typeof viaticosData>);
    return grouped;
  }, []);

  const filteredGroupedData = useMemo(() => {
    if (!searchTerm) {
      return groupedData;
    }

    const lowercasedFilter = searchTerm.toLowerCase();
    const filtered: Record<string, typeof viaticosData> = {};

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

  return (
    <div className="w-full space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Tabla de Viáticos</h1>
        <p className="text-muted-foreground">Consulta las tarifas oficiales para transporte y viáticos.</p>
      </header>
      <div>
        <Card>
            <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="space-y-1">
                    <CardTitle>Tarifas de Transporte y Viáticos Intermunicipales</CardTitle>
                    <CardDescription>Valores de referencia para los desplazamientos entre municipios.</CardDescription>
                </div>
                <div className="relative w-full sm:w-auto sm:min-w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Buscar municipio..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-9"
                    />
                </div>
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
                                  className={cn(
                                    "cursor-pointer transition-colors duration-200 hover:bg-blue-50",
                                    selectedRow === item.municipio && 'bg-blue-100 hover:bg-blue-100/80'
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
