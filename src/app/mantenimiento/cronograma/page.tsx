
"use client";

import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getInventarioEquipos, saveMantenimientosBatch, getMantenimientosProgramados } from '@/app/actions';
import { type MantenimientoProgramadoData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { PlusCircle, Loader2, Check } from 'lucide-react';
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

  const handleAddTask = async () => {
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
    const data: Record<string, Record<string, number[]>> = {};

    allScheduledTasks.forEach(task => {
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
  }, [allScheduledTasks]);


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
