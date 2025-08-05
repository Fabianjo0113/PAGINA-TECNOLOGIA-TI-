
"use client";

import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getInventarioEquipos, saveMantenimientosBatch, getMantenimientosProgramados } from '@/app/actions';
import { type MantenimientoProgramadoData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { PlusCircle, Save, Trash2, Check } from 'lucide-react';
import { DatePicker } from '@/components/ui/date-picker';
import { useToast } from '@/hooks/use-toast';
import { format, eachDayOfInterval } from 'date-fns';
import { es } from 'date-fns/locale';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const meses = ["ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"];

const renderDaysHeader = (daysInMonth: number) => {
    const headers = [];
    for (let i = 1; i <= daysInMonth; i++) {
        headers.push(<TableHead key={i} className="border border-slate-300 text-center text-xs p-1">{i}</TableHead>);
    }
    return headers;
};

const renderDaysCells = (daysInMonth: number, scheduledDays: number[]) => {
    const cells = [];
    for (let i = 1; i <= daysInMonth; i++) {
        cells.push(
            <TableCell key={i} className="border border-slate-300 text-center text-xs p-1">
                {scheduledDays.includes(i) ? <Check className="h-4 w-4 mx-auto text-green-500" /> : ''}
            </TableCell>
        );
    }
    return cells;
};


export default function MantenimientoCronogramaPage() {
  const [municipios, setMunicipios] = useState<string[]>([]);
  const [allScheduledTasks, setAllScheduledTasks] = useState<(MantenimientoProgramadoData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [selectedMunicipio, setSelectedMunicipio] = useState<string>('');
  const [startDate, setStartDate] = useState<Date | undefined>(new Date());
  const [endDate, setEndDate] = useState<Date | undefined>(new Date());
  const [scheduledTasks, setScheduledTasks] = useState<Omit<MantenimientoProgramadoData, 'id' | 'createdAt'>[]>([]);

  const { toast } = useToast();
  
  const currentMonthName = useMemo(() => meses[new Date().getMonth()], []);


  const fetchData = async () => {
    setLoading(true);
    const [inventario, scheduled] = await Promise.all([
      getInventarioEquipos(),
      getMantenimientosProgramados()
    ]);
    const uniqueMunicipios = [...new Set(inventario.map(item => item.ubicacion).filter(Boolean) as string[])];
    setMunicipios(uniqueMunicipios.sort());
    if (uniqueMunicipios.length > 0) {
        setSelectedMunicipio(uniqueMunicipios[0]);
    }
    setAllScheduledTasks(scheduled);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddTask = () => {
    if (!selectedMunicipio || !startDate) {
        toast({
            title: "Datos incompletos",
            description: "Por favor, selecciona un municipio y una fecha de inicio.",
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
        observaciones: 'Pendiente',
    }));

    setScheduledTasks(prevTasks => [...prevTasks, ...newTasks]);
     toast({
        title: "Tareas Agregadas",
        description: `${newTasks.length} tarea(s) para ${selectedMunicipio} han sido agregadas a la lista para guardar.`,
    });
  };
  
  const handleRemoveTask = (index: number) => {
    setScheduledTasks(prevTasks => prevTasks.filter((_, i) => i !== index));
  };

  const handleSaveSchedule = async () => {
    if (scheduledTasks.length === 0) {
        toast({
            title: "No hay tareas",
            description: "Agrega al menos una tarea antes de guardar.",
            variant: "destructive",
        });
        return;
    }
    
    setIsSaving(true);
    const result = await saveMantenimientosBatch(scheduledTasks);
    setIsSaving(false);

    if (result.success) {
        toast({
            title: "Cronograma Guardado",
            description: `${result.count} tareas de mantenimiento han sido guardadas exitosamente.`,
        });
        setScheduledTasks([]);
        fetchData(); // Refresh data after saving
    } else {
        toast({
            title: "Error al Guardar",
            description: result.error || "No se pudo guardar el cronograma.",
            variant: "destructive",
        });
    }
  };
  
  const tasksByMonthAndMunicipio = useMemo(() => {
    const data: Record<string, Record<string, number[]>> = {};

    const allTasks = [...allScheduledTasks, ...scheduledTasks];

    allTasks.forEach(task => {
        const monthName = meses[new Date(task.date).getMonth()];
        const municipioName = task.municipio || 'Sin Municipio';
        const dayOfMonth = new Date(task.date).getDate();

        if (!data[monthName]) {
            data[monthName] = {};
        }
        if (!data[monthName][municipioName]) {
            data[monthName][municipioName] = [];
        }
        if (!data[monthName][municipioName].includes(dayOfMonth)) {
          data[monthName][municipioName].push(dayOfMonth);
        }
    });
    return data;
  }, [allScheduledTasks, scheduledTasks]);


  return (
    <div className="w-full space-y-4">
        <Card>
            <CardHeader>
                <CardTitle>Programar Mantenimientos</CardTitle>
                <CardDescription>Selecciona un municipio y un rango de fechas para agregar nuevas tareas de mantenimiento.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col sm:flex-row items-end gap-4">
                 <div className="grid w-full sm:w-auto sm:flex-1 gap-1.5">
                    <label className="text-sm font-medium">Municipio</label>
                    <Select value={selectedMunicipio} onValueChange={setSelectedMunicipio} disabled={loading}>
                        <SelectTrigger>
                            <SelectValue placeholder={loading ? "Cargando..." : "Seleccionar municipio"} />
                        </SelectTrigger>
                        <SelectContent>
                            {municipios.map(municipio => (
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
                <Button onClick={handleAddTask} className="w-full sm:w-auto">
                    <PlusCircle className="mr-2 h-4 w-4" /> Agregar Tarea
                </Button>
            </CardContent>
        </Card>
        
        {scheduledTasks.length > 0 && (
            <Card>
                <CardHeader>
                    <CardTitle>Mantenimientos a Guardar</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Municipio</TableHead>
                                <TableHead>Fecha Programada</TableHead>
                                <TableHead>Observaciones</TableHead>
                                <TableHead className="text-right">Acción</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {scheduledTasks.map((task, index) => (
                                <TableRow key={index}>
                                    <TableCell>{task.municipio}</TableCell>
                                    <TableCell>{format(task.date, "PPP", { locale: es })}</TableCell>
                                    <TableCell>{task.observaciones}</TableCell>
                                    <TableCell className="text-right">
                                        <Button variant="ghost" size="icon" onClick={() => handleRemoveTask(index)}>
                                            <Trash2 className="h-4 w-4 text-destructive" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                    <div className="mt-4 flex justify-end">
                        <Button onClick={handleSaveSchedule} disabled={isSaving}>
                            <Save className="mr-2 h-4 w-4"/>
                            {isSaving ? "Guardando..." : "Guardar Cronograma Mensual"}
                        </Button>
                    </div>
                </CardContent>
            </Card>
        )}

        <Card>
            <CardHeader>
                 <CardTitle>Vista de Cronograma Mensual</CardTitle>
                 <CardDescription>Visualización de los mantenimientos programados para cada mes.</CardDescription>
            </CardHeader>
            <CardContent>
                 <Tabs defaultValue={currentMonthName} className="w-full">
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
                                            <TableHead className="border border-slate-300 text-center font-bold text-xs p-1">MUNICIPIO</TableHead>
                                            {renderDaysHeader(new Date(2024, mesIndex + 1, 0).getDate())}
                                            <TableHead className="border border-slate-300 text-center font-bold text-xs p-1">ESTADO</TableHead>
                                            <TableHead className="border border-slate-300 text-center font-bold text-xs p-1">OBSERVACIONES</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {Object.keys(tasksByMonthAndMunicipio[mes] || {}).sort().map((municipio) => (
                                            <TableRow key={municipio}>
                                                <TableCell className="border border-slate-300 text-xs p-1 font-semibold">{municipio}</TableCell>
                                                {renderDaysCells(new Date(2024, mesIndex + 1, 0).getDate(), tasksByMonthAndMunicipio[mes]?.[municipio] || [])}
                                                <TableCell className="border border-slate-300 text-center text-xs p-1"></TableCell>
                                                <TableCell className="border border-slate-300 text-center text-xs p-1"></TableCell>
                                            </TableRow>
                                        ))}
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
