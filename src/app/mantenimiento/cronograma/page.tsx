"use client";

import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import mermaid from 'mermaid';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getMantenimientosProgramados, updateMantenimientoProgramado, saveMantenimientosBatch } from '@/app/actions';
import { type MantenimientoProgramadoData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { PlusCircle, Loader2 } from 'lucide-react';
import { DatePicker } from '@/components/ui/date-picker';
import { useToast } from '@/hooks/use-toast';
import { format, eachDayOfInterval } from 'date-fns';
import { es } from 'date-fns/locale';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getRegionalInfoByMunicipio, regions } from '@/lib/regional-data';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { useForm } from "react-hook-form";
import { zodResolver } from '@hookform/resolvers/zod';
import { MantenimientoProgramadoSchema } from '@/lib/schema';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

const meses = ["ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"];

const statusOptions: MantenimientoProgramadoData['status'][] = ["Pendiente", "Realizado", "Cancelado", "Reprogramado"];
const statusColors: Record<MantenimientoProgramadoData['status'], string> = {
  Pendiente: 'bg-yellow-100 text-yellow-800',
  Realizado: 'bg-green-100 text-green-800',
  Cancelado: 'bg-red-100 text-red-800',
  Reprogramado: 'bg-blue-100 text-blue-800',
};

// Componente aislado para el diagrama
const CronogramaDiagrama = () => {
    const [loadingDiagram, setLoadingDiagram] = useState(true);
    const diagramRef = useRef<HTMLDivElement>(null);
    const flowchartDefinition = `
    graph TD
        A[Inicio] --> B(Crear Tarea);
        B --> C{Seleccionar Regional y Municipio};
        C --> D[Establecer Rango de Fechas];
        D --> E[Agregar al Cronograma];
        E --> F[Visualizar en Calendario Mensual];
        F --> G{Marcar como Realizado};
        G --> H(Acta Generada);
    `;

    useEffect(() => {
        mermaid.initialize({ startOnLoad: false, theme: 'base' });
        let isMounted = true;
        
        async function renderDiagram() {
            if (diagramRef.current && isMounted) {
                try {
                    const { svg } = await mermaid.render('cronograma-svg', flowchartDefinition);
                    if (isMounted && diagramRef.current) {
                        diagramRef.current.innerHTML = svg;
                    }
                } catch (error) {
                    console.error("Error rendering mermaid:", error);
                } finally {
                    if(isMounted) setLoadingDiagram(false);
                }
            }
        }
        
        // Give the DOM a moment to be ready
        setTimeout(renderDiagram, 100);

        return () => { isMounted = false; };
    }, [flowchartDefinition]);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Flujo de Programación</CardTitle>
            </CardHeader>
            <CardContent>
                {loadingDiagram ? <Skeleton className="h-[250px] w-full" /> : <div ref={diagramRef} className="flex justify-center" />}
            </CardContent>
        </Card>
    );
};


export default function MantenimientoCronogramaPage() {
  const [allMunicipios, setAllMunicipios] = useState<string[]>([]);
  const [allScheduledTasks, setAllScheduledTasks] = useState<(MantenimientoProgramadoData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<(MantenimientoProgramadoData & { id: string }) | null>(null);

  const [selectedRegional, setSelectedRegional] = useState<string>('');
  const [selectedMunicipio, setSelectedMunicipio] = useState<string>('');
  const [startDate, setStartDate] = useState<Date | undefined>(new Date());
  const [endDate, setEndDate] = useState<Date | undefined>(new Date());
  const [activeMonth, setActiveMonth] = useState(meses[new Date().getMonth()]);
  
  const { toast } = useToast();
  
  const form = useForm<MantenimientoProgramadoData>({
    resolver: zodResolver(MantenimientoProgramadoSchema),
  });

  const { reset } = form;

  const currentMonthName = useMemo(() => meses[new Date().getMonth()], []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const scheduled = await getMantenimientosProgramados();
    const uniqueMunicipios = [...new Set(scheduled.map(item => item.municipio).filter(Boolean) as string[])];
    setAllMunicipios(uniqueMunicipios.sort());
    setAllScheduledTasks(scheduled);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  const handleOpenEditModal = (task: MantenimientoProgramadoData & { id: string }) => {
    setEditingTask(task);
    reset({ ...task, date: new Date(task.date) });
    setIsModalOpen(true);
  };

  const handleUpdateTask = async (data: MantenimientoProgramadoData) => {
    if (!editingTask) return;
    setIsSaving(true);
    const result = await updateMantenimientoProgramado(editingTask.id, data);
    setIsSaving(false);
    
    if (result.success) {
      toast({ title: "Tarea Actualizada", description: "El mantenimiento ha sido actualizado." });
      setIsModalOpen(false);
      setEditingTask(null);
      await fetchData();
    } else {
      toast({ title: "Error", description: result.error || "No se pudo actualizar la tarea.", variant: "destructive" });
    }
  };

  const handleAddTask = async () => {
    if (!selectedMunicipio || !startDate) {
        toast({
            title: "Datos incompletos",
            description: "Por favor, selecciona una regional, un municipio y una fecha de inicio.",
            variant: "destructive",
        });
        return;
    }
    
    const finalEndDate = endDate || startDate;

    if (finalEndDate < startDate) {
      toast({
        title: "Rango de fechas inválido",
        description: "La fecha final no puede ser anterior a la fecha de inicio.",
        variant: "destructive",
      });
      return;
    }

    const dateRange = eachDayOfInterval({
      start: startDate,
      end: finalEndDate,
    });

    const newTasks = dateRange.map(date => ({
        title: `Mantenimiento en ${selectedMunicipio}`,
        date: date,
        municipio: selectedMunicipio,
        status: 'Pendiente' as const,
        observaciones: '',
    }));
    
    setIsSaving(true);
    const result = await saveMantenimientosBatch(newTasks);
    setIsSaving(false);

    if (result.success) {
        toast({
            title: "Tareas Guardadas",
            description: `${result.count} tarea(s) para ${selectedMunicipio} han sido guardadas exitosamente.`,
        });
        await fetchData();
    } else {
        toast({
            title: "Error al Guardar",
            description: result.error || "No se pudo guardar el cronograma.",
            variant: "destructive",
        });
    }
  };
  
  const tasksForActiveMonth = useMemo(() => {
    return allScheduledTasks
      .filter(task => format(new Date(task.date), 'MMMM', { locale: es }).toUpperCase() === activeMonth)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [allScheduledTasks, activeMonth]);
  
  const availableMunicipiosForRegional = useMemo(() => {
    if (!selectedRegional) return [];
    
    const tasksInActiveMonth = new Set(tasksForActiveMonth.map(t => t.municipio));

    return allMunicipios.filter(municipio => {
      const regionalInfo = getRegionalInfoByMunicipio(municipio);
      
      const regionMatch = regionalInfo.name.toUpperCase().includes(selectedRegional.toUpperCase());
      
      if (selectedRegional.toUpperCase() === 'BOLÍVAR' && regionalInfo.name.toUpperCase().startsWith('BOLÍVAR')) {
          return !tasksInActiveMonth.has(municipio);
      }
      
      return regionMatch && !tasksInActiveMonth.has(municipio);
    });
  }, [selectedRegional, allMunicipios, activeMonth, tasksForActiveMonth]);
  
  useEffect(() => {
    setSelectedMunicipio('');
  }, [selectedRegional]);
  
  if (loading) {
    return (
        <div className="space-y-4">
            <Skeleton className="h-48 w-full" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Skeleton className="h-96 md:col-span-2" />
                <Skeleton className="h-64" />
            </div>
        </div>
    );
  }

  return (
    <>
    <div className="w-full space-y-4">
        <Card>
            <CardHeader>
                <CardTitle>Programar Mantenimientos</CardTitle>
                <CardDescription>Selecciona una regional, un municipio y un rango de fechas para agregar nuevas tareas de mantenimiento.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col sm:flex-row flex-wrap items-end gap-4">
                 <div className="grid w-full sm:w-auto flex-1 gap-1.5">
                    <label className="text-sm font-medium">Regional</label>
                    <Select value={selectedRegional} onValueChange={setSelectedRegional} disabled={loading}>
                        <SelectTrigger>
                            <SelectValue placeholder={loading ? "Cargando..." : "Seleccionar regional"} />
                        </SelectTrigger>
                        <SelectContent>
                            {regions.filter(r => r.slug !== 'general').map(region => (
                                <SelectItem key={region.slug} value={region.name}>{region.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                 </div>
                 <div className="grid w-full sm:w-auto flex-1 gap-1.5">
                    <label className="text-sm font-medium">Municipio</label>
                    <Select value={selectedMunicipio} onValueChange={setSelectedMunicipio} disabled={!selectedRegional || availableMunicipiosForRegional.length === 0}>
                        <SelectTrigger>
                            <SelectValue placeholder={!selectedRegional ? "Seleccione regional primero" : "Seleccionar municipio"} />
                        </SelectTrigger>
                        <SelectContent>
                            {availableMunicipiosForRegional.map(municipio => (
                                <SelectItem key={municipio} value={municipio}>{municipio}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                 </div>
                 <div className="grid w-full sm:w-auto flex-1 gap-1.5">
                    <label className="text-sm font-medium">Fecha de Inicio</label>
                    <DatePicker date={startDate} setDate={setStartDate} />
                 </div>
                 <div className="grid w-full sm:w-auto flex-1 gap-1.5">
                    <label className="text-sm font-medium">Fecha de Salida</label>
                    <DatePicker date={endDate} setDate={setEndDate} />
                 </div>
                <Button onClick={handleAddTask} className="w-full sm:w-auto" disabled={isSaving}>
                    {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PlusCircle className="mr-2 h-4 w-4" />}
                    {isSaving ? 'Agregando...' : 'Agregar Tarea'}
                </Button>
            </CardContent>
        </Card>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="md:col-span-2">
                <CardHeader>
                    <CardTitle>Vista de Cronograma Mensual</CardTitle>
                    <CardDescription>Visualización de los mantenimientos programados para cada mes.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Tabs defaultValue={currentMonthName} onValueChange={setActiveMonth} className="w-full">
                        <TabsList className="grid w-full grid-cols-6 lg:grid-cols-12">
                            {meses.map(mes => (
                                <TabsTrigger key={mes} value={mes} className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">{mes.substring(0,3)}</TabsTrigger>
                            ))}
                        </TabsList>
                        <TabsContent value={activeMonth} className="mt-4">
                            <div className="space-y-3">
                                {tasksForActiveMonth.length > 0 ? tasksForActiveMonth.map(task => {
                                    const regionalInfo = getRegionalInfoByMunicipio(task.municipio);
                                    return (
                                    <div key={task.id} className="flex flex-col sm:flex-row items-start gap-4 p-3 border rounded-lg hover:bg-muted/50 cursor-pointer" onClick={() => handleOpenEditModal(task)}>
                                        <div className="flex items-center gap-3">
                                            <div className={cn("p-2 rounded-md text-center text-white", regionalInfo.color)}>
                                                <p className="text-lg font-bold">{format(new Date(task.date), 'dd')}</p>
                                                <p className="text-xs uppercase">{format(new Date(task.date), 'MMM', {locale: es})}</p>
                                            </div>
                                        </div>
                                        <div className="flex-1">
                                            <p className="font-semibold">{task.title}</p>
                                            <p className="text-sm text-muted-foreground">{task.municipio} - {regionalInfo.name}</p>
                                            {task.observaciones && <p className="text-xs italic mt-1">"{task.observaciones}"</p>}
                                        </div>
                                        <Badge variant="outline" className={cn(statusColors[task.status])}>{task.status}</Badge>
                                    </div>
                                    )
                                }) : (
                                    <div className="text-center text-muted-foreground p-8 border-2 border-dashed rounded-lg">
                                        No hay mantenimientos programados para {activeMonth}.
                                    </div>
                                )}
                            </div>
                        </TabsContent>
                    </Tabs>
                </CardContent>
            </Card>
            <div className="space-y-6">
                <CronogramaDiagrama />
            </div>
        </div>
    </div>

    <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Editar Mantenimiento Programado</DialogTitle>
                <DialogDescription>
                    Realiza cambios en la tarea seleccionada.
                </DialogDescription>
            </DialogHeader>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(handleUpdateTask)} className="space-y-4 py-4">
                    <FormField control={form.control} name="title" render={({ field }) => (
                       <FormItem><FormLabel>Título</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                     <FormField control={form.control} name="municipio" render={({ field }) => (
                       <FormItem><FormLabel>Municipio</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                     <FormField control={form.control} name="date" render={({ field }) => (
                       <FormItem className="flex flex-col"><FormLabel>Fecha</FormLabel><DatePicker date={field.value} setDate={field.onChange} /><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="status" render={({ field }) => (
                       <FormItem><FormLabel>Estado</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                            <SelectContent>{statusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                        </Select>
                       <FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="observaciones" render={({ field }) => (
                       <FormItem><FormLabel>Observaciones</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancelar</Button>
                        <Button type="submit" disabled={isSaving}>
                            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Guardar Cambios
                        </Button>
                    </DialogFooter>
                </form>
            </Form>
        </DialogContent>
    </Dialog>
    </>
  );
}
