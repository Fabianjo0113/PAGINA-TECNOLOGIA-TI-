
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Search, Edit, Trash2, PlusCircle, Save, X, Loader2, Info, Pencil, SlidersHorizontal } from 'lucide-react';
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
import { alimentacionData as staticAlimentacion, transporteUrbanoData as staticTransporte } from '@/lib/viaticos-data';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { PageHeader } from '@/components/page-header';
import { cn } from '@/lib/utils';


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
  const [isMunicipioModalOpen, setIsMunicipioModalOpen] = useState(false);
  const [editingMunicipio, setEditingMunicipio] = useState<any | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showNewMunicipioInput, setShowNewMunicipioInput] = useState(false);

  // State for special rates modal
  const [isRatesModalOpen, setIsRatesModalOpen] = useState(false);
  const [alimentacionState, setAlimentacionState] = useState(staticAlimentacion);
  const [transporteState, setTransporteState] = useState(staticTransporte);
  const [editingRateCell, setEditingRateCell] = useState<{ type: 'alimentacion' | 'transporte'; index: number; key: 'valorDiario' | 'trasladoAeropuerto' } | null>(null);
  const [isRateEditMode, setIsRateEditMode] = useState(false);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);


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

  const allMunicipiosOptions = useMemo(() => 
      [{ label: 'Otro (Crear Nuevo)', value: 'otro' }, ...[...new Set(data.map(item => item.municipio.trim()))]
      .sort()
      .map(m => ({ label: m, value: m }))],
    [data]
  );
  
  const handleMunicipioSelection = (value: string) => {
    form.setValue('municipio', value);
    const isNew = value === 'otro';
    setShowNewMunicipioInput(isNew);
    
    if (!isNew && value) {
      const selectedData = data.find(item => item.municipio === value);
      if (selectedData) {
        setEditingMunicipio(selectedData);
        // Find a representative rate to populate the form, prefer a specific hub or the first available
        const firstCityWithRates = cities.find(city => selectedData[city] && selectedData[city].length === 3);
        const baseRates = firstCityWithRates ? selectedData[firstCityWithRates] : [0, 0, 0];
        
        form.reset({
          id: selectedData.id,
          municipio: selectedData.municipio,
          section: selectedData.section,
          pernoctado: baseRates[0] || 0,
          sinPernotar: baseRates[1] || 0,
          transporte: baseRates[2] || 0,
        });
      }
    } else if (isNew) {
      setEditingMunicipio(null);
      form.reset({ id: undefined, municipio: 'otro', nuevoMunicipio: '', section: '', transporte: 0, pernoctado: 0, sinPernotar: 0 });
    }
  };

  const fetchData = async () => {
    setLoading(true);
    const dynamicData = await getViaticosData();
    setData(dynamicData);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);
  
  const handleRateUpdate = (type: 'alimentacion' | 'transporte', index: number, key: 'valorDiario' | 'trasladoAeropuerto', value: string) => {
    const numericValue = parseInt(value, 10);
    if (isNaN(numericValue)) return;
    
    if (type === 'alimentacion') {
        const updated = [...alimentacionState];
        updated[index][key as 'valorDiario'] = numericValue;
        setAlimentacionState(updated);
    } else {
        const updated = [...transporteState];
        updated[index][key] = numericValue;
        setTransporteState(updated);
    }

    // Here you would call a server action to save the change to the database
    // For this example, it's just local state
    toast({ title: "Tarifa actualizada (simulación)", description: `Se actualizó el valor para ${type === 'alimentacion' ? alimentacionState[index].ciudad : transporteState[index].ciudad}.` });
    setEditingRateCell(null);
  };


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
    const isUpdate = !!formData.id;
    const finalMunicipioName = formData.municipio === 'otro' ? formData.nuevoMunicipio! : formData.municipio;

    const basePayload: any = {
        municipio: finalMunicipioName,
        section: formData.section,
    };

    let payload: any = {};
    
    // If updating, preserve existing city rates and only apply new base rates where missing
    if (isUpdate) {
        const existingData = data.find(item => item.id === formData.id);
        payload = { ...existingData, ...basePayload };
        cities.forEach(city => {
            // If a city's rate array doesn't exist or is incomplete, create it with base values
            if (!payload[city] || !Array.isArray(payload[city]) || payload[city].length < 3) {
                 payload[city] = [formData.pernoctado || 0, formData.sinPernotar || 0, formData.transporte || 0];
            }
        });
    } else {
        // If creating new, apply base rates to all cities
        payload = { ...basePayload };
        cities.forEach(city => {
            payload[city] = [formData.pernoctado || 0, formData.sinPernotar || 0, formData.transporte || 0];
        });
    }

    const result = isUpdate
      ? await updateViaticoData(formData.id!, payload)
      : await addViaticoMunicipio(payload);

    if (result.success) {
        toast({ title: `Municipio ${isUpdate ? 'Actualizado' : 'Agregado'}`, description: `${finalMunicipioName} ha sido ${isUpdate ? 'actualizado' : 'añadido'}.` });
        fetchData();
        setIsMunicipioModalOpen(false); // Close modal on success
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

  if (loading) {
      return <TablaViaticosLoading />;
  }
  
  return (
    <div className="w-full space-y-8">
      <PageHeader
        title="Tabla de Viáticos"
        description="Consulta y gestiona las tarifas oficiales para transporte y viáticos."
       >
        <Dialog open={isRatesModalOpen} onOpenChange={setIsRatesModalOpen}>
              <DialogTrigger asChild><Button variant="secondary">Gestionar Tarifas</Button></DialogTrigger>
              <DialogContent className="max-w-4xl">
                  <DialogHeader>
                      <DialogTitle>Gestionar Tarifas Especiales</DialogTitle>
                      <DialogDescription>Edita los valores para alimentación y transporte urbano. Los cambios se guardan automáticamente.</DialogDescription>
                  </DialogHeader>
                    <div className="flex items-center space-x-2 my-4">
                      <Switch id="edit-rate-mode" checked={isRateEditMode} onCheckedChange={setIsRateEditMode} />
                      <Label htmlFor="edit-rate-mode">Activar Modo Edición</Label>
                    </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto pr-4">
                     <Card>
                         <CardHeader><CardTitle className="text-base">ALIMENTACION POR DIA</CardTitle></CardHeader>
                         <CardContent>
                             <Table>
                                 <TableHeader><TableRow><TableHead className="w-auto">CIUDAD</TableHead><TableHead className="text-right">VALOR DIARIO</TableHead></TableRow></TableHeader>
                                 <TableBody>{alimentacionState.map((item, index) => (<TableRow key={item.ciudad}>
                                     <TableCell className="whitespace-nowrap">{item.ciudad}</TableCell>
                                     <TableCell className="text-right" onClick={() => isRateEditMode && setEditingRateCell({ type: 'alimentacion', index, key: 'valorDiario' })}>
                                         {editingRateCell?.type === 'alimentacion' && editingRateCell?.index === index ? (
                                             <Input type="text" defaultValue={item.valorDiario} autoFocus onBlur={(e) => handleRateUpdate('alimentacion', index, 'valorDiario', e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} className="h-full w-full border-0 text-right bg-input text-foreground focus-visible:ring-1 focus-visible:ring-primary dark:bg-gray-800 dark:text-white" />
                                         ) : ( <div className="px-2 py-2 h-10 w-full text-right">{formatCurrency(item.valorDiario)}</div> )}
                                     </TableCell>
                                 </TableRow>))}</TableBody>
                             </Table>
                         </CardContent>
                     </Card>
                      <Card>
                         <CardHeader>
                            <CardTitle className="text-base">TRANSPORTE URBANO-(TAXI)</CardTitle>
                            <CardDescription className="text-xs">El Transporte urbano se reconocerá por día para el traslado...</CardDescription>
                         </CardHeader>
                         <CardContent>
                           <Table>
                             <TableHeader><TableRow><TableHead className="w-auto text-xs">CIUDAD</TableHead><TableHead className="text-right text-xs">VALOR DIARIO</TableHead><TableHead className="text-right w-auto text-xs whitespace-nowrap">AEROPUERTO</TableHead></TableRow></TableHeader>
                             <TableBody>{transporteState.map((item, index) => (<TableRow key={item.ciudad}><TableCell className="whitespace-nowrap">{item.ciudad}</TableCell>
                                 <TableCell className="text-right" onClick={() => isRateEditMode && setEditingRateCell({ type: 'transporte', index, key: 'valorDiario' })}>
                                   {editingRateCell?.type === 'transporte' && editingRateCell?.index === index && editingRateCell?.key === 'valorDiario' ? (
                                       <Input type="text" defaultValue={item.valorDiario} autoFocus onBlur={(e) => handleRateUpdate('transporte', index, 'valorDiario', e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} className="h-full w-full border-0 text-right bg-input text-foreground focus-visible:ring-1 focus-visible:ring-primary dark:bg-gray-800 dark:text-white" />
                                   ) : ( <div className="px-2 py-2 h-10 w-full text-right">{formatCurrency(item.valorDiario)}</div> )}
                                 </TableCell>
                                 <TableCell className="text-right" onClick={() => isRateEditMode && setEditingRateCell({ type: 'transporte', index, key: 'trasladoAeropuerto' })}>
                                  {editingRateCell?.type === 'transporte' && editingRateCell?.index === index && editingRateCell?.key === 'trasladoAeropuerto' ? (
                                       <Input type="text" defaultValue={item.trasladoAeropuerto || 0} autoFocus onBlur={(e) => handleRateUpdate('transporte', index, 'trasladoAeropuerto', e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} className="h-full w-full border-0 text-right bg-input text-foreground focus-visible:ring-1 focus-visible:ring-primary dark:bg-gray-800 dark:text-white" />
                                   ) : ( <div className="px-2 py-2 h-10 w-full text-right">{item.trasladoAeropuerto ? formatCurrency(item.trasladoAeropuerto) : 'N/A'}</div> )}
                                 </TableCell>
                             </TableRow>))}</TableBody>
                           </Table>
                         </CardContent>
                     </Card>
                  </div>
              </DialogContent>
         </Dialog>
         <Dialog open={isMunicipioModalOpen} onOpenChange={setIsMunicipioModalOpen}>
             <DialogTrigger asChild><Button variant="secondary"><PlusCircle className="mr-2 h-4 w-4"/>Gestionar Municipios</Button></DialogTrigger>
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
                                             onChange={handleMunicipioSelection}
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
                                             <AlertDialogAction onClick={() => { if (editingMunicipio) setDeletingId(editingMunicipio.id); handleDeleteMunicipio(); }} className="bg-destructive hover:bg-destructive/90">Eliminar</AlertDialogAction>
                                         </AlertDialogFooter>
                                     </AlertDialogContent>
                                 </AlertDialog>
                                 )}
                                  {editingMunicipio && <Button type="button" variant="outline" onClick={() => {setEditingMunicipio(null); form.reset({ id: undefined, municipio: '', nuevoMunicipio: '', section: '', transporte: 0, pernoctado: 0, sinPernotar: 0 })}}>Cancelar Edición</Button>}
                                  <Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}{form.getValues('id') ? 'Actualizar' : 'Guardar'}</Button>
                              </div>
                         </form>
                     </Form>
                 </div>
                 
                 <DialogFooter><Button type="button" variant="outline" onClick={() => setIsMunicipioModalOpen(false)}>Cerrar</Button></DialogFooter>
             </DialogContent>
         </Dialog>
      </PageHeader>
      
      <div className="overflow-x-auto">
        <Card>
            <CardHeader>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="space-y-1"><CardTitle>Tarifas de Transporte y Viáticos Intermunicipales</CardTitle><CardDescription>Valores de referencia para los desplazamientos entre municipios.</CardDescription></div>
                    <div className="flex w-full sm:w-auto items-center gap-2">
                        <div className="relative flex-grow sm:flex-grow-0 sm:w-64"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Buscar municipio..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-9"/></div>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="overflow-x-auto">
                  <Table className="border-collapse min-w-full">
                    <TableHeader><TableRow><TableHead rowSpan={2} className="align-middle text-center font-semibold text-foreground p-1 min-w-[200px] border">MUNICIPIO</TableHead>{cities.map(city => (<TableHead key={city} colSpan={3} className="border text-center font-semibold text-foreground p-1 capitalize">{city.replace('elcarmen', 'El Carmen')}</TableHead>))}</TableRow><TableRow>{cities.map(city => (<React.Fragment key={`${city}-cols`}><TableHead className="border text-center font-semibold text-foreground text-xs p-1">PERNOCTADO</TableHead><TableHead className="border text-center font-semibold text-foreground text-xs p-1">SIN PERNOTAR</TableHead><TableHead className="border text-center font-semibold text-foreground text-xs p-1">TRANSPORTE</TableHead></React.Fragment>))}</TableRow></TableHeader>
                    <TableBody>
                        {Object.keys(groupedData).length > 0 ? (
                            Object.entries(groupedData).map(([sectionName, items]) => (
                                <React.Fragment key={sectionName}>
                                    <TableRow className="bg-muted/50">
                                        <TableCell colSpan={cities.length * 3 + 1} className="font-bold border p-2">
                                            {sectionName}
                                        </TableCell>
                                    </TableRow>
                                    {items.map(item => (
                                    <TableRow 
                                        key={item.id || item.municipio} 
                                        className={cn("cursor-pointer", selectedRowId === (item.id || item.municipio) && "bg-primary/10")}
                                        onClick={() => setSelectedRowId(item.id || item.municipio)}
                                    >
                                        <TableCell className="border p-2 font-medium">
                                          {item.municipio}
                                        </TableCell>
                                        {cities.map(city => {
                                        const rates = item[city] || [0,0,0];
                                        return (<React.Fragment key={`${item.id || item.municipio}-${city}`}>
                                            {[0, 1, 2].map(index => (
                                                <TableCell key={index} className="border p-0 text-right">
                                                    {editingCell?.id === item.id && editingCell?.city === city && editingCell?.index === index ? (
                                                        <Input type="text" defaultValue={rates[index]} autoFocus onBlur={(e) => handleCellUpdate(item.id, city, index, e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} className="h-full w-full border-0 text-right bg-input text-foreground focus-visible:ring-1 focus-visible:ring-primary dark:bg-gray-800 dark:text-white" />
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
      
       <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
        <h3 className="font-bold text-blue-800 dark:text-blue-300">NOTA ACLARATORIA</h3>
        <p className="text-sm text-blue-700 dark:text-blue-400">Cuando no se cuente con convenios de hoteles que incluyan alimentación, se reconocerá el valor diario por este concepto de acuerdo con lo estipulado en el presente documento.</p>
      </div>

       <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">ALIMENTACION POR DIA</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">CIUDAD</TableHead>
                    <TableHead className="text-right text-xs">VALOR DIARIO</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {staticAlimentacion.map(item => (
                    <TableRow key={item.ciudad}>
                      <TableCell className="whitespace-nowrap">{item.ciudad}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.valorDiario)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">TRANSPORTE URBANO-(TAXI)</CardTitle>
              <CardDescription className="text-xs">El Transporte urbano se reconocerá por día para el traslado...</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs whitespace-nowrap">CIUDAD</TableHead>
                    <TableHead className="text-right text-xs whitespace-nowrap">VALOR DIARIO</TableHead>
                    <TableHead className="text-right text-xs whitespace-nowrap">AEROPUERTO</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {staticTransporte.map(item => (
                    <TableRow key={item.ciudad}>
                      <TableCell className="whitespace-nowrap">{item.ciudad}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.valorDiario)}</TableCell>
                      <TableCell className="text-right">{item.trasladoAeropuerto ? formatCurrency(item.trasladoAeropuerto) : 'N/A'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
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
    
    

    

    
