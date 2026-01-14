

"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Search, Edit, Trash2, PlusCircle, Save, X, Loader2, Info, Pencil, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getViaticosData, updateViaticoData, addViaticoMunicipio, deleteViaticoMunicipio } from '@/lib/actions/viaticos';
import { viaticosData as staticViaticosData, viaticoDescriptionOptions } from '@/lib/viaticos-data';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger, DialogClose } from '@/components/ui/dialog';
import { useForm, Controller } from 'react-hook-form';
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
import { Switch } from '@/components/ui/switch';
import { PageHeader } from '@/components/page-header';
import { cn } from '@/lib/utils';
import { AppShell } from '@/components/app-shell';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from '@/components/ui/textarea';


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

const ActivityFormSchema = z.object({
  label: z.string().min(1, "El título es requerido."),
  value: z.string().min(1, "La descripción es requerida."),
  icon: z.string().min(1, "El ícono es requerido."),
  type: z.enum(['intermunicipal', 'interregional']),
});
type ActivityFormValues = z.infer<typeof ActivityFormSchema>;

const ActivityManager = ({ activities, onSave }: { activities: { label: string, value: string, icon: string, type: 'intermunicipal' | 'interregional' }[], onSave: (activities: { label: string, value: string, icon: string, type: 'intermunicipal' | 'interregional' }[]) => void }) => {
    const [localActivities, setLocalActivities] = useState(activities);
    const [editingIndex, setEditingIndex] = useState<number | null>(null);
    const [filterType, setFilterType] = useState<'intermunicipal' | 'interregional'>('intermunicipal');

    const form = useForm<ActivityFormValues>({
        resolver: zodResolver(ActivityFormSchema),
        defaultValues: { label: '', value: '', icon: '', type: 'intermunicipal' },
    });

    const handleEditClick = (index: number) => {
        setEditingIndex(index);
        form.reset(localActivities[index]);
    };

    const handleAddNewClick = () => {
        setEditingIndex(null); 
        form.reset({ label: '', value: '', icon: '', type: filterType }); 
    };

    const handleSave = (data: ActivityFormValues) => {
        let updatedActivities;
        if (editingIndex !== null) {
            updatedActivities = localActivities.map((act, i) => i === editingIndex ? data : act);
        } else {
            updatedActivities = [...localActivities, data];
        }
        setLocalActivities(updatedActivities);
        onSave(updatedActivities);
        form.reset({ label: '', value: '', icon: '', type: filterType });
        setEditingIndex(null); 
    };

    const handleRemove = (index: number) => {
        const updatedActivities = localActivities.filter((_, i) => i !== index);
        setLocalActivities(updatedActivities);
        onSave(updatedActivities);
    };
    
    const filteredAndSortedActivities = useMemo(() => {
        return localActivities
            .filter(act => act.type === filterType)
            .sort((a, b) => a.label.localeCompare(b.label));
    }, [localActivities, filterType]);


    return (
        <DialogContent className="max-w-4xl">
            <DialogHeader>
                <DialogTitle>Administrar Actividades de Viáticos</DialogTitle>
                <DialogDescription>Añade, edita o elimina las plantillas de actividades a realizar.</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col h-[70vh]">
                 <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleSave)} className="p-4 border rounded-lg space-y-3 bg-muted/50 mb-4">
                        <h4 className="font-semibold text-base">{editingIndex !== null ? `Editando: "${localActivities[editingIndex]?.label}"` : 'Añadir Nueva Actividad'}</h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                             <FormField control={form.control} name="label" render={({ field }) => (<FormItem><FormLabel className="text-xs">Título</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage/></FormItem>)} />
                             <FormField control={form.control} name="icon" render={({ field }) => (<FormItem><FormLabel className="text-xs">Ícono (Emoji)</FormLabel><FormControl><Input {...field} className="w-20"/></FormControl><FormMessage/></FormItem>)} />
                             <FormField control={form.control} name="type" render={({ field }) => (<FormItem><FormLabel className="text-xs">Tipo de Actividad</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent><SelectItem value="intermunicipal">Intermunicipal</SelectItem><SelectItem value="interregional">Interregional</SelectItem></SelectContent></Select><FormMessage/></FormItem>)} />
                        </div>
                        <FormField control={form.control} name="value" render={({ field }) => (<FormItem><FormLabel className="text-xs">Descripción Completa</FormLabel><FormControl><Textarea {...field} rows={2}/></FormControl><FormMessage/></FormItem>)} />
                        <div className="flex justify-end gap-2">
                           {(editingIndex !== null) && <Button type="button" size="sm" variant="ghost" onClick={() => { setEditingIndex(null); form.reset({ label: '', value: '', icon: '', type: filterType }); }}>Cancelar Edición</Button>}
                           <Button type="submit" size="sm" disabled={!form.formState.isValid}>{editingIndex !== null ? 'Actualizar' : 'Guardar Nueva'}</Button>
                        </div>
                    </form>
                </Form>
                 <div className="flex items-center gap-4 mb-4">
                     <Select value={filterType} onValueChange={(v) => setFilterType(v as any)}>
                        <SelectTrigger className="w-[200px]">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="intermunicipal">Intermunicipal</SelectItem>
                            <SelectItem value="interregional">Interregional</SelectItem>
                        </SelectContent>
                    </Select>
                    <Button variant="ghost" onClick={handleAddNewClick}>
                        <PlusCircle className="mr-2 h-4 w-4"/> Añadir Actividad
                    </Button>
                </div>

                <ScrollArea className="flex-grow pr-4">
                  <div className="space-y-2">
                    {filteredAndSortedActivities.map((activity) => {
                        const originalIndex = localActivities.findIndex(a => a.label === activity.label && a.value === activity.value);
                        return (
                            <div key={originalIndex} className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50">
                                <div className="flex items-center gap-3">
                                    <span className="text-xl">{activity.icon}</span>
                                    <div>
                                        <p className="font-semibold">{activity.label}</p>
                                        <p className="text-xs text-muted-foreground truncate max-w-sm">{activity.value}</p>
                                    </div>
                                </div>
                                <div className="flex gap-1">
                                <Button variant="ghost" size="icon" onClick={() => handleEditClick(originalIndex)}><Pencil className="h-4 w-4"/></Button>
                                <Button variant="ghost" size="icon" onClick={() => handleRemove(originalIndex)}><Trash2 className="h-4 w-4 text-destructive"/></Button>
                                </div>
                            </div>
                        )
                    })}
                  </div>
                </ScrollArea>
             </div>
        </DialogContent>
    );
};


function TablaViaticosPageComponent() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [isMunicipioModalOpen, setIsMunicipioModalOpen] = useState(false);
  const [editingMunicipio, setEditingMunicipio] = useState<any | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showNewMunicipioInput, setShowNewMunicipioInput] = useState(false);
  
  const [activities, setActivities] = useState(viaticoDescriptionOptions);
  const [isActivityManagerOpen, setIsActivityManagerOpen] = useState(false);

  // State for special rates modal
  const [isRatesModalOpen, setIsRatesModalOpen] = useState(false);
  
  const [rowData, setRowData] = useState<any | null>(null);

  const { toast } = useToast();

  const cities = ['cartagena', 'barranquilla', 'santamarta', 'monteria', 'sincelejo', 'elcarmendebolivar', 'magangue'];
  const uniqueRegionalSections = [
    "BOLIVAR CENTRO", "BOLIVAR NORTE", "BOLIVAR SUR", "MAGDALENA", "ATLANTICO", "SUCRE", "CORDOBA"
  ];

  const form = useForm<NewMunicipioFormValues>({
    resolver: zodResolver(newMunicipioSchema),
    defaultValues: { municipio: '', nuevoMunicipio: '', section: '', transporte: 0, pernoctado: 0, sinPernotar: 0 },
  });
  
  const watchedMunicipio = form.watch('municipio');

  const allMunicipiosOptions = useMemo(() => 
      [{ label: 'Otro (Crear Nuevo)', value: 'otro' }, ...[...new Set(data.map(item => item.municipio).filter(Boolean).map(item => item.trim()))]
      .sort()
      .map(m => ({ label: m, value: m }))],
    [data]
  );
  
  const handleMunicipioSelection = (value: string) => {
    form.setValue('municipio', value);
    setShowNewMunicipioInput(value === 'otro');
    
    const selectedData = data.find(item => item.municipio === value);
    setEditingMunicipio(selectedData || null);

    if (selectedData) {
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
    } else {
        form.reset({ id: undefined, municipio: value === 'otro' ? 'otro' : '', nuevoMunicipio: '', section: '', transporte: 0, pernoctado: 0, sinPernotar: 0 });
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
  

  const startEditing = (item: any) => {
    setEditingRowId(item.id);
    setRowData(JSON.parse(JSON.stringify(item))); // Deep copy
  };

  const cancelEditing = () => {
    setEditingRowId(null);
    setRowData(null);
  };
  
  const handleRowDataChange = (city: string, index: number, value: string) => {
    if (!rowData) return;
    
    setRowData((prevData: any) => {
        const newRowData = { ...prevData };
        // Ensure the city array exists and has the correct length
        if (!newRowData[city] || !Array.isArray(newRowData[city])) {
            newRowData[city] = [0, 0, 0];
        }
        
        const numericValue = parseInt(value, 10);
        // Update the specific value in the array
        newRowData[city][index] = isNaN(numericValue) ? 0 : numericValue;
        
        return newRowData;
    });
  };

  const handleSaveRow = async (id: string) => {
    if (!rowData) return;
    const { id: rowId, municipio, section, ...citiesData } = rowData;
    const result = await updateViaticoData(id, citiesData);
    if (result.success) {
      toast({ title: "Fila actualizada", description: `Se guardaron los cambios para ${municipio}.` });
      fetchData(); // Refresh data from the server
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
    cancelEditing();
  };

  const handleSaveMunicipio = async (formData: NewMunicipioFormValues) => {
    const isUpdate = !!formData.id;
    const finalMunicipioName = formData.municipio === 'otro' ? formData.nuevoMunicipio! : formData.municipio;

    let payload: any = {
        municipio: finalMunicipioName,
        section: formData.section,
    };
    
    // Al actualizar, queremos mantener los valores existentes para otras ciudades
    // y solo usar los valores base para las nuevas o las que no tienen datos.
    if (isUpdate) {
        const existingData = data.find(item => item.id === formData.id);
        if (existingData) {
            payload = { ...existingData, ...payload };
        }
    }

    cities.forEach(city => {
        // Solo establece los valores base si la propiedad de la ciudad no existe o está vacía/incompleta.
        if (!payload[city] || !Array.isArray(payload[city]) || payload[city].length < 3 || payload[city].every((v: number) => v === 0)) {
            payload[city] = [formData.pernoctado || 0, formData.sinPernotar || 0, formData.transporte || 0];
        }
    });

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
  
   const handleSaveActivities = (updatedActivities: any[]) => {
    setActivities(updatedActivities);
    // Here you would typically call a server action to save the updated list
    toast({ title: 'Actividades actualizadas', description: 'Los cambios se han guardado temporalmente.' });
  };


  const filteredData = useMemo(() => {
    if (!searchTerm) return data;
    return data.filter(item => item.municipio.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [data, searchTerm]);

  const groupedData = useMemo(() => {
    if (!filteredData) return {};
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
    <div className="flex h-[calc(100vh-8rem)]">
        <aside className="w-56 h-full flex-shrink-0 bg-muted/50 p-2 rounded-l-lg border-r hidden md:block">
            <h3 className="font-bold text-center p-2 text-sm">Regionales</h3>
            <ScrollArea className="h-full">
                <nav>
                    <ul>
                        {Object.keys(groupedData).sort().map(sectionName => (
                            <li key={sectionName}>
                                <a href={`#${sectionName.replace(/\s+/g, '-')}`} className="block text-xs p-2 rounded-md hover:bg-primary/10">
                                    {sectionName}
                                </a>
                            </li>
                        ))}
                    </ul>
                </nav>
            </ScrollArea>
        </aside>

        <div className="flex-1 w-full space-y-8 overflow-y-auto p-4">
          <PageHeader
            title="Tabla de Viáticos"
            description="Consulta y gestiona las tarifas oficiales para transporte y viáticos."
           >
             <Dialog open={isActivityManagerOpen} onOpenChange={setIsActivityManagerOpen}>
                <DialogTrigger asChild>
                    <Button variant="secondary">Administrar Actividades</Button>
                </DialogTrigger>
                <ActivityManager activities={activities} onSave={handleSaveActivities} />
            </Dialog>
            <Dialog>
                  <DialogTrigger asChild><Button variant="secondary">Gestionar Tarifas</Button></DialogTrigger>
                  <DialogContent className="max-w-4xl">
                      <DialogHeader>
                          <DialogTitle>Gestionar Tarifas Especiales</DialogTitle>
                          <DialogDescription>Edita los valores para alimentación y transporte urbano.</DialogDescription>
                      </DialogHeader>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto pr-4">
                         <Card>
                             <CardHeader><CardTitle className="text-base">ALIMENTACION POR DIA</CardTitle></CardHeader>
                             <CardContent>
                                 <Table>
                                     <TableHeader><TableRow><TableHead className="w-auto">CIUDAD</TableHead><TableHead className="text-right">VALOR DIARIO</TableHead></TableRow></TableHeader>
                                     <TableBody>{staticViaticosData.filter(v => v.municipio === "CARTAGENA" || v.municipio === "BARRANQUILLA" || v.municipio === "SANTA MARTA" || v.municipio === "MONTERIA" || v.municipio === "SINCELEJO" || v.municipio === "BOGOTA" || v.municipio === "EL CARMEN DE BOLIVAR" || v.municipio === "MAGANGUE").map((item:any, index:number) => (<TableRow key={item.id}><TableCell className="whitespace-nowrap">{item.municipio}</TableCell><TableCell className="text-right"><div className="px-2 py-2 h-10 w-full text-right">{formatCurrency(item.barranquilla ? item.barranquilla[1] : 0)}</div></TableCell></TableRow>))}</TableBody>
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
                                 <TableHeader><TableRow><TableHead className="text-xs">CIUDAD</TableHead><TableHead className="text-right text-xs">VALOR DIARIO</TableHead><TableHead className="text-right w-auto text-xs whitespace-nowrap">AEROPUERTO</TableHead></TableRow></TableHeader>
                                 <TableBody>{staticViaticosData.filter(v => v.municipio === "CARTAGENA" || v.municipio === "BARRANQUILLA" || v.municipio === "SANTA MARTA" || v.municipio === "MONTERIA" || v.municipio === "SINCELEJO" || v.municipio === "BOGOTA").map((item:any, index:number) => (<TableRow key={item.id}><TableCell className="whitespace-nowrap">{item.municipio}</TableCell><TableCell className="text-right"><div className="px-2 py-2 h-10 w-full text-right">{formatCurrency(item.cartagena ? item.cartagena[2] : 0)}</div></TableCell><TableCell className="text-right"><div className="px-2 py-2 h-10 w-full text-right">{item.cartagena && item.cartagena.length > 3 ? formatCurrency(item.cartagena[3]) : 'N/A'}</div></TableCell></TableRow>))}</TableBody>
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
                                     <FormField control={form.control} name="transporte" render={({ field }) => (<FormItem><FormLabel className="text-xs">Transporte Intermunicipal Base</FormLabel><FormControl><Input type="number" {...field} /></FormControl></FormItem>)}/>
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
                        <div className="space-y-1"><CardTitle>Tarifas de Viáticos Intermunicipales</CardTitle><CardDescription>Valores de referencia para los desplazamientos entre municipios.</CardDescription></div>
                        <div className="flex w-full sm:w-auto items-center gap-2">
                            <div className="relative flex-grow sm:flex-grow-0 sm:w-64"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Buscar municipio..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-9"/></div>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                      <Table className="border-collapse min-w-full">
                        <TableHeader><TableRow><TableHead rowSpan={2} className="align-middle text-center font-semibold text-foreground p-1 min-w-[200px] border sticky left-0 bg-card z-10">MUNICIPIO</TableHead>{cities.map(city => (<TableHead key={city} colSpan={3} className="border text-center font-semibold text-foreground p-1 capitalize">{city.replace('elcarmendebolivar', 'El Carmen')}</TableHead>))}<TableHead rowSpan={2} className="align-middle text-center font-semibold text-foreground p-1 min-w-[100px] border">ACCIONES</TableHead></TableRow><TableRow>{cities.map(city => (<React.Fragment key={`${city}-cols`}><TableHead className="border text-center font-semibold text-foreground text-xs p-1">PERNOCTADO</TableHead><TableHead className="border text-center font-semibold text-foreground text-xs p-1">SIN PERNOTAR</TableHead><TableHead className="border text-center font-semibold text-foreground text-xs p-1">T. INTERMUNICIPAL</TableHead></React.Fragment>))}</TableRow></TableHeader>
                        <TableBody>
                            {Object.keys(groupedData).length > 0 ? (
                                Object.entries(groupedData).sort(([a], [b]) => a.localeCompare(b)).map(([sectionName, items]) => (
                                    <React.Fragment key={sectionName}>
                                        <TableRow className="bg-muted/50" id={sectionName.replace(/\s+/g, '-')}>
                                            <TableCell colSpan={cities.length * 3 + 2} className="font-bold border p-2 sticky left-0 bg-muted/50 z-10">
                                                {sectionName}
                                            </TableCell>
                                        </TableRow>
                                        {items.map(item => {
                                          const ratesForEditing = rowData && rowData.id === item.id ? rowData : item;
                                          return (
                                            <TableRow key={item.id || item.municipio}>
                                                <TableCell className="border p-2 font-medium sticky left-0 bg-card z-10">
                                                  {item.municipio}
                                                </TableCell>
                                                {cities.map(city => {
                                                const rates = (editingRowId === item.id ? ratesForEditing : item)?.[city] || [];
                                                return (<React.Fragment key={`${item.id || item.municipio}-${city}`}>
                                                    {[0, 1, 2].map(index => (
                                                        <TableCell key={index} className="border p-0 text-right">
                                                            {editingRowId === item.id ? (
                                                                <Input type="number" value={rates[index]} onChange={(e) => handleRowDataChange(city, index, e.target.value)} className="h-full w-full border-0 text-right bg-input text-foreground focus-visible:ring-1 focus-visible:ring-primary dark:bg-gray-800 dark:text-white" />
                                                            ) : ( <div className="px-2 py-2 h-10 w-full">{formatCurrency(rates[index])}</div> )}
                                                        </TableCell>
                                                    ))}
                                                </React.Fragment>)
                                                })}
                                                <TableCell className="border p-1 text-center">
                                                    {editingRowId === item.id ? (
                                                        <div className="flex gap-1">
                                                            <Button size="icon" variant="ghost" onClick={() => handleSaveRow(item.id)}><Save className="h-4 w-4 text-green-600" /></Button>
                                                            <Button size="icon" variant="ghost" onClick={cancelEditing}><X className="h-4 w-4 text-red-600" /></Button>
                                                        </div>
                                                    ) : (
                                                        <Button size="icon" variant="ghost" onClick={() => startEditing(item)}><Pencil className="h-4 w-4" /></Button>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                          )
                                        })}
                                    </React.Fragment>
                                ))
                            ) : (<TableRow><TableCell colSpan={cities.length * 3 + 2} className="text-center h-24 text-muted-foreground">No se encontraron datos.</TableCell></TableRow>)}
                        </TableBody>
                      </Table>
                    </div>
                </CardContent>
            </Card>
          </div>
          
           <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 rounded-lg">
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
                      {staticViaticosData.filter(v => v.municipio === "CARTAGENA" || v.municipio === "BARRANQUILLA" || v.municipio === "SANTA MARTA" || v.municipio === "MONTERIA" || v.municipio === "SINCELEJO" || v.municipio === "BOGOTA" || v.municipio === "EL CARMEN DE BOLIVAR" || v.municipio === "MAGANGUE").map((item:any, index:number) => (
                        <TableRow key={item.id}>
                          <TableCell className="whitespace-nowrap">{item.municipio}</TableCell>
                          <TableCell className="text-right">{formatCurrency(item.barranquilla ? item.barranquilla[1] : 0)}</TableCell>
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
                      {staticViaticosData.filter(v => v.municipio === "CARTAGENA" || v.municipio === "BARRANQUILLA" || v.municipio === "SANTA MARTA" || v.municipio === "MONTERIA" || v.municipio === "SINCELEJO" || v.municipio === "BOGOTA").map((item:any, index:number) => (
                        <TableRow key={item.id}>
                          <TableCell className="whitespace-nowrap">{item.municipio}</TableCell>
                          <TableCell className="text-right">{formatCurrency(item.cartagena ? item.cartagena[2] : 0)}</TableCell>
                          <TableCell className="text-right">{item.cartagena && item.cartagena.length > 3 ? formatCurrency(item.cartagena[3]) : 'N/A'}</TableCell>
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
                          {[...Array(23)].map((_, i) => (
                          <TableHead key={i} className="border p-2"><Skeleton className="h-5 w-24" /></TableHead>
                          ))}
                      </TableRow>
                      </TableHeader>
                      <TableBody>
                      {[...Array(10)].map((_, i) => (
                          <TableRow key={i}>
                          {[...Array(23)].map((_, j) => (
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

export default function TablaViaticosPage() {
    return (
        <AppShell>
            <TablaViaticosPageComponent />
        </AppShell>
    );
}

