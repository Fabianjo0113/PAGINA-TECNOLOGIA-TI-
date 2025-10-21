
"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { getInventarioEquipos, deleteInventarioEquipo, importInventarioEquipos, getMantenimientosProgramados, updateMantenimientoProgramado, saveMantenimientosBatch } from '@/lib/actions';
import type { InventarioEquipoData, MantenimientoProgramadoData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MoreHorizontal, PlusCircle, User, FileDown, FileUp, Pencil, Trash2, Loader2, Calendar, ChevronRight, Wrench } from 'lucide-react';
import Link from 'next/link';
import { useToast } from "@/hooks/use-toast";
import { format, eachDayOfInterval, isSameDay } from 'date-fns';
import { es } from 'date-fns/locale';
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
import { Input } from '@/components/ui/input';
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import Papa from 'papaparse';
import { saveAs } from 'file-saver';
import { InventarioForm } from '@/components/inventario-form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { regions, getRegionalInfoByMunicipio } from '@/lib/regional-data';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Search } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DatePicker } from '@/components/ui/date-picker';
import { useForm } from "react-hook-form";
import { zodResolver } from '@hookform/resolvers/zod';
import { MantenimientoProgramadoSchema } from '@/lib/schema';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from '@/components/ui/textarea';
import mermaid from 'mermaid';
import { getColombianHolidays } from '@/lib/holidays';

const statusColors: Record<string, string> = {
  'Activo': 'bg-green-100 text-green-800',
  'En reparación': 'bg-yellow-100 text-yellow-800',
  'En bodega': 'bg-blue-100 text-blue-800',
  'Baja': 'bg-red-100 text-red-800',
};

const meses = ["ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"];
const mantStatusOptions: MantenimientoProgramadoData['status'][] = ["Pendiente", "Realizado", "Cancelado", "Reprogramado"];
const mantStatusColors: Record<MantenimientoProgramadoData['status'], string> = {
  Pendiente: 'bg-yellow-100 text-yellow-800',
  Realizado: 'bg-green-100 text-green-800',
  Cancelado: 'bg-red-100 text-red-800',
  Reprogramado: 'bg-blue-100 text-blue-800',
};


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
        
        setTimeout(renderDiagram, 100);

        return () => { isMounted = false; };
    }, [flowchartDefinition]);

    return (
        <Card>
            <CardHeader><CardTitle>Flujo de Programación</CardTitle></CardHeader>
            <CardContent>
                {loadingDiagram ? <div className="h-[250px] w-full bg-muted animate-pulse rounded-md" /> : <div ref={diagramRef} className="flex justify-center" />}
            </CardContent>
        </Card>
    );
};


function CronogramaComponent() {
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
        toast({ title: "Datos incompletos", description: "Por favor, selecciona una regional, un municipio y una fecha de inicio.", variant: "destructive" });
        return;
    }
    
    const finalEndDate = endDate || startDate;

    if (finalEndDate < startDate) {
      toast({ title: "Rango de fechas inválido", description: "La fecha final no puede ser anterior a la fecha de inicio.", variant: "destructive" });
      return;
    }

    const dateRange = eachDayOfInterval({ start: startDate, end: finalEndDate });

    const newTasks = dateRange.map(date => ({
        title: `Mantenimiento en ${selectedMunicipio}`, date, municipio: selectedMunicipio, status: 'Pendiente' as const, observaciones: '',
    }));
    
    setIsSaving(true);
    const result = await saveMantenimientosBatch(newTasks);
    setIsSaving(false);

    if (result.success) {
        toast({ title: "Tareas Guardadas", description: `${result.count} tarea(s) para ${selectedMunicipio} han sido guardadas exitosamente.` });
        await fetchData();
    } else {
        toast({ title: "Error al Guardar", description: result.error || "No se pudo guardar el cronograma.", variant: "destructive" });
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
  
  useEffect(() => { setSelectedMunicipio(''); }, [selectedRegional]);
  
    const holidays = useMemo(() => {
        const year = new Date().getFullYear();
        return getColombianHolidays(year);
    }, []);

  if (loading) {
    return (
        <div className="space-y-4">
            <div className="h-48 w-full bg-muted animate-pulse rounded-md" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="h-96 md:col-span-2 bg-muted animate-pulse rounded-md" />
                <div className="h-64 bg-muted animate-pulse rounded-md" />
            </div>
        </div>
    );
  }

  return (
    <>
    <div className="w-full space-y-4">
        <Card>
            <CardHeader><CardTitle>Programar Mantenimientos</CardTitle><CardDescription>Selecciona regional, municipio y fechas para agregar tareas.</CardDescription></CardHeader>
            <CardContent className="flex flex-col sm:flex-row flex-wrap items-end gap-4">
                 <div className="grid w-full sm:w-auto flex-1 gap-1.5">
                    <label className="text-sm font-medium">Regional</label>
                    <Select value={selectedRegional} onValueChange={setSelectedRegional} disabled={loading}>
                        <SelectTrigger><SelectValue placeholder={loading ? "Cargando..." : "Seleccionar regional"} /></SelectTrigger>
                        <SelectContent>{regions.filter(r => r.slug !== 'general').map(region => (<SelectItem key={region.slug} value={region.name}>{region.name}</SelectItem>))}</SelectContent>
                    </Select>
                 </div>
                 <div className="grid w-full sm:w-auto flex-1 gap-1.5">
                    <label className="text-sm font-medium">Municipio</label>
                    <Select value={selectedMunicipio} onValueChange={setSelectedMunicipio} disabled={!selectedRegional || availableMunicipiosForRegional.length === 0}>
                        <SelectTrigger><SelectValue placeholder={!selectedRegional ? "Seleccione regional primero" : "Seleccionar municipio"} /></SelectTrigger>
                        <SelectContent>{availableMunicipiosForRegional.map(municipio => (<SelectItem key={municipio} value={municipio}>{municipio}</SelectItem>))}</SelectContent>
                    </Select>
                 </div>
                 <div className="grid w-full sm:w-auto flex-1 gap-1.5"><label className="text-sm font-medium">Fecha de Inicio</label><DatePicker date={startDate} setDate={setStartDate} /></div>
                 <div className="grid w-full sm:w-auto flex-1 gap-1.5"><label className="text-sm font-medium">Fecha de Salida</label><DatePicker date={endDate} setDate={setEndDate} /></div>
                <Button onClick={handleAddTask} className="w-full sm:w-auto" disabled={isSaving}>{isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PlusCircle className="mr-2 h-4 w-4" />}{isSaving ? 'Agregando...' : 'Agregar Tarea'}</Button>
            </CardContent>
        </Card>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="md:col-span-2">
                <CardHeader><CardTitle>Vista de Cronograma Mensual</CardTitle><CardDescription>Visualización de los mantenimientos programados para cada mes.</CardDescription></CardHeader>
                <CardContent>
                    <Tabs defaultValue={currentMonthName} onValueChange={setActiveMonth} className="w-full">
                        <TabsList className="grid w-full grid-cols-6 lg:grid-cols-12">{meses.map(mes => (<TabsTrigger key={mes} value={mes} className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">{mes.substring(0,3)}</TabsTrigger>))}</TabsList>
                        <TabsContent value={activeMonth} className="mt-4">
                            <div className="space-y-3">
                                {tasksForActiveMonth.length > 0 ? tasksForActiveMonth.map(task => {
                                    const regionalInfo = getRegionalInfoByMunicipio(task.municipio);
                                    const taskDate = new Date(task.date);
                                    const isWeekend = taskDate.getDay() === 0 || taskDate.getDay() === 6;
                                    const isHoliday = holidays.some(h => isSameDay(h.date, taskDate));
                                    
                                    return (
                                    <div key={task.id} className="flex flex-col sm:flex-row items-start gap-4 p-3 border rounded-lg hover:bg-muted/50 cursor-pointer" onClick={() => handleOpenEditModal(task)}>
                                        <div className={cn("p-2 rounded-md text-center text-white", regionalInfo.color)}>
                                            <p className="text-lg font-bold">{format(taskDate, 'dd')}</p>
                                            <p className="text-xs uppercase">{format(taskDate, 'MMM', {locale: es})}</p>
                                        </div>
                                        <div className="flex-1">
                                            <p className="font-semibold">{task.title}</p>
                                            <p className="text-sm text-muted-foreground">{task.municipio} - {regionalInfo.name}</p>
                                            {(isWeekend || isHoliday) && <p className="text-xs text-red-500 font-semibold mt-1">
                                                ¡Atención! Fecha en día no hábil ({isHoliday ? 'Festivo' : 'Fin de semana'}).
                                            </p>}
                                            {task.observaciones && <p className="text-xs italic mt-1">"{task.observaciones}"</p>}
                                        </div>
                                        <Badge variant="outline" className={cn(mantStatusColors[task.status])}>{task.status}</Badge>
                                    </div>
                                    )
                                }) : (<div className="text-center text-muted-foreground p-8 border-2 border-dashed rounded-lg">No hay mantenimientos programados para {activeMonth}.</div>)}
                            </div>
                        </TabsContent>
                    </Tabs>
                </CardContent>
            </Card>
            <div className="space-y-6"><CronogramaDiagrama /></div>
        </div>
    </div>
    <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent>
            <DialogHeader><DialogTitle>Editar Mantenimiento Programado</DialogTitle><DialogDescription>Realiza cambios en la tarea seleccionada.</DialogDescription></DialogHeader>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(handleUpdateTask)} className="space-y-4 py-4">
                    <FormField control={form.control} name="title" render={({ field }) => (<FormItem><FormLabel>Título</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                     <FormField control={form.control} name="municipio" render={({ field }) => (<FormItem><FormLabel>Municipio</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                     <FormField control={form.control} name="date" render={({ field }) => (<FormItem className="flex flex-col"><FormLabel>Fecha</FormLabel><DatePicker date={field.value} setDate={field.onChange} /><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="status" render={({ field }) => (
                       <FormItem><FormLabel>Estado</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent>{mantStatusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
                       <FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="observaciones" render={({ field }) => (<FormItem><FormLabel>Observaciones</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <DialogFooter><Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancelar</Button><Button type="submit" disabled={isSaving}>{isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Guardar Cambios</Button></DialogFooter>
                </form>
            </Form>
        </DialogContent>
    </Dialog>
    </>
  );
}



function InventarioPageComponent() {
  const [inventario, setInventario] = useState<(InventarioEquipoData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRegional, setSelectedRegional] = useState('Todos');
  const [itemToDelete, setItemToDelete] = useState<(InventarioEquipoData & { id: string }) | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'view' | 'edit' | 'add'>('add');
  const [editingItem, setEditingItem] = useState<(InventarioEquipoData & { id: string; dispositivosAdicionales: any[] }) | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importFileName, setImportFileName] = useState("");

  const { toast } = useToast();

  const fetchInventario = useCallback(async () => {
    setLoading(true);
    const data = await getInventarioEquipos();
    setInventario(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchInventario();
  }, [fetchInventario]);

  const toggleRow = (id: string) => {
    setExpandedRows(prev => {
        const newSet = new Set(prev);
        if (newSet.has(id)) {
            newSet.delete(id);
        } else {
            newSet.add(id);
        }
        return newSet;
    });
  };

  const filteredInventario = useMemo(() => {
    let baseData = inventario;
    if (searchTerm.trim() !== '') {
        const lowercasedTerm = searchTerm.toLowerCase();
        baseData = baseData.filter(item =>
            item.usuarioAsignado?.toLowerCase().includes(lowercasedTerm) ||
            item.serial?.toLowerCase().includes(lowercasedTerm) ||
            item.nombreEquipo?.toLowerCase().includes(lowercasedTerm) ||
            item.dispositivosAdicionales?.some(p => 
                p.serial?.toLowerCase().includes(lowercasedTerm) ||
                p.modelo?.toLowerCase().includes(lowercasedTerm)
            )
        );
    }
     if (selectedRegional !== 'Todos') {
        baseData = baseData.filter(item => item.regional === selectedRegional);
    }
    return baseData;
  }, [inventario, searchTerm, selectedRegional]);

  const handleDelete = async () => {
    if (!itemToDelete) return;
    setIsDeleting(true);
    const result = await deleteInventarioEquipo(itemToDelete.id!);
    if (result.success) {
      toast({ title: "Éxito", description: "El equipo ha sido eliminado del inventario." });
      await fetchInventario();
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
    setIsDeleting(false);
    setItemToDelete(null);
  };
  
  const handleOpenModal = (item: (InventarioEquipoData & { id: string }) | null, mode: 'view' | 'edit' | 'add') => {
    setEditingItem(item ? { ...item, dispositivosAdicionales: item.dispositivosAdicionales || [] } : null);
    setModalMode(mode);
    setIsModalOpen(true);
  };

  const handleFormSuccess = async () => {
    setIsModalOpen(false);
    await fetchInventario();
  };

  const handleExport = () => {
    const dataToExport = inventario.map(({ id, createdAt, ...rest }) => ({
        ...rest,
        fechaCompra: rest.fechaCompra ? format(new Date(rest.fechaCompra), 'yyyy-MM-dd') : '',
        fechaGarantia: rest.fechaGarantia ? format(new Date(rest.fechaGarantia), 'yyyy-MM-dd') : '',
        dispositivosAdicionales: JSON.stringify(rest.dispositivosAdicionales)
    }));
    const csvData = Papa.unparse(dataToExport);
    const blob = new Blob([`\uFEFF${csvData}`], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, "inventario_ti.csv");
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

 const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImportFileName(file.name);
    setIsImporting(true);
    setImportProgress(0);

    Papa.parse<any>(file, {
        header: true,
        skipEmptyLines: true,
        complete: async (results) => {
            if (results.errors.length) {
                toast({ title: "Error de Importación", description: `Error al leer CSV: ${results.errors[0].message}`, variant: "destructive" });
                setIsImporting(false);
                return;
            }

            try {
                setImportProgress(25); // Parsing complete
                const allData: InventarioEquipoData[] = results.data.map(row => {
                    const fechaCompra = row.fechaCompra ? new Date(row.fechaCompra) : undefined;
                    const fechaGarantia = row.fechaGarantia ? new Date(row.fechaGarantia) : undefined;
                    let dispositivos = [];
                    try {
                        if (row.dispositivosAdicionales && row.dispositivosAdicionales.trim()) {
                            dispositivos = JSON.parse(row.dispositivosAdicionales);
                        }
                    } catch(e) {
                        console.warn("Could not parse dispositivosAdicionales, treating as empty array. Value was:", row.dispositivosAdicionales);
                        dispositivos = [];
                    }
                    return {
                      ...row,
                      fechaCompra: fechaCompra && !isNaN(fechaCompra.getTime()) ? fechaCompra : undefined,
                      fechaGarantia: fechaGarantia && !isNaN(fechaGarantia.getTime()) ? fechaGarantia : undefined,
                      dispositivosAdicionales: Array.isArray(dispositivos) ? dispositivos : [],
                    }
                });

                const BATCH_SIZE = 100;
                let totalCreated = 0;
                let totalUpdated = 0;

                for (let i = 0; i < allData.length; i += BATCH_SIZE) {
                    const batch = allData.slice(i, i + BATCH_SIZE);
                    const result = await importInventarioEquipos(batch);
                    
                    if (!result.success) {
                        throw new Error(result.error || "Error desconocido durante la importación de un lote.");
                    }
                    
                    totalCreated += result.createdCount || 0;
                    totalUpdated += result.updatedCount || 0;

                    const uploadProgress = ((i + batch.length) / allData.length) * 50;
                    setImportProgress(50 + uploadProgress);
                }

                setImportProgress(100);

                let description = '';
                if (totalCreated > 0 && totalUpdated > 0) {
                    description = `Se crearon ${totalCreated} nuevos registros y se actualizaron ${totalUpdated}.`;
                } else if (totalCreated > 0) {
                    description = `${totalCreated} nuevos registros fueron importados.`;
                } else if (totalUpdated > 0) {
                    description = `${totalUpdated} registros existentes fueron actualizados.`;
                } else {
                    description = 'No se realizaron cambios.';
                }
                toast({ title: "Importación Completa", description });
                await fetchInventario();

            } catch (error: any) {
                toast({ title: "Error de Importación", description: error.message || "No se pudo procesar el archivo.", variant: "destructive" });
            } finally {
                setTimeout(() => setIsImporting(false), 1500);
            }
        },
        error: (error: Error) => {
            toast({ title: "Error al leer archivo", description: error.message, variant: "destructive" });
            setIsImporting(false);
        }
    });

    if (event.target) event.target.value = '';
};

  return (
    <>
      <div className="w-full space-y-6">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">Inventario General de TI</h1>
            <p className="text-muted-foreground">Gestiona todos los activos tecnológicos de la organización.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={() => handleOpenModal(null, 'add')}>
              <PlusCircle className="mr-2 h-4 w-4" /> Agregar Equipo
            </Button>
             <Button variant="outline" onClick={handleImportClick}>
              <FileUp className="mr-2 h-4 w-4" /> Importar
            </Button>
            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".csv" />
            <Button variant="outline" onClick={handleExport}>
              <FileDown className="mr-2 h-4 w-4" /> Exportar
            </Button>
          </div>
        </header>

        <Tabs defaultValue="inventario">
            <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="inventario">Inventario de Equipos</TabsTrigger>
                <TabsTrigger value="cronograma">Cronograma de Mantenimiento</TabsTrigger>
            </TabsList>
            <TabsContent value="inventario" className="mt-4">
                <Card>
                  <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <CardTitle>Listado de Equipos ({filteredInventario.length})</CardTitle>
                      <CardDescription>Equipos registrados en el sistema.</CardDescription>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                      <div className="relative flex-grow">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Buscar por usuario, serial o equip..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-8 w-full sm:w-64" />
                      </div>
                      <Select value={selectedRegional} onValueChange={setSelectedRegional}>
                        <SelectTrigger className="w-full sm:w-[200px]">
                          <SelectValue placeholder="Filtrar por regional..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Todos">Todas las Regionales</SelectItem>
                          {regions.filter(r => r.slug !== 'general').map(r => (
                            <SelectItem key={r.slug} value={r.name}>{r.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-8"></TableHead>
                          <TableHead>Usuario Asignado</TableHead>
                          <TableHead>Nombre del Equipo</TableHead>
                          <TableHead>Tipo</TableHead>
                          <TableHead>Serial</TableHead>
                          <TableHead>Estado</TableHead>
                          <TableHead>Regional</TableHead>
                          <TableHead className="text-right">Acciones</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {loading ? (
                          Array.from({ length: 5 }).map((_, i) => (
                            <TableRow key={i}><TableCell colSpan={8}><div className="h-5 bg-gray-200 rounded animate-pulse"></div></TableCell></TableRow>
                          ))
                        ) : filteredInventario.length > 0 ? (
                          filteredInventario.map((item) => (
                           <React.Fragment key={item.id}>
                            <TableRow>
                              <TableCell>
                                {(item.dispositivosAdicionales?.length || 0) > 0 && (
                                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => toggleRow(item.id)}>
                                    <ChevronRight className={cn("h-4 w-4 transition-transform", expandedRows.has(item.id) && "rotate-90")} />
                                  </Button>
                                )}
                              </TableCell>
                              <TableCell className="font-medium">{item.usuarioAsignado}</TableCell>
                              <TableCell>
                                <button onClick={() => handleOpenModal(item, 'view')} className="hover:underline text-primary">
                                    {item.nombreEquipo}
                                </button>
                              </TableCell>
                              <TableCell>{item.tipo}</TableCell>
                              <TableCell className="font-mono text-xs">{item.serial}</TableCell>
                              <TableCell><Badge variant="outline" className={cn(statusColors[item.estado || ''] || 'bg-gray-100')}>{item.estado}</Badge></TableCell>
                               <TableCell>{item.regional}</TableCell>
                              <TableCell className="text-right">
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><span className="sr-only">Abrir menú</span><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => handleOpenModal(item, 'edit')}><Pencil className="mr-2 h-4 w-4" /> Editar</DropdownMenuItem>
                                    <DropdownMenuItem asChild>
                                        <Link href={`/crear-acta?cedula=${item.cedula}`}>
                                            <Wrench className="mr-2 h-4 w-4"/> Crear Acta de Mant.
                                        </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setItemToDelete(item)} className="text-destructive focus:text-destructive"><Trash2 className="mr-2 h-4 w-4" /> Eliminar</DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                            </TableRow>
                            {expandedRows.has(item.id) && (
                                <TableRow className="bg-muted/50 hover:bg-muted/50">
                                    <TableCell colSpan={8} className="p-0">
                                        <div className="p-4 pl-14">
                                            <h4 className="font-semibold text-sm mb-2">Dispositivos Adicionales</h4>
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Tipo</TableHead>
                                                        <TableHead>Marca</TableHead>
                                                        <TableHead>Modelo</TableHead>
                                                        <TableHead>Serial</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {item.dispositivosAdicionales?.map((p, i) => (
                                                        <TableRow key={i}>
                                                            <TableCell>{p.tipo}</TableCell>
                                                            <TableCell>{p.marca}</TableCell>
                                                            <TableCell>{p.modelo}</TableCell>
                                                            <TableCell className="font-mono text-xs">{p.serial}</TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            )}
                           </React.Fragment>
                          ))
                        ) : (
                          <TableRow><TableCell colSpan={8} className="text-center h-24 text-muted-foreground">No hay equipos que coincidan con los filtros.</TableCell></TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
            </TabsContent>
            <TabsContent value="cronograma" className="mt-4">
                <CronogramaComponent />
            </TabsContent>
        </Tabs>
      </div>

      <AlertDialog open={!!itemToDelete} onOpenChange={(open) => !open && setItemToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>¿Estás seguro de eliminar este registro?</AlertDialogTitle><AlertDialogDescription>Esta acción no se puede deshacer. Se eliminará permanentemente el equipo <strong>{itemToDelete?.nombreEquipo} ({itemToDelete?.serial})</strong>.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel><AlertDialogAction onClick={handleDelete} disabled={isDeleting} className="bg-destructive hover:bg-destructive/90">{isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Eliminar</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-4xl">
            <DialogHeader>
                <DialogTitle>
                    {modalMode === 'add' && 'Agregar Nuevo Equipo'}
                    {modalMode === 'edit' && 'Editar Equipo'}
                    {modalMode === 'view' && 'Detalles del Equipo'}
                </DialogTitle>
                <DialogDescription>
                    {modalMode === 'add' && 'Completa la información del activo tecnológico.'}
                    {modalMode === 'edit' && 'Modifica la información del activo tecnológico.'}
                    {modalMode === 'view' && 'Visualiza la información del activo.'}
                </DialogDescription>
            </DialogHeader>
            <div className="max-h-[80vh] overflow-y-auto p-1 pr-4">
                <InventarioForm 
                  initialData={editingItem || undefined} 
                  onSuccess={handleFormSuccess} 
                  readOnly={modalMode === 'view'}
                />
            </div>
            {modalMode === 'view' && (
                <DialogFooter>
                    <Button onClick={() => setModalMode('edit')}>
                        <Pencil className="mr-2 h-4 w-4" /> Editar
                    </Button>
                </DialogFooter>
            )}
        </DialogContent>
      </Dialog>
      
       <Dialog open={isImporting} onOpenChange={setIsImporting}>
          <DialogContent onInteractOutside={(e) => e.preventDefault()} hideCloseButton={true}><DialogHeader><DialogTitle>Importando Equipos</DialogTitle><DialogDescription>Cargando <span className="font-semibold text-primary">{importFileName}</span>... por favor espere.</DialogDescription></DialogHeader><div className="space-y-2 py-4"><Progress value={importProgress} className="w-full" /><p className="text-sm text-muted-foreground text-center">{Math.round(importProgress)}%</p></div></DialogContent>
      </Dialog>
    </>
  );
}

export default InventarioPageComponent;

```
  </change>
  <change>
    <file>/src/app/crear-acta/page.tsx</file>
    <content><![CDATA[
"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { ActaForm } from '@/components/acta-form';
import { type ActaData, hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, ComponentesEnum, sanitizeTaskKey } from '@/lib/schema';
import { saveActa, findInventarioByCedula } from '@/lib/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter, useSearchParams } from 'next/navigation';
import { auth } from '@/lib/firebase';
import type { User } from 'firebase/auth';
import CreateActaLoading from './loading';
import type { InventarioEquipoData } from '@/lib/schema';

function CreateActaPageContent() {
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [isLoading, setIsLoading] = useState(false);
  const [isDataLoading, setIsDataLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [initialData, setInitialData] = useState<Partial<ActaData> | null>(null);

  useEffect(() => {
    const cedulaParam = searchParams.get('cedula');

    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      setCurrentUser(user);

      let dataForForm: Partial<ActaData> = {};

      if (cedulaParam) {
        dataForForm.cedula = cedulaParam;
        
        const mainInventoryItem = await findInventarioByCedula(cedulaParam);
        
        if (mainInventoryItem) {
            toast({
                title: "Equipo Encontrado en Inventario",
                description: `Cargando datos para el equipo de ${mainInventoryItem.usuarioAsignado}.`,
            });
            
            const allEquipos = [{
                tipo: mainInventoryItem.tipo as any,
                modelo: mainInventoryItem.modelo || '',
                serial: mainInventoryItem.serial || '',
                placa: mainInventoryItem.placa || '',
            }];

            if (mainInventoryItem.dispositivosAdicionales && mainInventoryItem.dispositivosAdicionales.length > 0) {
                mainInventoryItem.dispositivosAdicionales.forEach(p => {
                    allEquipos.push({
                        tipo: p.tipo as any,
                        modelo: p.modelo || '',
                        serial: p.serial || '',
                        placa: p.placa || '',
                    });
                });
            }

            const prefilledHardwareTasks = Object.fromEntries(hardwareSoftwareTasksList.map(task => [sanitizeTaskKey(task), { aplica: true, noAplica: false }]));
            const prefilledConectividadTasks = Object.fromEntries(conectividadTasksList.map(task => [sanitizeTaskKey(task), { aplica: true, noAplica: false }]));
            const prefilledCapacitacionTasks = Object.fromEntries(capacitacionTasksList.map(task => [sanitizeTaskKey(task), { aplica: true, noAplica: false }]));
            const prefilledEvidenciasTasks = Object.fromEntries(evidenciasTasksList.map(task => [sanitizeTaskKey(task), { aplica: true, noAplica: false }]));
            const prefilledComponentes = Object.fromEntries(ComponentesEnum.map(comp => [comp, true]));


            dataForForm = {
                ...dataForForm,
                nombreUsuario: mainInventoryItem.usuarioAsignado,
                cargo: mainInventoryItem.cargo,
                sede: mainInventoryItem.ubicacion,
                regional: mainInventoryItem.regional,
                tel: user?.phoneNumber || '',
                equipos: allEquipos,
                componentes: prefilledComponentes,
                hardwareSoftwareTasks: prefilledHardwareTasks,
                conectividadTasks: prefilledConectividadTasks,
                capacitacionTasks: prefilledCapacitacionTasks,
                evidenciasTasks: prefilledEvidenciasTasks,
                firmaRecibiNombre: mainInventoryItem.usuarioAsignado,
                firmaEntregaNombre: user?.displayName || '',
            };
        } else {
             toast({
                title: "Equipo no encontrado",
                description: "No se encontró un equipo principal para esta cédula en el inventario. Cargando formulario vacío.",
                variant: "default"
            });
        }
      }
      
      setInitialData(dataForForm);
      setIsDataLoading(false);
    });

    return () => unsubscribe();
  }, [searchParams, toast]);

  const handleSubmit = async (data: ActaData) => {
    if (!auth.currentUser) {
      toast({
        title: "Error de Autenticación",
        description: "No estás autenticado o tu sesión ha expirado.",
        variant: "destructive",
      });
      return;
    }
    
    setIsLoading(true);
    const result = await saveActa(data);
    setIsLoading(false);

    if (result.id) {
      toast({
        title: "Acta Guardada",
        description: `El acta ha sido guardada con consecutivo: ${result.consecutivoPlaceholder || 'N/A'}`,
      });
      router.push(`/actas/${result.id}`);
    } else {
      toast({
        title: "Error al Guardar",
        description: result.error || "No se pudo guardar el acta.",
        variant: "destructive",
      });
      if (result.issues) { console.error("Validation Issues:", result.issues); }
      if (result.error) { console.error("Detailed error from saveActa:", result.error); }
    }
  };

  if (isDataLoading) {
    return <CreateActaLoading />;
  }

  return (
    <div className="space-y-6">
      <header className="bg-[#003366] text-white p-4 rounded-lg shadow-md -mt-4">
        <h1 className="text-2xl font-bold">Nueva Acta de Mantenimiento</h1>
        <p className="text-sm text-gray-300">Dirección Tecnología de la Información</p>
      </header>
      <ActaForm 
        onSubmit={handleSubmit} 
        isLoading={isLoading} 
        userNameForSignature={currentUser?.displayName || ''} 
        initialData={initialData || undefined}
      />
    </div>
  );
}

export default function CreateActaPage() {
  return (
    <Suspense fallback={<CreateActaLoading />}>
      <CreateActaPageContent />
    </Suspense>
  );
}
