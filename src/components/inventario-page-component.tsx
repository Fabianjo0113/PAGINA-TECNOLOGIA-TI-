
"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { deleteInventarioEquipo, importInventarioEquipos, getMantenimientosProgramados, updateMantenimientoProgramado, saveMantenimientosBatch, deleteMultipleInventarioEquipos, findActas } from '@/lib/actions';
import type { InventarioEquipoData, MantenimientoProgramadoData, DispositivoAdicionalData, ActaData } from '@/lib/schema';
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
import { getColombianHolidays } from '@/lib/holidays';
import { useInventory, InventoryProvider } from '@/contexts/inventory-context';
import { Checkbox } from '@/components/ui/checkbox';
import { PageHeader } from './page-header';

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
                 <div className="grid w-full sm:w-auto flex-1 gap-1.5"><label className="text-sm font-medium">Fecha de Inicio</label><DatePicker date={startDate} setDate={setStartDate} isOpen={false} setIsOpen={() => {}} /></div>
                 <div className="grid w-full sm:w-auto flex-1 gap-1.5"><label className="text-sm font-medium">Fecha de Salida</label><DatePicker date={endDate} setDate={setEndDate} isOpen={false} setIsOpen={() => {}} /></div>
                <Button onClick={handleAddTask} className="w-full sm:w-auto" disabled={isSaving}>{isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PlusCircle className="mr-2 h-4 w-4" />}{isSaving ? 'Agregando...' : 'Agregar Tarea'}</Button>
            </CardContent>
        </Card>
        
        <div className="grid grid-cols-1 gap-6">
            <Card>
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
                                        <div className={cn("p-2 rounded-md text-white", regionalInfo.color)}>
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
        </div>
    </div>
    <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent>
            <DialogHeader><DialogTitle>Editar Mantenimiento Programado</DialogTitle><DialogDescription>Realiza cambios en la tarea seleccionada.</DialogDescription></DialogHeader>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(handleUpdateTask)} className="space-y-4 py-4">
                    <FormField control={form.control} name="title" render={({ field }) => (<FormItem><FormLabel>Título</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                     <FormField control={form.control} name="municipio" render={({ field }) => (<FormItem><FormLabel>Municipio</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                     <FormField control={form.control} name="date" render={({ field }) => (<FormItem className="flex flex-col"><FormLabel>Fecha</FormLabel><DatePicker date={new Date(field.value)} setDate={field.onChange} isOpen={false} setIsOpen={() => {}} /><FormMessage /></FormItem>)} />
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


interface InventarioPageComponentProps {
    categoryFilter?: string;
    pageTitle?: string;
    pageDescription?: string;
}

export function InventarioPageComponent({ categoryFilter, pageTitle, pageDescription }: InventarioPageComponentProps) {
  const { products: inventario, loading, refreshProducts } = useInventory();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRegional, setSelectedRegional] = useState('Todos');
  const [selectedArea, setSelectedArea] = useState('Todos');
  const [selectedUbicacion, setSelectedUbicacion] = useState('Todos');
  const [itemToDelete, setItemToDelete] = useState<(InventarioEquipoData & { id: string }) | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'view' | 'edit' | 'add'>('add');
  const [editingItem, setEditingItem] = useState<(InventarioEquipoData & { id: string; dispositivosAdicionales: any[] }) | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importFileName, setImportFileName] = useState("");

  const [maintenanceHistory, setMaintenanceHistory] = useState<ActaData[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const { toast } = useToast();

  const uniqueAreas = useMemo(() => {
    const areas = new Set(inventario.map(item => item.area).filter(Boolean));
    return ['Todos', ...Array.from(areas).sort()];
  }, [inventario]);

  const uniqueUbicaciones = useMemo(() => {
    const ubicaciones = new Set(inventario.map(item => item.ubicacion).filter(Boolean));
    return ['Todos', ...Array.from(ubicaciones).sort()];
  }, [inventario]);
  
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
    return inventario.filter(item => {
        const categoryMatch = !categoryFilter || item.category === categoryFilter;
        const searchTermMatch = !searchTerm.trim() ||
            item.usuarioAsignado?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.serial?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.nombreEquipo?.toLowerCase().includes(searchTerm.toLowerCase());
        
        const regionalMatch = selectedRegional === 'Todos' || item.regional === selectedRegional;
        const areaMatch = selectedArea === 'Todos' || item.area === selectedArea;
        const ubicacionMatch = selectedUbicacion === 'Todos' || item.ubicacion === selectedUbicacion;

        return categoryMatch && searchTermMatch && regionalMatch && areaMatch && ubicacionMatch;
    });
  }, [inventario, searchTerm, selectedRegional, selectedArea, selectedUbicacion, categoryFilter]);

  const handleDelete = async () => {
    if (!itemToDelete) return;
    setIsDeleting(true);
    const result = await deleteInventarioEquipo(itemToDelete.id!);
    if (result.success) {
      toast({ title: "Éxito", description: "El equipo ha sido eliminado del inventario." });
      refreshProducts();
      setSelectedRows(new Set());
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
    setIsDeleting(false);
    setItemToDelete(null);
  };
  
  const handleDeleteMultiple = async () => {
      setIsDeleting(true);
      const result = await deleteMultipleInventarioEquipos(Array.from(selectedRows));
       if (result.success) {
          toast({ title: "Éxito", description: `${result.deletedCount} equipos han sido eliminados.` });
          refreshProducts();
          setSelectedRows(new Set());
      } else {
          toast({ title: "Error", description: result.error, variant: "destructive" });
      }
      setIsDeleting(false);
      setItemToDelete(null);
  };

  const handleOpenModal = async (item: (InventarioEquipoData & { id: string }) | null, mode: 'view' | 'edit' | 'add') => {
    const itemWithExtras = item ? { ...item, dispositivosAdicionales: item.dispositivosAdicionales || [] } : null;
    setEditingItem(itemWithExtras);
    setModalMode(mode);
    setMaintenanceHistory([]);
    
    if (item && item.serial) {
      setLoadingHistory(true);
      const history = await findActas(item.serial);
      setMaintenanceHistory(history as ActaData[]);
      setLoadingHistory(false);
    }
    
    setIsModalOpen(true);
  };

  const handleFormSuccess = () => {
    setIsModalOpen(false);
    refreshProducts();
  };

  const handleExport = () => {
      const headers = [
        'Usuario', 'Cédula', 'regional', 'localizacion', 'area', 'name equipo', 'Tipo', 'manufacturer', 'modelo',
        'serial_no', 'placa', 'Estado', 'Fecha de Compra', 'Garantia', 'Memory', 'S.O', 'Processor Type', 'IP',
        'Monitor Modelo', 'Monitor Serial', 'Monitor Placa',
        'Impresora Modelo', 'Impresora Serial', 'Impresora Placa',
        'Escaner Modelo', 'Escáner placa', 'Escáner serial',
        'Teléfono IP', 'Teléfono IP Placa', 'Teléfono IP Serial',
        'Observaciones', 'Ultimo login', 'Last Boot Time', 'Last Scan Time', 'Install Date', 'NOTAS'
    ];

    const dataToExport = inventario.map(item => {
        const findDevice = (type: string): DispositivoAdicionalData | {} => {
            return item.dispositivosAdicionales?.find(d => d.tipo?.toLowerCase() === type.toLowerCase()) || {};
        };
        const monitor = findDevice('monitor');
        const impresora = findDevice('impresora');
        const escaner = findDevice('escaner');
        const telefono = findDevice('teléfono ip');
        
        return {
            'Usuario': item.usuarioAsignado || '',
            'Cédula': item.cedula || '',
            'regional': item.regional || '',
            'localizacion': item.ubicacion || '',
            'area': item.area || '',
            'name equipo': item.nombreEquipo || '',
            'Tipo': item.tipo || '',
            'manufacturer': item.marca || '',
            'modelo': item.modelo || '',
            'serial_no': item.serial || '',
            'placa': item.placa || '',
            'Estado': item.estado || '',
            'Fecha de Compra': item.fechaCompra ? format(new Date(item.fechaCompra), 'yyyy-MM-dd') : '',
            'Garantia': item.fechaGarantia ? format(new Date(item.fechaGarantia), 'yyyy-MM-dd') : '',
            'Memory': item.memoria || '',
            'S.O': item.sistemaOperativo || '',
            'Processor Type': item.processorType || '',
            'IP': item.ip || '',
            'Monitor Modelo': (monitor as DispositivoAdicionalData).modelo || '',
            'Monitor Serial': (monitor as DispositivoAdicionalData).serial || '',
            'Monitor Placa': (monitor as DispositivoAdicionalData).placa || '',
            'Impresora Modelo': (impresora as DispositivoAdicionalData).modelo || '',
            'Impresora Serial': (impresora as DispositivoAdicionalData).serial || '',
            'Impresora Placa': (impresora as DispositivoAdicionalData).placa || '',
            'Escaner Modelo': (escaner as DispositivoAdicionalData).modelo || '',
            'Escáner placa': (escaner as DispositivoAdicionalData).placa || '',
            'Escáner serial': (escaner as DispositivoAdicionalData).serial || '',
            'Teléfono IP': (telefono as DispositivoAdicionalData).modelo || '',
            'Teléfono IP Placa': (telefono as DispositivoAdicionalData).placa || '',
            'Teléfono IP Serial': (telefono as DispositivoAdicionalData).serial || '',
            'Observaciones': item.observaciones || '',
            'Ultimo login': item.ultimoLogin || '',
            'Last Boot Time': item.ultimoArranque || '',
            'Last Scan Time': item.ultimoEscaneo || '',
            'Install Date': item.fechaInstalacion || '',
            'NOTAS': item.notas || '',
        };
    });

    const csv = Papa.unparse({
        fields: headers,
        data: dataToExport
    }, {
        delimiter: ";",
        header: true,
    });

    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, 'inventario_general_ti.csv');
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
        delimiter: ";",
        complete: async (results) => {
            if (results.errors.length) {
                toast({ title: "Error de Importación", description: `Error al leer CSV: ${results.errors[0].message}`, variant: "destructive" });
                setIsImporting(false);
                return;
            }

            try {
                const dataToImport = results.data.map(row => {
                    const dispositivosAdicionales: DispositivoAdicionalData[] = [];
                    if (row['Monitor Serial']) dispositivosAdicionales.push({ tipo: 'Monitor', modelo: row['Monitor Modelo'], serial: row['Monitor Serial'], placa: row['Monitor Placa'] });
                    if (row['Impresora Serial']) dispositivosAdicionales.push({ tipo: 'Impresora', modelo: row['Impresora Modelo'], serial: row['Impresora Serial'], placa: row['Impresora Placa'] });
                    if (row['Escáner serial']) dispositivosAdicionales.push({ tipo: 'Escaner', modelo: row['Escaner Modelo'], serial: row['Escáner serial'], placa: row['Escáner placa'] });
                    if (row['Teléfono IP Serial']) dispositivosAdicionales.push({ tipo: 'Teléfono IP', modelo: row['Teléfono IP'], serial: row['Teléfono IP Serial'], placa: row['Teléfono IP Placa'] });

                    const record: InventarioEquipoData = {
                        usuarioAsignado: row['Usuario'],
                        cedula: row['Cédula'],
                        regional: row['regional'],
                        ubicacion: row['localizacion'],
                        area: row['area'],
                        nombreEquipo: row['name equipo'],
                        tipo: row['Tipo'],
                        marca: row['manufacturer'],
                        modelo: row['modelo'],
                        serial: row['serial_no'],
                        placa: row['placa'],
                        estado: row['Estado'],
                        fechaCompra: row['Fecha de Compra'] ? new Date(row['Fecha de Compra']) : undefined,
                        fechaGarantia: row['Garantia'] ? new Date(row['Garantia']) : undefined,
                        memoria: row['Memory'],
                        sistemaOperativo: row['S.O'],
                        processorType: row['Processor Type'],
                        ip: row['IP'],
                        dispositivosAdicionales,
                        observaciones: row['Observaciones'],
                        ultimoLogin: row['Ultimo login'],
                        ultimoArranque: row['Last Boot Time'],
                        ultimoEscaneo: row['Last Scan Time'],
                        fechaInstalacion: row['Install Date'],
                        notas: row['NOTAS'],
                    };
                    return record;
                });
                
                const BATCH_SIZE = 100;
                let createdCount = 0;
                let updatedCount = 0;

                for (let i = 0; i < dataToImport.length; i += BATCH_SIZE) {
                    const batchData = dataToImport.slice(i, i + BATCH_SIZE);
                    const result = await importInventarioEquipos(batchData);
                    
                    if (!result.success) {
                        throw new Error(result.error || `Error en el lote que comienza en la fila ${i + 2}.`);
                    }
                    
                    createdCount += result.createdCount || 0;
                    updatedCount += result.updatedCount || 0;
                    setImportProgress(((i + batchData.length) / dataToImport.length) * 100);
                }

                let description = '';
                if (createdCount > 0 && updatedCount > 0) {
                    description = `Se crearon ${createdCount} nuevos registros y se actualizaron ${updatedCount}.`;
                } else if (createdCount > 0) {
                    description = `${createdCount} nuevos registros fueron importados.`;
                } else if (updatedCount > 0) {
                    description = `${updatedCount} registros existentes fueron actualizados.`;
                } else {
                    description = 'No se realizaron cambios. Los datos pueden estar ya actualizados.';
                }
                toast({ title: "Importación Completa", description });
                refreshProducts();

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
  
    const regionOptions = useMemo(() => {
        const mainRegions = regions.filter(r => r.slug !== 'general' && !r.subRegions).map(r => ({ label: r.name, value: r.name }));
        const subRegions = regions.flatMap(r => r.subRegions ? r.subRegions.map(sub => ({ label: sub.name, value: sub.name })) : []);
        const allRegions = [...mainRegions, ...subRegions].sort((a, b) => a.label.localeCompare(b.label));
        return [{ label: "BOLÍVAR", value: "BOLÍVAR" }, { label: "CÓRDOBA", value: "CÓRDOBA" }, ...allRegions];
    }, []);

  const handleSelectAll = (checked: boolean | 'indeterminate') => {
    if (checked === true) {
        const allVisibleIds = new Set(filteredInventario.map(item => item.id!));
        setSelectedRows(allVisibleIds);
    } else {
        setSelectedRows(new Set());
    }
  };

  const handleRowSelect = (id: string, checked: boolean) => {
      setSelectedRows(prev => {
          const newSet = new Set(prev);
          if (checked) {
              newSet.add(id);
          } else {
              newSet.delete(id);
          }
          return newSet;
      });
  };

  const isAllVisibleSelected = filteredInventario.length > 0 && selectedRows.size === filteredInventario.length;


  return (
    <>
      <div className="flex flex-col h-full">
        <header className="sticky top-0 z-20 bg-background/95 backdrop-blur-sm pt-4 pb-2 space-y-4">
            <PageHeader 
                title={pageTitle || "Inventario General de TI"}
                description={pageDescription || "Gestiona todos los activos tecnológicos de la organización."}
            >
                <div className="flex items-center gap-2">
                    {selectedRows.size > 0 && (
                        <Button variant="destructive" onClick={() => setItemToDelete({ id: 'multiple', nombreEquipo: `${selectedRows.size} equipos` } as any)}>
                            <Trash2 className="mr-2 h-4 w-4" />
                            Eliminar ({selectedRows.size})
                        </Button>
                    )}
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
            </PageHeader>
        </header>

        <div className="flex-grow overflow-auto">
            <Tabs defaultValue="inventario">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="inventario">Inventario de Equipos</TabsTrigger>
                    <TabsTrigger value="cronograma">Cronograma de Mantenimiento</TabsTrigger>
                </TabsList>
                <TabsContent value="inventario" className="mt-0">
                    <Card className="border-t-0 rounded-t-none">
                        <CardHeader>
                            <CardTitle>Listado de Equipos ({filteredInventario.length})</CardTitle>
                            <div className="flex flex-col md:flex-row gap-2 justify-between md:items-end pt-2">
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 w-full">
                                    <div className="relative">
                                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input placeholder="Buscar..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-8" />
                                    </div>
                                    <Select value={selectedRegional} onValueChange={setSelectedRegional}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Todos">Todas las Regionales</SelectItem>{regionOptions.map(region => (<SelectItem key={region.value} value={region.value}>{region.label}</SelectItem>))}</SelectContent></Select>
                                    <Select value={selectedArea} onValueChange={setSelectedArea}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Todos">Todas las Áreas</SelectItem>{uniqueAreas.slice(1).map(area => (<SelectItem key={area} value={area}>{area}</SelectItem>))}</SelectContent></Select>
                                    <Select value={selectedUbicacion} onValueChange={setSelectedUbicacion}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Todos">Todas las Ubicaciones</SelectItem>{uniqueUbicaciones.slice(1).map(ubicacion => (<SelectItem key={ubicacion} value={ubicacion}>{ubicacion}</SelectItem>))}</SelectContent></Select>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="overflow-auto flex-grow">
                                <Table>
                                    <TableHeader className="sticky top-0 bg-background z-10">
                                    <TableRow>
                                    <TableHead className="w-12 px-4">
                                        <Checkbox 
                                        checked={isAllVisibleSelected} 
                                        onCheckedChange={handleSelectAll}
                                        aria-label="Seleccionar todo"
                                        />
                                    </TableHead>
                                    <TableHead className="w-8"></TableHead>
                                    <TableHead>Usuario Asignado</TableHead>
                                    <TableHead>Nombre del Equipo</TableHead>
                                    <TableHead>Tipo</TableHead>
                                    <TableHead>Serial</TableHead>
                                    <TableHead>Estado</TableHead>
                                    <TableHead>Regional</TableHead>
                                    <TableHead className="text-right sticky right-0 bg-card p-4">Acciones</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {loading ? (
                                    Array.from({ length: 5 }).map((_, i) => (
                                        <TableRow key={i}><TableCell colSpan={9}><div className="h-5 bg-gray-200 rounded animate-pulse"></div></TableCell></TableRow>
                                    ))
                                    ) : filteredInventario.length > 0 ? (
                                    filteredInventario.map((item) => (
                                    <React.Fragment key={item.id}>
                                        <TableRow data-state={selectedRows.has(item.id!) && "selected"}>
                                        <TableCell className="px-4">
                                        <Checkbox
                                            checked={selectedRows.has(item.id!)}
                                            onCheckedChange={(checked) => handleRowSelect(item.id!, !!checked)}
                                            aria-label={`Seleccionar fila ${item.nombreEquipo}`}
                                        />
                                        </TableCell>
                                        <TableCell>
                                            {(item.dispositivosAdicionales?.length || 0) > 0 && (
                                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => toggleRow(item.id!)}>
                                                <ChevronRight className={cn("h-4 w-4 transition-transform", expandedRows.has(item.id!) && "rotate-90")} />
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
                                        <TableCell className="text-right sticky right-0 bg-card p-2">
                                            <DropdownMenu>
                                            <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><span className="sr-only">Abrir menú</span><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem onClick={() => handleOpenModal(item, 'edit')}><Pencil className="mr-2 h-4 w-4" /> Editar</DropdownMenuItem>
                                                <DropdownMenuItem asChild>
                                                    <Link href={`/crear-acta?inventarioId=${item.id}`}>
                                                        <Wrench className="mr-2 h-4 w-4"/> Crear Acta de Mant.
                                                    </Link>
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => setItemToDelete(item)} className="text-destructive focus:text-destructive"><Trash2 className="mr-2 h-4 w-4" /> Eliminar</DropdownMenuItem>
                                            </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                        </TableRow>
                                        {expandedRows.has(item.id!) && (
                                            <TableRow className="bg-muted/50 hover:bg-muted/50">
                                                <TableCell colSpan={9} className="p-0">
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
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
                <TabsContent value="cronograma" className="mt-0">
                    <CronogramaComponent />
                </TabsContent>
            </Tabs>
      </div>

      <AlertDialog open={!!itemToDelete} onOpenChange={(open) => !open && setItemToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>¿Estás seguro de eliminar?</AlertDialogTitle>
          <AlertDialogDescription>
            {selectedRows.size > 1 
              ? `Esta acción no se puede deshacer. Se eliminarán permanentemente ${selectedRows.size} equipos.`
              : `Esta acción no se puede deshacer. Se eliminará permanentemente el equipo ${itemToDelete?.nombreEquipo} (${itemToDelete?.serial}).`
            }
          </AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={selectedRows.size > 1 ? handleDeleteMultiple : handleDelete} 
              disabled={isDeleting} 
              className="bg-destructive hover:bg-destructive/90"
            >
                {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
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
                 {modalMode !== 'add' && (
                    <Card className="mt-6">
                        <CardHeader>
                            <CardTitle>Historial de Mantenimiento</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {loadingHistory ? (
                                <Loader2 className="h-6 w-6 animate-spin" />
                            ) : maintenanceHistory.length > 0 ? (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Fecha</TableHead>
                                            <TableHead>Consecutivo</TableHead>
                                            <TableHead>Técnico</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {maintenanceHistory.map(acta => (
                                            <TableRow key={acta.id}>
                                                <TableCell>{acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento as string), 'dd/MM/yyyy') : 'N/A'}</TableCell>
                                                <TableCell>{acta.consecutivo}</TableCell>
                                                <TableCell>{acta.firmaEntregaNombre}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            ) : (
                                <p className="text-sm text-muted-foreground">No se encontraron mantenimientos para este equipo.</p>
                            )}
                        </CardContent>
                    </Card>
                )}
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
    </div>
    </>
  );
}
