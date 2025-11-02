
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
import { viaticosData as staticViaticosData } from '@/lib/viaticos-data';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { regionalData } from '@/lib/nomenclatura-data';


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
  id: z.string().optional(),
  municipio: z.string().min(1, "El nombre es requerido."),
  nuevoMunicipio: z.string().optional(),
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
}).refine(data => data.municipio !== 'otro' || (data.municipio === 'otro' && data.nuevoMunicipio && data.nuevoMunicipio.length > 0), {
    message: "Debe especificar el nombre del nuevo municipio.",
    path: ["nuevoMunicipio"],
});
type NewMunicipioFormValues = z.infer<typeof newMunicipioSchema>;


export default function TablaViaticosPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingCell, setEditingCell] = useState<{ id: string; city: string; index: number } | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [municipioSearch, setMunicipioSearch] = useState('');
  const [editingMunicipio, setEditingMunicipio] = useState<any | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showNewMunicipioInput, setShowNewMunicipioInput] = useState(false);


  const { toast } = useToast();

  const cities = ['cartagena', 'barranquilla', 'santamarta', 'monteria', 'sincelejo', 'elcarmen', 'magangue'];
  const uniqueRegionalSections = [...new Set(regionalData.map(item => item.departamento))].sort();

  const form = useForm<NewMunicipioFormValues>({
    resolver: zodResolver(newMunicipioSchema),
    defaultValues: { municipio: '', section: '' },
  });
  
  const watchedMunicipio = form.watch('municipio');
  useEffect(() => {
    setShowNewMunicipioInput(watchedMunicipio === 'otro');
  }, [watchedMunicipio]);

  const allMunicipiosOptions = useMemo(() => 
      [...new Set(data.map(item => item.municipio.trim()))]
      .sort()
      .map(m => ({ label: m, value: m })),
    [data]
  );

  const fetchData = async () => {
    setLoading(true);
    const dynamicData = await getViaticosData();
    
    // Combine static and dynamic data, giving precedence to dynamic data
    const combinedDataMap = new Map();
    [...staticViaticosData, ...dynamicData].forEach(item => {
        // Normalize the key to handle potential inconsistencies
        const key = item.municipio.trim().toUpperCase();
        combinedDataMap.set(key, { ...combinedDataMap.get(key), ...item });
    });
    
    const combinedData = Array.from(combinedDataMap.values());
    setData(combinedData);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);
  
  useEffect(() => {
      if (editingMunicipio) {
          form.reset({
              id: editingMunicipio.id,
              municipio: editingMunicipio.municipio,
              section: editingMunicipio.section,
              cartagena_pernoctado: editingMunicipio.cartagena?.[0],
              cartagena_sin_pernotar: editingMunicipio.cartagena?.[1],
              cartagena_transporte: editingMunicipio.cartagena?.[2],
              barranquilla_pernoctado: editingMunicipio.barranquilla?.[0],
              barranquilla_sin_pernotar: editingMunicipio.barranquilla?.[1],
              barranquilla_transporte: editingMunicipio.barranquilla?.[2],
              santamarta_pernoctado: editingMunicipio.santamarta?.[0],
              santamarta_sin_pernotar: editingMunicipio.santamarta?.[1],
              santamarta_transporte: editingMunicipio.santamarta?.[2],
              monteria_pernoctado: editingMunicipio.monteria?.[0],
              monteria_sin_pernotar: editingMunicipio.monteria?.[1],
              monteria_transporte: editingMunicipio.monteria?.[2],
              sincelejo_pernoctado: editingMunicipio.sincelejo?.[0],
              sincelejo_sin_pernotar: editingMunicipio.sincelejo?.[1],
              sincelejo_transporte: editingMunicipio.sincelejo?.[2],
              elcarmen_pernoctado: editingMunicipio.elcarmen?.[0],
              elcarmen_sin_pernotar: editingMunicipio.elcarmen?.[1],
              elcarmen_transporte: editingMunicipio.elcarmen?.[2],
              magangue_pernoctado: editingMunicipio.magangue?.[0],
              magangue_sin_pernotar: editingMunicipio.magangue?.[1],
              magangue_transporte: editingMunicipio.magangue?.[2],
          });
      } else {
          form.reset({ municipio: '', nuevoMunicipio: '', section: '' });
      }
  }, [editingMunicipio, form]);

  const handleCellUpdate = async (id: string, city: string, index: number, value: string) => {
    const numericValue = parseInt(value, 10);
    if (isNaN(numericValue)) return;

    const originalRow = data.find(item => item.id === id);
    if (!originalRow) return;

    const updatedRates = [...(originalRow[city] || [0, 0, 0])];
    updatedRates[index] = numericValue;
    
    const payload = { [city]: updatedRates };

    const result = await updateViaticoData(id, payload);
    if (result.success) {
      toast({ title: "Tarifa actualizada", description: `Se actualizó el valor para ${originalRow.municipio}.` });
      fetchData(); // Refresh data
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
    setEditingCell(null);
  };

  const handleSaveMunicipio = async (formData: NewMunicipioFormValues) => {
    const finalMunicipioName = formData.municipio === 'otro' ? formData.nuevoMunicipio! : formData.municipio;

    const payload = {
        municipio: finalMunicipioName,
        section: formData.section,
        cartagena: [formData.cartagena_pernoctado || 0, formData.cartagena_sin_pernotar || 0, formData.cartagena_transporte || 0],
        barranquilla: [formData.barranquilla_pernoctado || 0, formData.barranquilla_sin_pernotar || 0, formData.barranquilla_transporte || 0],
        santamarta: [formData.santamarta_pernoctado || 0, formData.santamarta_sin_pernotar || 0, formData.santamarta_transporte || 0],
        monteria: [formData.monteria_pernoctado || 0, formData.monteria_sin_pernotar || 0, formData.monteria_transporte || 0],
        sincelejo: [formData.sincelejo_pernoctado || 0, formData.sincelejo_sin_pernotar || 0, formData.sincelejo_transporte || 0],
        elcarmen: [formData.elcarmen_pernoctado || 0, formData.elcarmen_sin_pernotar || 0, formData.elcarmen_transporte || 0],
        magangue: [formData.magangue_pernoctado || 0, formData.magangue_sin_pernotar || 0, formData.magangue_transporte || 0],
    };
    
    const result = editingMunicipio 
      ? await updateViaticoData(editingMunicipio.id, payload)
      : await addViaticoMunicipio(payload);

    if (result.success) {
        toast({ title: `Municipio ${editingMunicipio ? 'Actualizado' : 'Agregado'}`, description: `${finalMunicipioName} ha sido ${editingMunicipio ? 'actualizado' : 'añadido'}.` });
        fetchData();
        setEditingMunicipio(null);
        form.reset();
    } else {
        toast({ title: "Error", description: result.error, variant: "destructive" });
    }
  };

  const handleDeleteMunicipio = async () => {
    if (!deletingId) return;

    const result = await deleteViaticoMunicipio(deletingId);
    if (result.success) {
        toast({ title: "Municipio Eliminado" });
        fetchData();
    } else {
        toast({ title: "Error", description: result.error, variant: "destructive" });
    }
    setDeletingId(null);
  };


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
  
  const filteredModalMunicipios = useMemo(() => {
      if (!municipioSearch) return data.filter(item => item.id); // Only show DB items
      return data.filter(item => item.id && item.municipio.toLowerCase().includes(municipioSearch.toLowerCase()));
  }, [data, municipioSearch]);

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
                <DialogTrigger asChild><Button><PlusCircle className="mr-2 h-4 w-4"/>Gestionar Municipios</Button></DialogTrigger>
                <DialogContent className="max-w-4xl">
                    <DialogHeader>
                      <DialogTitle>Gestionar Municipios</DialogTitle>
                      <DialogDescription>Añade, busca, edita o elimina municipios y sus tarifas.</DialogDescription>
                    </DialogHeader>
                    
                    <div className="max-h-[70vh] overflow-y-auto p-1 pr-4 space-y-6">
                        <Form {...form}>
                            <form id="new-municipio-form" onSubmit={form.handleSubmit(handleSaveMunicipio)} className="space-y-4 p-4 border rounded-lg bg-muted/50">
                                <h3 className="font-semibold text-lg">{editingMunicipio ? `Editando: ${editingMunicipio.municipio}` : 'Agregar Nuevo Municipio'}</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <FormField control={form.control} name="municipio" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Municipio</FormLabel>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Seleccionar municipio..." />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    <SelectItem value="otro">Otro (Crear Nuevo)</SelectItem>
                                                    {allMunicipiosOptions.map(option => (
                                                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}/>
                                    {showNewMunicipioInput && (
                                        <FormField control={form.control} name="nuevoMunicipio" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Nombre del Nuevo Municipio</FormLabel>
                                                <FormControl><Input {...field} placeholder="Ej: Plato" /></FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )} />
                                    )}
                                    <FormField control={form.control} name="section" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Regional / Sección</FormLabel>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl>
                                                <SelectContent>
                                                    {uniqueRegionalSections.map(section => (
                                                        <SelectItem key={section} value={section}>{section}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}/>
                                </div>
                                {cities.map(city => (
                                    <div key={city} className="p-3 border rounded-md bg-background">
                                        <h4 className="font-semibold capitalize mb-2">{city.replace('elcarmen', 'El Carmen')}</h4>
                                        <div className="grid grid-cols-3 gap-2">
                                            <FormField control={form.control} name={`${city}_pernoctado` as any} render={({ field }) => (<FormItem><FormLabel className="text-xs">Pernoctado</FormLabel><FormControl><Input type="number" {...field} /></FormControl></FormItem>)}/>
                                            <FormField control={form.control} name={`${city}_sin_pernotar` as any} render={({ field }) => (<FormItem><FormLabel className="text-xs">Sin Pernotar</FormLabel><FormControl><Input type="number" {...field} /></FormControl></FormItem>)}/>
                                            <FormField control={form.control} name={`${city}_transporte` as any} render={({ field }) => (<FormItem><FormLabel className="text-xs">Transporte</FormLabel><FormControl><Input type="number" {...field} /></FormControl></FormItem>)}/>
                                        </div>
                                    </div>
                                ))}
                                 <div className="flex justify-end gap-2">
                                     {editingMunicipio && <Button type="button" variant="outline" onClick={() => {setEditingMunicipio(null); form.reset()}}>Cancelar Edición</Button>}
                                     <Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}{editingMunicipio ? 'Actualizar' : 'Guardar'}</Button>
                                 </div>
                            </form>
                        </Form>

                        <div className="space-y-4">
                             <div className="flex items-center justify-between">
                                <h3 className="font-semibold text-lg">Municipios Existentes (Solo editables)</h3>
                                <Button variant={editMode ? "destructive" : "outline"} size="sm" onClick={() => setEditMode(!editMode)}>
                                    {editMode ? <X className="mr-2 h-4 w-4" /> : <Edit className="mr-2 h-4 w-4" />}
                                    {editMode ? 'Salir Edición' : 'Editar Tabla Principal'}
                                </Button>
                            </div>
                            <div className="relative">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input placeholder="Buscar municipio para editar/eliminar..." value={municipioSearch} onChange={(e) => setMunicipioSearch(e.target.value)} className="pl-8"/>
                            </div>
                            <ScrollArea className="h-64 border rounded-md">
                                <div className="p-2 space-y-1">
                                    {filteredModalMunicipios.length > 0 ? filteredModalMunicipios.map(m => (
                                        <div key={m.id} className="flex justify-between items-center p-2 rounded hover:bg-muted">
                                            <span>{m.municipio}</span>
                                            <div className="flex gap-2">
                                                <Button size="sm" variant="outline" onClick={() => setEditingMunicipio(m)}><Edit className="h-4 w-4"/></Button>
                                                <Button size="sm" variant="destructive" onClick={() => setDeletingId(m.id)}><Trash2 className="h-4 w-4"/></Button>
                                            </div>
                                        </div>
                                    )) : <p className="text-center text-sm text-muted-foreground p-4">No se encontraron municipios.</p>}
                                </div>
                            </ScrollArea>
                        </div>
                    </div>
                    
                    <DialogFooter><Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cerrar</Button></DialogFooter>
                </DialogContent>
            </Dialog>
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
                                    <TableRow key={item.id || item.municipio}>
                                        <TableCell className="border p-2 font-medium relative group">
                                          {item.municipio}
                                          {editMode && item.id && <Button variant="ghost" size="icon" className="absolute right-0 top-1/2 -translate-y-1/2 h-6 w-6 opacity-0 group-hover:opacity-100" onClick={() => setDeletingId(item.id)}><Trash2 className="h-4 w-4 text-destructive"/></Button>}
                                        </TableCell>
                                        {cities.map(city => {
                                        const rates = item[city] || [0,0,0];
                                        return (<React.Fragment key={`${item.id || item.municipio}-${city}`}>
                                            {[0, 1, 2].map(index => (
                                                <TableCell key={index} className="border p-0 text-right" onClick={() => editMode && item.id && setEditingCell({ id: item.id, city, index })}>
                                                    {editingCell?.id === item.id && editingCell?.city === city && editingCell?.index === index ? (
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
       <AlertDialog open={!!deletingId} onOpenChange={() => setDeletingId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Confirmar Eliminación?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. ¿Estás seguro de que quieres eliminar este municipio de la base de datos?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteMunicipio}>Eliminar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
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
    

    

    

    

    