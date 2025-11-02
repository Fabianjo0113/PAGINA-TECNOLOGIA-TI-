
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Edit, Trash2, PlusCircle, Check, X, Loader2 } from 'lucide-react';
import { getViaticosData, updateViaticoData, addViaticoMunicipio, deleteViaticoMunicipio } from '@/lib/actions';
import { viaticosData as staticViaticosData } from '@/lib/viaticos-data';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Search } from 'lucide-react';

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
  const [viaticosData, setViaticosData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editingCell, setEditingCell] = useState<{ id: string, city: string, index: number } | null>(null);
  const [editingValue, setEditingValue] = useState<string>("");
  const [newMunicipio, setNewMunicipio] = useState({ section: 'BOLIVAR NORTE', municipio: '' });

  const { toast } = useToast();

  const fetchData = async () => {
      setLoading(true);
      const dynamicData = await getViaticosData();
      
      // Combine static and dynamic data, giving precedence to dynamic data
      const combinedData = [...staticViaticosData];
      const dynamicMunicipios = new Set(dynamicData.map(d => d.municipio.toUpperCase()));

      dynamicData.forEach(dynamicItem => {
          const staticIndex = combinedData.findIndex(staticItem => staticItem.municipio.toUpperCase() === dynamicItem.municipio.toUpperCase());
          if (staticIndex > -1) {
              // If municipio exists in static data, replace it with dynamic data
              combinedData[staticIndex] = { ...combinedData[staticIndex], ...dynamicItem };
          } else {
              // If it's a new municipio from the DB, add it
              combinedData.push(dynamicItem);
          }
      });
      
      setViaticosData(combinedData);
      setLoading(false);
  }

  useEffect(() => {
      fetchData();
  }, []);

  const handleUpdateCell = async () => {
    if (!editingCell) return;
    const { id, city, index } = editingCell;
    
    // ID might not exist for static data, so we can't rely on it.
    // Let's find the item by municipio name if ID is missing.
    const itemToUpdate = viaticosData.find(item => item.id === id || item.municipio.toUpperCase() === editingCell.city.toUpperCase());
    
    if (!itemToUpdate?.id) {
         toast({ title: "Error", description: "No se puede editar un registro estático que aún no ha sido guardado en la base de datos.", variant: "destructive" });
         setEditingCell(null);
         return;
    }

    const numericValue = parseFloat(editingValue);

    if (isNaN(numericValue)) {
        toast({ title: "Valor inválido", description: "Por favor, ingrese un número.", variant: "destructive" });
        return;
    }

    const currentRates = itemToUpdate[city.toLowerCase()] || [0, 0, 0];
    const newRates = [...currentRates];
    newRates[index] = numericValue;

    const result = await updateViaticoData(itemToUpdate.id, city.toLowerCase(), newRates);
    if (result.success) {
        toast({ title: "Tarifa actualizada", description: "El valor ha sido guardado." });
        await fetchData();
    } else {
        toast({ title: "Error", description: result.error, variant: "destructive" });
    }
    setEditingCell(null);
};

  const handleAddMunicipio = async () => {
      if (!newMunicipio.municipio.trim()) {
          toast({ title: "Falta el nombre", description: "Por favor, ingrese el nombre del municipio.", variant: "destructive" });
          return;
      }
      const result = await addViaticoMunicipio(newMunicipio);
      if (result.success) {
          toast({ title: "Municipio Agregado", description: `Se ha añadido ${newMunicipio.municipio}.` });
          setNewMunicipio({ section: 'BOLIVAR NORTE', municipio: '' });
          await fetchData();
      } else {
          toast({ title: "Error", description: result.error, variant: "destructive" });
      }
  };

  const handleDeleteMunicipio = async (id: string, name: string) => {
    if (!id) {
         toast({ title: "Acción no permitida", description: "No se puede eliminar un municipio que solo existe localmente.", variant: "destructive" });
         return;
    }
    if (confirm(`¿Estás seguro de que quieres eliminar el municipio "${name}"?`)) {
        const result = await deleteViaticoMunicipio(id);
        if (result.success) {
            toast({ title: "Municipio Eliminado", description: `Se ha eliminado ${name}.` });
            await fetchData();
        } else {
            toast({ title: "Error", description: result.error, variant: "destructive" });
        }
    }
  };
  
  const groupedData = useMemo(() => {
    return viaticosData.reduce((acc, item) => {
      const section = item.section || 'INDEFINIDO';
      if (!acc[section]) {
        acc[section] = [];
      }
      acc[section].push(item);
      return acc;
    }, {} as Record<string, any[]>);
  }, [viaticosData]);

  const filteredGroupedData = useMemo(() => {
    if (!searchTerm) {
      return groupedData;
    }

    const lowercasedFilter = searchTerm.toLowerCase();
    const filtered: Record<string, any[]> = {};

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

  if (loading) {
      return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin"/></div>
  }

  return (
    <div className="w-full space-y-8">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">Tabla de Viáticos</h1>
            <p className="text-muted-foreground">Consulta y gestiona las tarifas oficiales para transporte y viáticos.</p>
        </div>
        <Button onClick={() => setIsEditing(!isEditing)}>
            <Edit className="mr-2 h-4 w-4" />
            {isEditing ? 'Salir del Modo Edición' : 'Editar Tarifas'}
        </Button>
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
                    <TableRow className="bg-gray-100 dark:bg-gray-800">
                    <TableHead rowSpan={2} className="border align-middle text-center font-semibold text-black dark:text-white p-1 min-w-[200px]">MUNICIPIO</TableHead>
                    {cities.map(city => (
                        <TableHead key={city} colSpan={3} className="border text-center font-semibold text-black dark:text-white p-1 bg-gray-100 dark:bg-gray-800">{city}</TableHead>
                    ))}
                    </TableRow>
                    <TableRow className="bg-gray-100 dark:bg-gray-800">
                    {cities.map(city => (
                        <React.Fragment key={`${city}-cols`}>
                        <TableHead className="border text-center font-semibold text-black dark:text-white text-xs p-1 bg-gray-100 dark:bg-gray-800">VIATICOS PERNOCTADOS</TableHead>
                        <TableHead className="border text-center font-semibold text-black dark:text-white text-xs p-1 bg-gray-100 dark:bg-gray-800">VIATICO SIN PERNOCTAR</TableHead>
                        <TableHead className="border text-center font-semibold text-black dark:text-white text-xs p-1 bg-gray-100 dark:bg-gray-800">TRANSPORTE</TableHead>
                        </React.Fragment>
                    ))}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {Object.keys(filteredGroupedData).length > 0 ? (
                        Object.entries(filteredGroupedData).map(([sectionName, items]) => (
                            <React.Fragment key={sectionName}>
                                <TableRow>
                                    <TableCell className="font-bold border p-2 bg-gray-50 dark:bg-gray-700 flex items-center justify-between">
                                      {sectionName}
                                       {isEditing && (
                                            <Button size="sm" variant="ghost" onClick={() => setNewMunicipio({ section: sectionName, municipio: '' })}>
                                                <PlusCircle className="h-4 w-4"/>
                                            </Button>
                                       )}
                                    </TableCell>
                                    <TableCell colSpan={cities.length * 3} className="border p-2 bg-gray-50 dark:bg-gray-700"></TableCell>
                                </TableRow>
                                {items.map((item) => (
                                <TableRow key={item.id || item.municipio}>
                                    <TableCell className="border p-2 font-medium flex items-center justify-between">
                                        {item.municipio}
                                        {isEditing && <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDeleteMunicipio(item.id, item.municipio)}><Trash2 className="h-4 w-4 text-destructive"/></Button>}
                                    </TableCell>
                                    {cities.map(city => {
                                        const cityKey = city.toLowerCase().replace(/ /g, '');
                                        const rates = item[cityKey] || [0, 0, 0];
                                        return (
                                          <React.Fragment key={`${item.id || item.municipio}-${city}`}>
                                            {rates.map((rate: number, index: number) => (
                                                <TableCell 
                                                  key={index}
                                                  className="border p-2 text-right" 
                                                  onClick={() => {
                                                      if(isEditing) {
                                                          setEditingCell({ id: item.id, city: cityKey, index: index });
                                                          setEditingValue(String(rate || ''));
                                                      }
                                                  }}
                                                >
                                                  {editingCell?.id === item.id && editingCell?.city === cityKey && editingCell?.index === index ? (
                                                      <div className="flex items-center gap-1">
                                                        <Input type="number" value={editingValue} onChange={e => setEditingValue(e.target.value)} className="h-8 text-right"/>
                                                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={handleUpdateCell}><Check className="h-4 w-4 text-green-600"/></Button>
                                                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEditingCell(null)}><X className="h-4 w-4 text-red-600"/></Button>
                                                      </div>
                                                  ) : formatCurrency(rate)}
                                                </TableCell>
                                            ))}
                                          </React.Fragment>
                                        )
                                    })}
                                </TableRow>
                                ))}
                            </React.Fragment>
                        ))
                    ) : (
                        <TableRow>
                            <TableCell colSpan={cities.length * 3 + 1} className="text-center h-24 text-muted-foreground">
                                {searchTerm ? `No se encontraron municipios que coincidan con "${searchTerm}".` : "No hay datos para mostrar."}
                            </TableCell>
                        </TableRow>
                    )}
                     {isEditing && (
                        <TableRow>
                            <TableCell className="border p-2">
                                <div className="flex items-center gap-2">
                                    <Input value={newMunicipio.municipio} onChange={e => setNewMunicipio({...newMunicipio, municipio: e.target.value})} placeholder="Nombre del nuevo municipio"/>
                                    <Button onClick={handleAddMunicipio}>Añadir</Button>
                                </div>
                            </TableCell>
                            <TableCell colSpan={cities.length * 3} className="border p-2"></TableCell>
                        </TableRow>
                     )}
                </TableBody>
                </Table>
            </div>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
