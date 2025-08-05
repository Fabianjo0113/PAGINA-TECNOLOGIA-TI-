
"use client";

import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getInventarioEquipos, saveMantenimientosBatch } from '@/app/actions';
import { type MantenimientoProgramadoData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { PlusCircle, Save, Trash2 } from 'lucide-react';
import { DatePicker } from '@/components/ui/date-picker';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export default function MantenimientoCronogramaPage() {
  const [municipios, setMunicipios] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [selectedMunicipio, setSelectedMunicipio] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [scheduledTasks, setScheduledTasks] = useState<Omit<MantenimientoProgramadoData, 'id' | 'createdAt'>[]>([]);

  const { toast } = useToast();

  useEffect(() => {
    async function fetchMunicipios() {
        setLoading(true);
        const inventario = await getInventarioEquipos();
        const uniqueMunicipios = [...new Set(inventario.map(item => item.ubicacion).filter(Boolean) as string[])];
        setMunicipios(uniqueMunicipios.sort());
        if (uniqueMunicipios.length > 0) {
            setSelectedMunicipio(uniqueMunicipios[0]);
        }
        setLoading(false);
    }
    fetchMunicipios();
  }, []);

  const handleAddTask = () => {
    if (!selectedMunicipio || !selectedDate) {
        toast({
            title: "Datos incompletos",
            description: "Por favor, selecciona un municipio y una fecha.",
            variant: "destructive",
        });
        return;
    }
    
    const newTask: Omit<MantenimientoProgramadoData, 'id' | 'createdAt'> = {
        title: `Mantenimiento en ${selectedMunicipio}`,
        date: selectedDate,
        municipio: selectedMunicipio,
        observaciones: 'Pendiente', // Default value
    };

    setScheduledTasks(prevTasks => [...prevTasks, newTask]);
     toast({
        title: "Tarea Agregada",
        description: `Mantenimiento para ${selectedMunicipio} el ${format(selectedDate, "PPP", { locale: es })} listo para guardar.`,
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
    } else {
        toast({
            title: "Error al Guardar",
            description: result.error || "No se pudo guardar el cronograma.",
            variant: "destructive",
        });
    }
  };
  
  return (
    <div className="w-full space-y-4">
        <Card>
            <CardHeader>
                <CardTitle>Programar Mantenimientos</CardTitle>
                <CardDescription>Selecciona un municipio y una fecha para agregar una nueva tarea de mantenimiento al cronograma mensual.</CardDescription>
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
                    <label className="text-sm font-medium">Fecha</label>
                    <DatePicker date={selectedDate} setDate={setSelectedDate} />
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
    </div>
  );
}
