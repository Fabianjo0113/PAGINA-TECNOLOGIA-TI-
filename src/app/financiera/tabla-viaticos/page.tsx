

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
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  AlertDialog,
  AlertDialogTrigger,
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
import { Combobox } from '@/components/ui/combobox';
import { alimentacionData, transporteUrbanoData } from '@/lib/viaticos-data';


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
  transporte: z.coerce.number().optional(),
  pernoctado: z.coerce.number().optional(),
  sinPernotar: z.coerce.number().optional(),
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
  const uniqueRegionalSections = [
    "BOLIVAR CENTRO", "BOLIVAR NORTE", "BOLIVAR SUR", "MAGDALENA", "ATLANTICO", "SUCRE", "CORDOBA"
  ];

  const form = useForm<NewMunicipioFormValues>({
    resolver: zodResolver(newMunicipioSchema),
    defaultValues: { municipio: '', nuevoMunicipio: '', section: '', transporte: 0, pernoctado: 0, sinPernotar: 0 },
  });
  
  const watchedMunicipio = form.watch('municipio');

  useEffect(() => {
    const isNew = watchedMunicipio === 'otro';
    setShowNewMunicipioInput(isNew);
    if (!isNew && watchedMunicipio) {
        const selectedData = data.find(item => item.municipio === watchedMunicipio);
        if (selectedData) {
            setEditingMunicipio(selectedData);
            form.reset({
                id: selectedData.id,
                municipio: selectedData.municipio,
                section: selectedData.section,
                pernoctado: selectedData.cartagena?.[0] || 0,
                sinPernotar: selectedData.cartagena?.[1] || 0,
                transporte: selectedData.cartagena?.[2] || 0,
            });
        }
    } else if (isNew) {
        setEditingMunicipio(null);
        form.reset({ id: undefined, municipio: 'otro', nuevoMunicipio: '', section: '', transporte: 0, pernoctado: 0, sinPernotar: 0 });
    }
  }, [watchedMunicipio, data, form]);

  const allMunicipiosOptions = useMemo(() => 
      [{ label: 'Otro (Crear Nuevo)', value: 'otro' }, ...[...new Set(data.map(item => item.municipio.trim()))]
      .sort()
      .map(m => ({ label: m, value: m }))],
    [data]
  );

  const fetchData = async () => {
    setLoading(true);
    const dynamicData = await getViaticosData();
    setData(dynamicData);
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

    const payload: any = {
        municipio: finalMunicipioName,
        section: formData.section,
    };
    
    cities.forEach(city => {
        payload[city] = [formData.pernoctado || 0, formData.sinPernotar || 0, formData.transporte || 0];
    });
    
    const result = formData.id
      ? await updateViaticoData(formData.id, payload)
      : await addViaticoMunicipio(payload);

    if (result.success) {
        toast({ title: `Municipio ${formData.id ? 'Actualizado' : 'Agregado'}`, description: `${finalMunicipioName} ha sido ${formData.id ? 'actualizado' : 'añadido'}.` });
        fetchData();
        setEditingMunicipio(null);
        form.reset({ id: undefined, municipio: '', nuevoMunicipio: '', section: '', transporte: 0, pernoctado: 0, sinPernotar: 0 });
    } else {
        toast({ title: "Error", description: result.error, variant: "destructive" });
    }
  };

  const handleDeleteMunicipio = async () => {
    if (!deletingId) return;
    const municipioToDelete = data.find(m => m.id === deletingId);

    const result = await deleteViaticoMunicipio(deletingId);
    if (result.success) {
        toast({ 
            title: "Municipio Eliminado",
            description: `El municipio "${municipioToDelete?.municipio || 'seleccionado'}" ha sido eliminado.`,
        });
        await fetchData();
        setEditingMunicipio(null);
        form.reset({ id: undefined, municipio: '', nuevoMunicipio: '', section: '', transporte: 0, pernoctado: 0, sinPernotar: 0 });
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
            <Dialog>
                 <DialogTrigger asChild><Button variant="outline">Gestionar Tarifas</Button></DialogTrigger>
                 <DialogContent className="max-w-3xl">
                     <DialogHeader>
                         <DialogTitle>Gestionar Tarifas Especiales</DialogTitle>
                         <DialogDescription>Edita los valores para alimentación y transporte urbano.</DialogDescription>
                     </DialogHeader>
                     {/* Content for editing special rates will go here */}
                 </DialogContent>
            </Dialog>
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
                                <h3 className="font-semibold text-lg">{editingMunicipio ? `Editando: ${editingMunicipio.municipio}` : 'Agregar o Editar Municipio'}</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                     <FormField
                                        control={form.control}
                                        name="municipio"
                                        render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Municipio</FormLabel>
                                            <Combobox
                                                options={allMunicipiosOptions}
                                                value={field.value}
                                                onChange={(value) => {
                                                    field.onChange(value);
                                                    if(value !== 'otro') {
                                                        const selected = data.find(d => d.municipio === value);
                                                        setEditingMunicipio(selected || null);
                                                    } else {
                                                        setEditingMunicipio(null);
                                                    }
                                                }}
                                                placeholder="Seleccionar o crear..."
                                            />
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
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <FormField control={form.control} name="transporte" render={({ field }) => (<FormItem><FormLabel className="text-xs">Transporte Base</FormLabel><FormControl><Input type="number" {...field} /></FormControl></FormItem>)}/>
                                    <FormField control={form.control} name="pernoctado" render={({ field }) => (<FormItem><FormLabel className="text-xs">Viático Pernoctado Base</FormLabel><FormControl><Input type="number" {...field} /></FormControl></FormItem>)}/>
                                    <FormField control={form.control} name="sinPernotar" render={({ field }) => (<FormItem><FormLabel className="text-xs">Viático Sin Pernotar Base</FormLabel><FormControl><Input type="number" {...field} /></FormControl></FormItem>)}/>
                                </div>
                                 <div className="flex justify-end gap-2">
                                    {editingMunicipio?.id && (
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button type="button" variant="destructive">Eliminar</Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>¿Confirmar Eliminación?</AlertDialogTitle>
                                                    <AlertDialogDescription>Esta acción no se puede deshacer. ¿Estás seguro de que quieres eliminar este municipio de la base de datos?</AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => setDeletingId(editingMunicipio.id)} className="bg-destructive hover:bg-destructive/90">Eliminar</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                     )}
                                     {editingMunicipio && <Button type="button" variant="outline" onClick={() => {setEditingMunicipio(null); form.reset({ id: undefined, municipio: '', nuevoMunicipio: '', section: '', transporte: 0, pernoctado: 0, sinPernotar: 0 })}}>Cancelar Edición</Button>}
                                     <Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}{form.getValues('id') ? 'Actualizar' : 'Guardar'}</Button>
                                 </div>
                            </form>
                        </Form>
                         <div className="flex items-center justify-end">
                            <Button variant="outline" size="sm" onClick={() => setEditMode(!editMode)}>
                                {editMode ? <X className="mr-2 h-4 w-4" /> : <Edit className="mr-2 h-4 w-4" />}
                                {editMode ? 'Salir Edición' : 'Editar Tarifas de Tabla Principal'}
                            </Button>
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
                <div className="overflow-auto relative h-[60vh]">
                  <Table className="border-collapse min-w-full">
                    <TableHeader className="sticky top-0 z-20 bg-gray-100 dark:bg-gray-800"><TableRow><TableHead rowSpan={2} className="sticky left-0 z-10 bg-inherit border align-middle text-center font-semibold text-black dark:text-white p-1 min-w-[200px]">MUNICIPIO</TableHead>{cities.map(city => (<TableHead key={city} colSpan={3} className="border text-center font-semibold text-black dark:text-white p-1 capitalize">{city.replace('elcarmen', 'El Carmen')}</TableHead>))}</TableRow><TableRow>{cities.map(city => (<React.Fragment key={`${city}-cols`}><TableHead className="border text-center font-semibold text-black dark:text-white text-xs p-1">PERNOCTADO</TableHead><TableHead className="border text-center font-semibold text-black dark:text-white text-xs p-1">SIN PERNOTAR</TableHead><TableHead className="border text-center font-semibold text-black dark:text-white text-xs p-1">TRANSPORTE</TableHead></React.Fragment>))}</TableRow></TableHeader>
                    <TableBody>
                        {Object.keys(groupedData).length > 0 ? (
                            Object.entries(groupedData).map(([sectionName, items]) => (
                                <React.Fragment key={sectionName}>
                                    <TableRow><TableCell colSpan={cities.length * 3 + 1} className="sticky left-0 bg-gray-50 dark:bg-gray-700 font-bold border p-2">{sectionName}</TableCell></TableRow>
                                    {items.map(item => (
                                    <TableRow key={item.id || item.municipio}>
                                        <TableCell className="sticky left-0 bg-white dark:bg-card border p-2 font-medium relative group">
                                          {item.municipio}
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
      
       <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <h3 className="font-bold text-blue-800">NOTA ACLARATORIA</h3>
        <p className="text-sm text-blue-700">Cuando no se cuente con convenios de hoteles que incluyan alimentación, se reconocerá el valor diario por este concepto de acuerdo con lo estipulado en el presente documento.</p>
      </div>

       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
            <CardHeader>
                <CardTitle className="text-base">ALIMENTACION POR DIA</CardTitle>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader><TableRow><TableHead>CIUDAD</TableHead><TableHead className="text-right">VALOR DIARIO</TableHead></TableRow></TableHeader>
                    <TableBody>{alimentacionData.map(item => (<TableRow key={item.ciudad}><TableCell>{item.ciudad}</TableCell><TableCell className="text-right">{formatCurrency(item.valorDiario)}</TableCell></TableRow>))}</TableBody>
                </Table>
            </CardContent>
        </Card>
        <Card>
            <CardHeader>
                <CardTitle className="text-base">TRANSPORTE URBANO-(TAXI)</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>CIUDAD</TableHead><TableHead className="text-right">VALOR DIARIO</TableHead><TableHead className="text-right">TRASLADO AEROPUERTO</TableHead></TableRow></TableHeader>
                <TableBody>{transporteUrbanoData.map(item => (<TableRow key={item.ciudad}><TableCell>{item.ciudad}</TableCell><TableCell className="text-right">{formatCurrency(item.valorDiario)}</TableCell><TableCell className="text-right">{item.trasladoAeropuerto ? formatCurrency(item.trasladoAeropuerto) : 'N/A'}</TableCell></TableRow>))}</TableBody>
              </Table>
            </CardContent>
        </Card>
      </div>

       <AlertDialog open={deletingId !== null} onOpenChange={(open) => !open && setDeletingId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Confirmar Eliminación?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. ¿Estás seguro de que quieres eliminar este municipio de la base de datos?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteMunicipio} className="bg-destructive hover:bg-destructive/90">Eliminar</AlertDialogAction>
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
    

    

    

    

    

    

    

    











