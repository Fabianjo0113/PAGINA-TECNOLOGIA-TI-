
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Search, Edit, Trash2, PlusCircle, Save, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getViaticosData, updateViaticoData, addViaticoMunicipio, deleteViaticoMunicipio } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger, DialogClose } from '@/components/ui/dialog';
import { useForm, Controller } from 'react-hook-form';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Skeleton } from '@/components/ui/skeleton';

const formatCurrency = (value: number | undefined | null) => {
    if (value === undefined || value === null) return 'N/A';
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(value);
};

const newMunicipioSchema = z.object({
  municipio: z.string().min(1, "El nombre es requerido."),
  section: z.string().min(1, "La sección es requerida."),
  cartagena_pernoctado: z.coerce.number().optional(),
  cartagena_sin_pernotar: z.coerce.number().optional(),
  cartagena_transporte: z.coerce.number().optional(),
  barranquilla_pernoctado: z.coerce.number().optional(),
  barranquilla_sin_pernotar: z.coerce.number().optional(),
  barranquilla_transporte: z.coerce.number().optional(),
  santamarta_pernoctado: z.coerce.number().optional(),
  santamarta_sin_pernotar: z.coerce.number().optional(),
  santamarta_transporte: z.coerce.number().optional(),
  monteria_pernoctado: z.coerce.number().optional(),
  monteria_sin_pernotar: z.coerce.number().optional(),
  monteria_transporte: z.coerce.number().optional(),
  sincelejo_pernoctado: z.coerce.number().optional(),
  sincelejo_sin_pernotar: z.coerce.number().optional(),
  sincelejo_transporte: z.coerce.number().optional(),
  elcarmen_pernoctado: z.coerce.number().optional(),
  elcarmen_sin_pernotar: z.coerce.number().optional(),
  elcarmen_transporte: z.coerce.number().optional(),
  magangue_pernoctado: z.coerce.number().optional(),
  magangue_sin_pernotar: z.coerce.number().optional(),
  magangue_transporte: z.coerce.number().optional(),
});
type NewMunicipioFormValues = z.infer<typeof newMunicipioSchema>;


export default function TablaViaticosPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingCell, setEditingCell] = useState<{ id: string; city: string; index: number } | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { toast } = useToast();

  const cities = ['cartagena', 'barranquilla', 'santamarta', 'monteria', 'sincelejo', 'elcarmen', 'magangue'];

  const form = useForm<NewMunicipioFormValues>({
    resolver: zodResolver(newMunicipioSchema),
    defaultValues: { municipio: '', section: '' },
  });

  const fetchData = async () => {
    setLoading(true);
    const result = await getViaticosData();
    setData(result);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCellUpdate = async (id: string, city: string, index: number, value: string) => {
    const numericValue = parseInt(value, 10);
    if (isNaN(numericValue)) return;

    const originalRow = data.find(item => item.id === id);
    if (!originalRow) return;

    const updatedRates = [...(originalRow[city] || [0, 0, 0])];
    updatedRates[index] = numericValue;

    const result = await updateViaticoData(id, city, updatedRates);
    if (result.success) {
      toast({ title: "Tarifa actualizada", description: `Se actualizó el valor para ${originalRow.municipio}.` });
      fetchData(); // Refresh data
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
    setEditingCell(null);
  };

  const handleAddNewMunicipio = async (formData: NewMunicipioFormValues) => {
    const payload = {
        municipio: formData.municipio,
        section: formData.section,
        cartagena: [formData.cartagena_pernoctado || 0, formData.cartagena_sin_pernotar || 0, formData.cartagena_transporte || 0],
        barranquilla: [formData.barranquilla_pernoctado || 0, formData.barranquilla_sin_pernotar || 0, formData.barranquilla_transporte || 0],
        santamarta: [formData.santamarta_pernoctado || 0, formData.santamarta_sin_pernotar || 0, formData.santamarta_transporte || 0],
        monteria: [formData.monteria_pernoctado || 0, formData.monteria_sin_pernotar || 0, formData.monteria_transporte || 0],
        sincelejo: [formData.sincelejo_pernoctado || 0, formData.sincelejo_sin_pernotar || 0, formData.sincelejo_transporte || 0],
        elcarmen: [formData.elcarmen_pernoctado || 0, formData.elcarmen_sin_pernotar || 0, formData.elcarmen_transporte || 0],
        magangue: [formData.magangue_pernoctado || 0, formData.magangue_sin_pernotar || 0, formData.magangue_transporte || 0],
    };
    const result = await addViaticoMunicipio(payload);
    if (result.success) {
        toast({ title: "Municipio Agregado", description: `${formData.municipio} ha sido añadido.` });
        fetchData();
        setIsModalOpen(false);
        form.reset();
    } else {
        toast({ title: "Error", description: result.error, variant: "destructive" });
    }
  };

  const handleDeleteMunicipio = async (id: string) => {
    if (confirm("¿Estás seguro de que quieres eliminar este municipio?")) {
        const result = await deleteViaticoMunicipio(id);
        if (result.success) {
            toast({ title: "Municipio Eliminado" });
            fetchData();
        } else {
            toast({ title: "Error", description: result.error, variant: "destructive" });
        }
    }
  }


  const filteredData = useMemo(() => {
    if (!searchTerm) return data;
    return data.filter(item => item.municipio.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [data, searchTerm]);

  const groupedData = useMemo(() => {
    return filteredData.reduce((acc, item) => {
      const section = item.section || 'INDEFINIDO';
      if (!acc[section]) acc[section] = [];
      acc[section].push(item);
      return acc;
    }, {} as Record<string, any[]>);
  }, [filteredData]);

  if (loading) {
      return <TablaViaticosLoading />;
  }

  return (
    <div className="w-full space-y-8">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Tabla de Viáticos</h1>
          <p className="text-muted-foreground">Consulta y gestiona las tarifas oficiales para transporte y viáticos.</p>
        </div>
        <div className="flex gap-2">
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogTrigger asChild><Button><PlusCircle className="mr-2 h-4 w-4"/>Nuevo Municipio</Button></DialogTrigger>
                <DialogContent className="max-w-4xl">
                    <DialogHeader><DialogTitle>Agregar Nuevo Municipio</DialogTitle><DialogDescription>Completa los detalles para el nuevo municipio.</DialogDescription></DialogHeader>
                    <Form {...form}>
                        <form id="new-municipio-form" onSubmit={form.handleSubmit(handleAddNewMunicipio)} className="space-y-4 max-h-[70vh] overflow-y-auto p-1 pr-4">
                            <div className="grid grid-cols-2 gap-4"><FormField control={form.control} name="municipio" render={({ field }) => (<FormItem><FormLabel>Municipio</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)}/><FormField control={form.control} name="section" render={({ field }) => (<FormItem><FormLabel>Sección</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)}/></div>
                            {cities.map(city => (
                                <div key={city} className="p-3 border rounded-md">
                                    <h4 className="font-semibold capitalize mb-2">{city.replace('elcarmen', 'El Carmen')}</h4>
                                    <div className="grid grid-cols-3 gap-2">
                                        <FormField control={form.control} name={`${city}_pernoctado` as any} render={({ field }) => (<FormItem><FormLabel className="text-xs">Pernoctado</FormLabel><FormControl><Input type="number" {...field} /></FormControl></FormItem>)}/>
                                        <FormField control={form.control} name={`${city}_sin_pernotar` as any} render={({ field }) => (<FormItem><FormLabel className="text-xs">Sin Pernotar</FormLabel><FormControl><Input type="number" {...field} /></FormControl></FormItem>)}/>
                                        <FormField control={form.control} name={`${city}_transporte` as any} render={({ field }) => (<FormItem><FormLabel className="text-xs">Transporte</FormLabel><FormControl><Input type="number" {...field} /></FormControl></FormItem>)}/>
                                    </div>
                                </div>
                            ))}
                        </form>
                    </Form>
                    <DialogFooter><Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancelar</Button><Button type="submit" form="new-municipio-form" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}Guardar</Button></DialogFooter>
                </DialogContent>
            </Dialog>
            <Button variant={editMode ? "destructive" : "outline"} onClick={() => setEditMode(!editMode)}>
              {editMode ? <X className="mr-2 h-4 w-4" /> : <Edit className="mr-2 h-4 w-4" />}
              {editMode ? 'Salir Edición' : 'Editar Tarifas'}
            </Button>
        </div>
      </header>
      <div>
        <Card>
            <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="space-y-1"><CardTitle>Tarifas de Transporte y Viáticos Intermunicipales</CardTitle><CardDescription>Valores de referencia para los desplazamientos entre municipios.</CardDescription></div>
                <div className="relative w-full sm:w-auto sm:min-w-64"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Buscar municipio..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-9"/></div>
            </CardHeader>
            <CardContent>
                <div className="overflow-auto relative">
                  <Table className="border border-collapse min-w-full">
                    <TableHeader><TableRow className="bg-gray-100 dark:bg-gray-800"><TableHead rowSpan={2} className="border align-middle text-center font-semibold text-black dark:text-white p-1 min-w-[200px]">MUNICIPIO</TableHead>{cities.map(city => (<TableHead key={city} colSpan={3} className="border text-center font-semibold text-black dark:text-white p-1 bg-gray-100 dark:bg-gray-800 capitalize">{city.replace('elcarmen', 'El Carmen')}</TableHead>))}</TableRow><TableRow className="bg-gray-100 dark:bg-gray-800">{cities.map(city => (<React.Fragment key={`${city}-cols`}><TableHead className="border text-center font-semibold text-black dark:text-white text-xs p-1 bg-gray-100 dark:bg-gray-800">PERNOCTADO</TableHead><TableHead className="border text-center font-semibold text-black dark:text-white text-xs p-1 bg-gray-100 dark:bg-gray-800">SIN PERNOTAR</TableHead><TableHead className="border text-center font-semibold text-black dark:text-white text-xs p-1 bg-gray-100 dark:bg-gray-800">TRANSPORTE</TableHead></React.Fragment>))}</TableRow></TableHeader>
                    <TableBody>
                        {Object.keys(groupedData).length > 0 ? (
                            Object.entries(groupedData).map(([sectionName, items]) => (
                                <React.Fragment key={sectionName}>
                                    <TableRow><TableCell colSpan={cities.length * 3 + 1} className="font-bold border p-2 bg-gray-50 dark:bg-gray-700">{sectionName}</TableCell></TableRow>
                                    {items.map(item => (
                                    <TableRow key={item.id}>
                                        <TableCell className="border p-2 font-medium relative group">
                                          {item.municipio}
                                          {editMode && <Button variant="ghost" size="icon" className="absolute right-0 top-1/2 -translate-y-1/2 h-6 w-6 opacity-0 group-hover:opacity-100" onClick={() => handleDeleteMunicipio(item.id)}><Trash2 className="h-4 w-4 text-destructive"/></Button>}
                                        </TableCell>
                                        {cities.map(city => {
                                        const rates = item[city] || [0,0,0];
                                        return (<React.Fragment key={`${item.id}-${city}`}>
                                            {[0, 1, 2].map(index => (
                                                <TableCell key={index} className="border p-0 text-right" onClick={() => editMode && setEditingCell({ id: item.id, city, index })}>
                                                    {editingCell?.id === item.id && editingCell.city === city && editingCell.index === index ? (
                                                        <Input type="text" defaultValue={rates[index]} autoFocus onBlur={(e) => handleCellUpdate(item.id, city, index, e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} className="h-full w-full border-0 text-right bg-blue-100 focus-visible:ring-1 focus-visible:ring-blue-500" />
                                                    ) : ( <div className="px-2 py-2 h-10 w-full">{formatCurrency(rates[index])}</div> )}
                                                </TableCell>
                                            ))}
                                        </React.Fragment>)
                                        })}
                                    </TableRow>
                                    ))}
                                </React.Fragment>
                            ))
                        ) : (<TableRow><TableCell colSpan={cities.length * 3 + 1} className="text-center h-24 text-muted-foreground">No se encontraron datos.</TableCell></TableRow>)}
                    </TableBody>
                  </Table>
                </div>
            </CardContent>
        </Card>
      </div>

       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card><CardHeader><CardTitle>Transporte Urbano</CardTitle></CardHeader><CardContent><Table><TableHeader><TableRow><TableHead>Ciudad</TableHead><TableHead>Valor Diario</TableHead><TableHead>Traslado Aeropuerto</TableHead></TableRow></TableHeader><TableBody>{transporteUrbanoData.map(item => (<TableRow key={item.ciudad}><TableCell>{item.ciudad}</TableCell><TableCell>{formatCurrency(item.valorDiario)}</TableCell><TableCell>{formatCurrency(item.trasladoAeropuerto)}</TableCell></TableRow>))}</TableBody></Table></CardContent></Card>
        <Card><CardHeader><CardTitle>Alimentación</CardTitle></CardHeader><CardContent><Table><TableHeader><TableRow><TableHead>Ciudad</TableHead><TableHead>Valor Diario</TableHead></TableRow></TableHeader><TableBody>{alimentacionData.map(item => (<TableRow key={item.ciudad}><TableCell>{item.ciudad}</TableCell><TableCell>{formatCurrency(item.valorDiario)}</TableCell></TableRow>))}</TableBody></Table></CardContent></Card>
      </div>
    </div>
  );
}

const TablaViaticosLoading = () => (
    <div className="w-full space-y-8">
      <div>
        <div className="flex justify-between items-center mb-8">
          <Skeleton className="h-9 w-1/3" />
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-7 w-1/2" />
          </CardHeader>
          <CardContent>
              <div className="overflow-x-auto">
                  <Table className="border-collapse min-w-full">
                      <TableHeader>
                      <TableRow>
                          {[...Array(22)].map((_, i) => (
                          <TableHead key={i} className="border p-2"><Skeleton className="h-5 w-24" /></TableHead>
                          ))}
                      </TableRow>
                      </TableHeader>
                      <TableBody>
                      {[...Array(10)].map((_, i) => (
                          <TableRow key={i}>
                          {[...Array(22)].map((_, j) => (
                              <TableCell key={j} className="border p-2"><Skeleton className="h-5 w-full" /></TableCell>
                          ))}
                          </TableRow>
                      ))}
                      </TableBody>
                  </Table>
              </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[...Array(2)].map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-6 w-2/3" />
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead><Skeleton className="h-5 w-1/3" /></TableHead>
                    <TableHead><Skeleton className="h-5 w-1/3" /></TableHead>
                    {i === 0 && <TableHead><Skeleton className="h-5 w-1/3" /></TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...Array(4)].map((_, j) => (
                    <TableRow key={j}>
                      <TableCell><Skeleton className="h-5 w-full" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-full" /></TableCell>
                       {i === 0 && <TableCell><Skeleton className="h-5 w-full" /></TableCell>}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
);

const transporteUrbanoData = [
    { ciudad: 'CARTAGENA', valorDiario: 30000, trasladoAeropuerto: 40000 },
    { ciudad: 'BARRANQUILLA', valorDiario: 30000, trasladoAeropuerto: null },
    { ciudad: 'CARMEN DE BOLIVAR', valorDiario: 15000, trasladoAeropuerto: null },
    { ciudad: 'MAGANGUE', valorDiario: 15000, trasladoAeropuerto: null },
    { ciudad: 'SINCELEJO', valorDiario: 20000, trasladoAeropuerto: null },
    { ciudad: 'SANTA MARTA', valorDiario: 20000, trasladoAeropuerto: null },
    { ciudad: 'MONTERIA', valorDiario: 20000, trasladoAeropuerto: 40000 },
    { ciudad: 'BOGOTA', valorDiario: 50000, trasladoAeropuerto: 50000 },
    { ciudad: 'MUNICIPIOS', valorDiario: 10000, trasladoAeropuerto: null },
];
  
const alimentacionData = [
    { ciudad: 'CARTAGENA', valorDiario: 20000 },
    { ciudad: 'BARRANQUILLA', valorDiario: 20000 },
    { ciudad: 'CARMEN DE BOLIVAR', valorDiario: 20000 },
    { ciudad: 'MAGANGUE', valorDiario: 20000 },
    { ciudad: 'SINCELEJO', valorDiario: 20000 },
    { ciudad: 'SANTA MARTA', valorDiario: 20000 },
    { ciudad: 'MONTERIA', valorDiario: 20000 },
    { ciudad: 'BOGOTA', valorDiario: 60000 },
    { ciudad: 'MUNICIPIOS', valorDiario: 30000 },
];

    