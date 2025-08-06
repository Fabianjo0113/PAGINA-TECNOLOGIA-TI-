
"use client";

import { useState, useMemo, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getInventarioEquipos, saveMantenimientosBatch, getMantenimientosProgramados, updateMantenimientoStatus, updateMantenimientoObservaciones } from '@/app/actions';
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


const meses = ["ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"];

const renderDaysHeader = (daysInMonth: number) => {
    const headers = [];
    for (let i = 1; i <= daysInMonth; i++) {
        headers.push(<TableHead key={i} className="border border-slate-300 text-center text-xs p-1">{i}</TableHead>);
    }
    return headers;
};

const renderDaysCells = (daysInMonth: number, scheduledDays: { day: number; info: { color: string; initials: string; name: string } }[]) => {
    const cells = [];
    for (let i = 1; i <= daysInMonth; i++) {
        const scheduledInfo = scheduledDays.find(s => s.day === i)?.info;
        cells.push(
            <TableCell key={i} className="border border-slate-300 text-center text-xs p-0.5">
                {scheduledInfo ? (
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <div className={cn("w-full h-full rounded-sm flex items-center justify-center text-white font-bold text-[10px]", scheduledInfo.color)}>
                                    {scheduledInfo.initials}
                                </div>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>{scheduledInfo.name}</p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                ) : null}
            </TableCell>
        );
    }
    return cells;
};

const statusOptions: MantenimientoProgramadoData['status'][] = ["Pendiente", "Realizado", "Cancelado", "Reprogramado"];
const statusColors: Record<MantenimientoProgramadoData['status'], string> = {
  Pendiente: 'bg-yellow-100 text-yellow-800',
  Realizado: 'bg-green-100 text-green-800',
  Cancelado: 'bg-red-100 text-red-800',
  Reprogramado: 'bg-blue-100 text-blue-800',
};

const rowStatusColors: Record<MantenimientoProgramadoData['status'], string> = {
  Pendiente: 'bg-yellow-50 hover:bg-yellow-100/80',
  Realizado: 'bg-green-50 hover:bg-green-100/80',
  Cancelado: 'bg-red-50 hover:bg-red-100/80',
  Reprogramado: 'bg-blue-50 hover:bg-blue-100/80',
};


export default function MantenimientoCronogramaPage() {
  const [allMunicipios, setAllMunicipios] = useState<string[]>([]);
  const [allScheduledTasks, setAllScheduledTasks] = useState<(MantenimientoProgramadoData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [selectedRegional, setSelectedRegional] = useState<string>('');
  const [selectedMunicipio, setSelectedMunicipio] = useState<string>('');
  const [startDate, setStartDate] = useState<Date | undefined>(new Date());
  const [endDate, setEndDate] = useState<Date | undefined>(new Date());
  const [activeMonth, setActiveMonth] = useState(meses[new Date().getMonth()]);
  
  // State for observation editing
  const [observationChanges, setObservationChanges] = useState<Record<string, string>>({});
  const [debounceTimeout, setDebounceTimeout] = useState<NodeJS.Timeout | null>(null);


  const { toast } = useToast();
  
  const currentMonthName = useMemo(() => meses[new Date().getMonth()], []);

  const fetchData = async () => {
    setLoading(true);
    const [inventario, scheduled] = await Promise.all([
      getInventarioEquipos(),
      getMantenimientosProgramados()
    ]);
    const uniqueMunicipios = [...new Set(inventario.map(item => item.ubicacion).filter(Boolean) as string[])];
    setAllMunicipios(uniqueMunicipios.sort());
    setAllScheduledTasks(scheduled);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);
  
  const handleStatusUpdate = async (taskId: string, newStatus: MantenimientoProgramadoData['status']) => {
    const originalTask = allScheduledTasks.find(t => t.id === taskId);
    if (!originalTask || originalTask.status === newStatus) return;

    // Optimistically update UI
    setAllScheduledTasks(prevTasks =>
      prevTasks.map(task =>
        task.id === taskId ? { ...task, status: newStatus } : task
      )
    );

    const result = await updateMantenimientoStatus(taskId, newStatus);

    if (result.success) {
      toast({
        title: "Estado Actualizado",
        description: `La tarea ha sido marcada como ${newStatus}.`
      });
    } else {
      // Revert optimistic update on failure
      setAllScheduledTasks(prevTasks =>
        prevTasks.map(task =>
          task.id === taskId ? { ...task, status: originalTask.status } : task
        )
      );
      toast({
        title: "Error al Actualizar",
        description: result.error || "No se pudo actualizar el estado de la tarea.",
        variant: "destructive",
      });
    }
  };

  const handleObservationChange = (taskId: string, value: string) => {
    setObservationChanges(prev => ({ ...prev, [taskId]: value }));

    if (debounceTimeout) {
      clearTimeout(debounceTimeout);
    }
    
    const newTimeout = setTimeout(async () => {
        const result = await updateMantenimientoObservaciones(taskId, value);
        if (result.success) {
            toast({ title: "Observación guardada" });
            // Optionally re-fetch data to be perfectly in sync
            // fetchData(); 
        } else {
            toast({ title: "Error al guardar", description: result.error, variant: 'destructive' });
        }
    }, 1500); // 1.5-second debounce

    setDebounceTimeout(newTimeout);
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
        await fetchData(); // Refresh data from database
    } else {
        toast({
            title: "Error al Guardar",
            description: result.error || "No se pudo guardar el cronograma.",
            variant: "destructive",
        });
    }
  };
  
  const tasksByMonthAndMunicipio = useMemo(() => {
    const data: Record<string, Record<string, { days: { day: number; info: { color: string; initials: string; name: string }; id: string }[]; status: MantenimientoProgramadoData['status']; observaciones: string; firstTaskId: string }>> = {};
    
    allScheduledTasks.forEach(task => {
        const monthName = meses[new Date(task.date).getMonth()];
        const municipioName = task.municipio || 'Sin Municipio';
        const dayOfMonth = new Date(task.date).getDate();
        const regionalInfo = getRegionalInfoByMunicipio(municipioName);

        if (!data[monthName]) {
            data[monthName] = {};
        }
        if (!data[monthName][municipioName]) {
            data[monthName][municipioName] = { days: [], status: task.status, observaciones: task.observaciones || '', firstTaskId: task.id || '' };
        }
        
        data[monthName][municipioName].days.push({ day: dayOfMonth, info: regionalInfo, id: task.id || 'N/A' });
    });

    return data;
  }, [allScheduledTasks]);
  
  const availableMunicipiosForRegional = useMemo(() => {
    if (!selectedRegional) return [];

    return allMunicipios.filter(municipio => {
      const regionalInfo = getRegionalInfoByMunicipio(municipio);
      const scheduledInActiveMonth = tasksByMonthAndMunicipio[activeMonth]?.[municipio];
      
      const regionMatch = regionalInfo.name.toUpperCase().includes(selectedRegional.toUpperCase());
      
      // Special check for Bolivar subregions
      if (selectedRegional.toUpperCase() === 'BOLÍVAR' && regionalInfo.name.toUpperCase().startsWith('BOLÍVAR')) {
          return !scheduledInActiveMonth;
      }
      
      return regionMatch && !scheduledInActiveMonth;
    });
  }, [selectedRegional, allMunicipios, activeMonth, tasksByMonthAndMunicipio]);
  
  useEffect(() => {
    // Reset municipio when regional changes
    setSelectedMunicipio('');
  }, [selectedRegional]);

  return (
    <div className="w-full space-y-4">
        <Card>
            <CardHeader>
                <CardTitle>Programar Mantenimientos</CardTitle>
                <CardDescription>Selecciona una regional, un municipio y un rango de fechas para agregar nuevas tareas de mantenimiento.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col sm:flex-row items-end gap-4">
                 <div className="grid w-full sm:w-auto sm:flex-1 gap-1.5">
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
                 <div className="grid w-full sm:w-auto sm:flex-1 gap-1.5">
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
                 <div className="grid w-full sm:w-auto gap-1.5">
                    <label className="text-sm font-medium">Fecha de Inicio</label>
                    <DatePicker date={startDate} setDate={setStartDate} />
                 </div>
                 <div className="grid w-full sm:w-auto gap-1.5">
                    <label className="text-sm font-medium">Fecha de Salida</label>
                    <DatePicker date={endDate} setDate={setEndDate} />
                 </div>
                <Button onClick={handleAddTask} className="w-full sm:w-auto" disabled={isSaving}>
                    {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PlusCircle className="mr-2 h-4 w-4" />}
                    {isSaving ? 'Agregando...' : 'Agregar Tarea'}
                </Button>
            </CardContent>
        </Card>

        <Card>
            <CardHeader>
                 <CardTitle>Vista de Cronograma Mensual</CardTitle>
                 <CardDescription>Visualización de los mantenimientos programados para cada mes.</CardDescription>
            </CardHeader>
            <CardContent>
                 <Tabs defaultValue={currentMonthName} onValueChange={setActiveMonth} className="w-full">
                    <TabsList className="grid w-full grid-cols-6 md:grid-cols-12">
                        {meses.map(mes => (
                            <TabsTrigger key={mes} value={mes} className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">{mes.substring(0,3)}</TabsTrigger>
                        ))}
                    </TabsList>
                    {meses.map((mes, mesIndex) => (
                        <TabsContent key={mes} value={mes}>
                             <div className="overflow-x-auto">
                                <Table className="border border-collapse mt-4">
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="border border-slate-300 text-center font-bold text-xs p-1">Item</TableHead>
                                            <TableHead className="border border-slate-300 text-center font-bold text-xs p-1">MUNICIPIO</TableHead>
                                            {renderDaysHeader(new Date(2024, mesIndex + 1, 0).getDate())}
                                            <TableHead className="border border-slate-300 text-center font-bold text-xs p-1">ESTADO</TableHead>
                                            <TableHead className="border border-slate-300 text-center font-bold text-xs p-1">OBSERVACIONES</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {Object.keys(tasksByMonthAndMunicipio[mes] || {}).sort().map((municipio, index) => {
                                            const taskGroup = tasksByMonthAndMunicipio[mes][municipio];
                                            return (
                                                <TableRow key={municipio} className={cn(rowStatusColors[taskGroup.status])}>
                                                    <TableCell className="border border-slate-300 text-xs p-1 font-semibold text-center">{index + 1}</TableCell>
                                                    <TableCell className="border border-slate-300 text-xs p-1 font-semibold">{municipio}</TableCell>
                                                    {renderDaysCells(new Date(2024, mesIndex + 1, 0).getDate(), taskGroup.days || [])}
                                                    <TableCell className="border border-slate-300 text-center text-xs p-1 min-w-[150px]">
                                                        <Select value={taskGroup.status} onValueChange={(newStatus) => handleStatusUpdate(taskGroup.firstTaskId, newStatus as MantenimientoProgramadoData['status'])}>
                                                            <SelectTrigger className={cn("h-7 text-xs", statusColors[taskGroup.status])}>
                                                                <SelectValue placeholder="Estado" />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {statusOptions.map(option => (
                                                                    <SelectItem key={option} value={option}>
                                                                        {option}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                    </TableCell>
                                                    <TableCell className="border border-slate-300 text-xs p-1 min-w-[200px]">
                                                      <Input
                                                          type="text"
                                                          defaultValue={taskGroup.observaciones}
                                                          onChange={(e) => handleObservationChange(taskGroup.firstTaskId, e.target.value)}
                                                          className="h-7 text-xs bg-transparent border-input focus-visible:ring-1 focus-visible:ring-ring"
                                                          placeholder="Añadir observación..."
                                                      />
                                                  </TableCell>
                                                </TableRow>
                                            )
                                        })}
                                        {Object.keys(tasksByMonthAndMunicipio[mes] || {}).length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={37} className="h-24 text-center text-muted-foreground">
                                                    No hay mantenimientos programados para {mes}.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </TabsContent>
                    ))}
                </Tabs>
            </CardContent>
        </Card>
    </div>
  );
}
