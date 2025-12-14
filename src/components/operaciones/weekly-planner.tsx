
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { format, addMonths, subMonths, startOfWeek, endOfWeek, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, getDay, startOfToday, differenceInCalendarDays, addDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, PlusCircle, Calendar as CalendarIcon, Loader2, Edit, Trash2, X, FilePlus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MantenimientoProgramadoSchema, type MantenimientoProgramadoData, type InventarioEquipoData } from '@/lib/schema';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { DatePicker } from '@/components/ui/date-picker';
import { getMantenimientosProgramados, saveMantenimientoProgramado, updateMantenimientoProgramado, deleteMantenimientoProgramado, getUsers, saveMantenimientosBatch } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Combobox } from '../ui/combobox';
import { regionalData } from '@/lib/nomenclatura-data';
import { getColombianHolidays } from '@/lib/holidays';
import { Badge } from '../ui/badge';
import { ScrollArea } from '../ui/scroll-area';
import { type DateRange } from 'react-day-picker';
import { Label } from '../ui/label';
import { DateRangePicker } from '../ui/date-range-picker';
import { useInventory } from '@/contexts/inventory-context';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useRouter } from 'next/navigation';

const getTaskStatusColor = (status: MantenimientoProgramadoData['status']): string => {
    switch (status) {
        case 'Pendiente': return 'bg-yellow-500';
        case 'En Progreso': return 'bg-blue-500';
        case 'Realizado': return 'bg-green-500';
        case 'Cancelado': return 'bg-red-500';
        default: return 'bg-gray-400';
    }
};

const statusColors: { [key: string]: string } = {
  'Pendiente': 'bg-yellow-100 text-yellow-800 border-yellow-300',
  'En Progreso': 'bg-blue-100 text-blue-800 border-blue-300',
  'Realizado': 'bg-green-100 text-green-800 border-green-300',
  'Cancelado': 'bg-red-100 text-red-800 border-red-300',
};


const MaintenanceForm = ({ 
    task, 
    onSave, 
    onCancel,
    technicians,
    equipments
}: { 
    task?: Partial<MantenimientoProgramadoData>, 
    onSave: (data: MantenimientoProgramadoData) => void, 
    onCancel: () => void,
    technicians: { label: string; value: string }[],
    equipments: (InventarioEquipoData & { id: string })[]
}) => {
    const form = useForm<MantenimientoProgramadoData>({
        resolver: zodResolver(MantenimientoProgramadoSchema),
        defaultValues: {
            title: task?.title || '',
            startDate: task?.startDate ? new Date(task.startDate) : new Date(),
            endDate: task?.endDate ? new Date(task.endDate) : addDays(new Date(), 1),
            municipio: task?.municipio || '',
            equipmentIds: task?.equipmentIds || [],
            status: task?.status || 'Pendiente',
            observaciones: task?.observaciones || ''
        }
    });

    const municipioOptions = useMemo(() => {
      const uniqueMunicipios = [...new Set(regionalData.map(item => item.municipio.trim()))];
      return uniqueMunicipios.sort().map(m => ({ label: m, value: m }));
    }, []);

    const selectedMunicipio = form.watch('municipio');

    const equipmentOptions = useMemo(() => {
        if (!selectedMunicipio) return [];
        return equipments
            .filter(eq => eq.ubicacion?.toLowerCase() === selectedMunicipio.toLowerCase())
            .map(eq => ({ label: `${eq.nombreEquipo} (${eq.usuarioAsignado || 'Sin asignar'})`, value: eq.id }));
    }, [equipments, selectedMunicipio]);


    const handleSubmit = (data: MantenimientoProgramadoData) => {
        onSave(data);
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)}>
                <ScrollArea className="h-[60vh] p-1">
                    <div className="space-y-4 px-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">Información Básica</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <FormField control={form.control} name="title" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Título / Técnico Asignado</FormLabel>
                                        <Combobox
                                            options={technicians}
                                            value={field.value || ''}
                                            onChange={field.onChange}
                                            placeholder="Seleccionar técnico..."
                                        />
                                        <FormMessage />
                                    </FormItem>
                                )} />
                                <div className="grid grid-cols-2 gap-4">
                                    <FormField control={form.control} name="startDate" render={({ field }) => (
                                        <FormItem><FormLabel>Fecha Inicio</FormLabel><DatePicker date={field.value} setDate={field.onChange} /><FormMessage /></FormItem>
                                     )} />
                                     <FormField control={form.control} name="endDate" render={({ field }) => (
                                        <FormItem><FormLabel>Fecha Fin</FormLabel><DatePicker date={field.value} setDate={field.onChange} /><FormMessage /></FormItem>
                                     )} />
                                </div>
                                <FormField control={form.control} name="status" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Estado</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                                            <SelectContent>
                                                {['Pendiente', 'En Progreso', 'Realizado', 'Cancelado'].map(s => (
                                                    <SelectItem key={s} value={s}>{s}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}/>
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader>
                                <CardTitle className="text-base">Detalles de la Visita</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                               <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                                 <FormField control={form.control} name="municipio" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Municipio</FormLabel>
                                        <Combobox
                                            options={municipioOptions}
                                            value={field.value || ''}
                                            onChange={(value) => {
                                                field.onChange(value);
                                                form.setValue('equipmentIds', []); // Reset equipment on city change
                                            }}
                                            placeholder="Seleccionar municipio..."
                                        />
                                        <FormMessage />
                                    </FormItem>
                                 )} />
                                  <FormField
                                    control={form.control}
                                    name="equipmentIds"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Asignar Equipos</FormLabel>
                                            <div className="space-y-2">
                                                <Select onValueChange={(value) => {
                                                    if (value && !field.value?.includes(value)) {
                                                        field.onChange([...(field.value || []), value]);
                                                    }
                                                }} disabled={!selectedMunicipio}>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder={!selectedMunicipio ? "Seleccione municipio" : "Añadir equipo..."} />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <ScrollArea className="h-60">
                                                        {equipmentOptions.length > 0 ? equipmentOptions.map(option => (
                                                            <SelectItem key={option.value} value={option.value} disabled={field.value?.includes(option.value)}>
                                                                {option.label}
                                                            </SelectItem>
                                                        )) : <div className="p-2 text-center text-xs text-muted-foreground">No hay equipos para este municipio.</div>}
                                                        </ScrollArea>
                                                    </SelectContent>
                                                </Select>
                                                <div className="space-y-2 mt-2">
                                                    {field.value?.map(id => {
                                                        const equipment = equipments.find(e => e.id === id);
                                                        return (
                                                            <Badge key={id} variant="secondary" className="flex items-center justify-between">
                                                                <span className="truncate">{equipment?.nombreEquipo || id}</span>
                                                                <button type="button" onClick={() => field.onChange(field.value?.filter(v => v !== id))} className="ml-2 rounded-full hover:bg-muted-foreground/20">
                                                                    <X className="h-3 w-3"/>
                                                                </button>
                                                            </Badge>
                                                        )
                                                    })}
                                                </div>
                                            </div>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                 />
                               </div>
                            </CardContent>
                        </Card>
                        <FormField control={form.control} name="observaciones" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Observaciones</FormLabel>
                                <FormControl><Textarea {...field} value={field.value || ''} /></FormControl>
                                <FormMessage />
                            </FormItem>
                         )} />
                     </div>
                </ScrollArea>
                 <DialogFooter className="px-6 pt-4 border-t">
                    <Button type="button" variant="ghost" onClick={onCancel}>Cancelar</Button>
                    <Button type="submit">Guardar Tarea</Button>
                 </DialogFooter>
            </form>
        </Form>
    );
};

export function WeeklyPlanner() {
    const { products } = useInventory();
    const [currentDate, setCurrentDate] = useState(new Date());
    const [scheduledMaintenances, setScheduledMaintenances] = useState<MantenimientoProgramadoData[]>([]);
    const [loadingSchedule, setLoadingSchedule] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingTask, setEditingTask] = useState<MantenimientoProgramadoData | null>(null);
    const [technicians, setTechnicians] = useState<{ label: string; value: string }[]>([]);

    const [holidays, setHolidays] = useState<{ date: Date; name: string }[]>([]);
    const [selectedDate, setSelectedDate] = useState<Date>(new Date());
    const [selectedRegional, setSelectedRegional] = useState<string>('Todos');
    const [selectedMunicipio, setSelectedMunicipio] = useState<string>('Todos');
    const [dateRange, setDateRange] = useState<DateRange | undefined>({ from: new Date(), to: addDays(new Date(), 7) });
    const { toast } = useToast();
    const router = useRouter();

    const fetchTechnicians = async () => {
        const users = await getUsers();
        const techUsers = users.filter(u => u.role === 'tecnico' || u.role === 'admin');
        setTechnicians(techUsers.map(u => ({ label: u.displayName || u.email, value: u.displayName || u.email })));
    };

    const fetchScheduledMaintenances = useCallback(async () => {
        setLoadingSchedule(true);
        const data = await getMantenimientosProgramados();
        setScheduledMaintenances(data);
        setLoadingSchedule(false);
    }, []);

    useEffect(() => {
        fetchTechnicians();
        fetchScheduledMaintenances();
        setHolidays(getColombianHolidays(currentDate.getFullYear()));
    }, [currentDate, fetchScheduledMaintenances]);

    const handleSaveTask = async (data: MantenimientoProgramadoData) => {
        const result = editingTask
            ? await updateMantenimientoProgramado(editingTask.id!, data)
            : await saveMantenimientoProgramado(data);
        
        if (result.success && result.id) {
            toast({ title: `Tarea ${editingTask ? 'actualizada' : 'creada'}.`, description: 'Ahora puedes generar la solicitud de viáticos.' });
            setIsFormOpen(false);
            setEditingTask(null);
            fetchScheduledMaintenances();

            // Redirect to pre-fill viáticos form
            const params = new URLSearchParams();
            params.set('ambito', 'interregional'); // Assume interregional for maintenance
            params.set('aplicaHotel', 'true');
            params.set('aplicaAlimentacion', 'true');
            params.set('municipioDestino', data.municipio || '');
            if(data.startDate) params.set('fechaInicio', new Date(data.startDate).toISOString());
            if(data.endDate) params.set('fechaFin', new Date(data.endDate).toISOString());
            params.set('descripcion', data.observaciones || `Mantenimiento para: ${data.title}`);
            params.set('solicitante', data.title || ''); // Technician name
            router.push(`/financiera/viaticos?${params.toString()}`);

        } else {
            toast({ title: "Error", description: result.error, variant: "destructive" });
        }
    };
    
    const handleDeleteTask = async (id: string) => {
        const result = await deleteMantenimientoProgramado(id);
        if (result.success) {
            toast({ title: "Tarea Eliminada" });
            fetchScheduledMaintenances();
        } else {
            toast({ title: "Error", description: result.error, variant: "destructive" });
        }
    }

    const handleAddTask = async () => {
        if (!selectedRegional || !selectedMunicipio || !dateRange?.from || !dateRange.to) {
            toast({ title: "Datos incompletos", description: "Por favor, seleccione regional, municipio y un rango de fechas.", variant: "destructive" });
            return;
        }

        const mainDeviceTypes = ["LAPTOP", "ESCRITORIO", "TODO EN UNO"];
        const equipmentsToSchedule = products.filter(p => 
            (selectedRegional === 'Todos' || p.regional === selectedRegional) && 
            (selectedMunicipio === 'Todos' || p.ubicacion === selectedMunicipio) &&
            p.estado === 'Activo' &&
            mainDeviceTypes.includes(p.tipo?.toUpperCase() || '')
        );

        if (equipmentsToSchedule.length === 0) {
            toast({ title: "No hay equipos", description: "No se encontraron equipos activos (Laptop, Escritorio, Todo en Uno) para programar en la selección actual.", variant: "default" });
            return;
        }

        const intervalDays = eachDayOfInterval({ start: dateRange.from, end: dateRange.to });
        const businessDays = intervalDays.filter(day => {
            const dayOfWeek = getDay(day);
            const isHoliday = holidays.some(h => isSameDay(h.date, day));
            return dayOfWeek !== 0 && dayOfWeek !== 6 && !isHoliday;
        });

        if (businessDays.length === 0) {
            toast({ title: "Sin días hábiles", description: "No hay días laborables en el rango de fechas seleccionado.", variant: "destructive" });
            return;
        }

        const tasksPerDay = Math.ceil(equipmentsToSchedule.length / businessDays.length);
        const newTasks: Omit<MantenimientoProgramadoData, 'id'>[] = [];
        let dayIndex = 0;
        let taskCountForDay = 0;

        for (const equipment of equipmentsToSchedule) {
            if (taskCountForDay >= tasksPerDay) {
                dayIndex = (dayIndex + 1) % businessDays.length;
                taskCountForDay = 0;
            }
            newTasks.push({
                title: `${equipment.nombreEquipo} - ${equipment.usuarioAsignado}`,
                startDate: businessDays[dayIndex],
                endDate: businessDays[dayIndex],
                municipio: equipment.ubicacion || 'N/A',
                status: 'Pendiente',
                observaciones: `Mantenimiento preventivo programado para serial: ${equipment.serial}`
            });
            taskCountForDay++;
        }
        
        const result = await saveMantenimientosBatch(newTasks);
        if(result.success) {
            toast({ title: "Tareas Creadas", description: `${result.count} mantenimientos han sido programados.`});
            fetchScheduledMaintenances();
        } else {
            toast({ title: "Error", description: result.error, variant: "destructive" });
        }
    };


    const changeMonth = (amount: number) => {
        setCurrentDate(prev => addMonths(prev, amount));
    };

    const calendarDays = useMemo(() => {
        const start = startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 });
        const end = endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 });
        return eachDayOfInterval({ start, end });
    }, [currentDate]);

    const weekdays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
    const tasksForSelectedDate = useMemo(() => 
        scheduledMaintenances.filter(task => {
            const start = new Date(task.startDate);
            const end = task.endDate ? new Date(task.endDate) : start;
            return selectedDate >= start && selectedDate <= end;
        })
    , [scheduledMaintenances, selectedDate]);

    const regionalOptions = useMemo(() => ['Todos', ...Array.from(new Set(products.map(item => item.regional).filter(Boolean)))], [products]);
    const municipioOptions = useMemo(() => {
        if (!selectedRegional || selectedRegional === 'Todos') return ['Todos', ...Array.from(new Set(products.map(item => item.ubicacion).filter(Boolean)))];
        return ['Todos', ...Array.from(new Set(products.filter(p => p.regional === selectedRegional).map(item => item.ubicacion).filter(Boolean)))];
    }, [products, selectedRegional]);
    
    return (
        <Card>
            <CardHeader>
                <div className="flex justify-between items-center">
                    <div>
                        <CardTitle>🗓️ Planeador Semanal</CardTitle>
                        <CardDescription>Planifica y visualiza las tareas de mantenimiento.</CardDescription>
                    </div>
                     <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                        <DialogTrigger asChild>
                            <Button onClick={() => setEditingTask(null)}><PlusCircle className="mr-2 h-4 w-4" /> Programar Mantenimiento</Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-3xl">
                             <DialogHeader>
                                <DialogTitle>{editingTask ? 'Editar Tarea' : 'Nueva Tarea de Mantenimiento'}</DialogTitle>
                            </DialogHeader>
                            <MaintenanceForm 
                                task={editingTask || undefined} 
                                onSave={handleSaveTask}
                                onCancel={() => setIsFormOpen(false)}
                                technicians={technicians}
                                equipments={products}
                            />
                        </DialogContent>
                    </Dialog>
                </div>
                 <div className="mt-4 border-t pt-4">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                       <div className="space-y-1"><Label className="text-xs">Regional</Label><Select value={selectedRegional} onValueChange={setSelectedRegional}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{regionalOptions.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select></div>
                       <div className="space-y-1"><Label className="text-xs">Municipio</Label><Select value={selectedMunicipio} onValueChange={setSelectedMunicipio} disabled={!selectedRegional}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{municipioOptions.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent></Select></div>
                       <div className="space-y-1"><Label className="text-xs">Rango de Fechas</Label><DateRangePicker date={dateRange} setDate={setDateRange} /></div>
                       <Button onClick={handleAddTask}><CalendarIcon className="mr-2 h-4 w-4" />Programar Automáticamente</Button>
                   </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="flex justify-center items-center gap-2 mb-4">
                    <Button variant="outline" size="icon" onClick={() => changeMonth(-1)}><ChevronLeft className="h-4 w-4" /></Button>
                    <h2 className="text-lg font-semibold capitalize w-36 text-center">{format(currentDate, 'MMMM yyyy', { locale: es })}</h2>
                    <Button variant="outline" size="icon" onClick={() => changeMonth(1)}><ChevronRight className="h-4 w-4" /></Button>
                </div>
                <div className="grid grid-cols-7 border-t border-l">
                    {weekdays.map(day => ( <div key={day} className="text-center font-semibold text-sm p-2 border-b border-r bg-muted">{day}</div> ))}
                    {calendarDays.map(day => {
                        const isCurrentMonth = isSameMonth(day, currentDate);
                        const isToday = isSameDay(day, new Date());
                        const dayTasks = scheduledMaintenances.filter(task => {
                            const start = new Date(task.startDate);
                            const end = task.endDate ? new Date(task.endDate) : start;
                            return day >= start && day <= end;
                        });
                        const isHoliday = holidays.some(h => isSameDay(h.date, day));

                        const tasksByMunicipio = dayTasks.reduce((acc, task) => {
                            const municipio = task.municipio || 'Sin Municipio';
                            if (!acc[municipio]) {
                                acc[municipio] = [];
                            }
                            acc[municipio].push(task);
                            return acc;
                        }, {} as Record<string, MantenimientoProgramadoData[]>);
                        
                        return (
                        <div key={day.toString()} className={cn("h-24 border-b border-r p-1 flex flex-col gap-1 overflow-y-auto cursor-pointer hover:bg-muted/50", !isCurrentMonth && "bg-gray-50 text-muted-foreground", isSameDay(day, selectedDate) && "ring-2 ring-primary")} onClick={() => setSelectedDate(day)}>
                            <span className={cn("font-medium self-start text-xs", isToday && "bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center", isHoliday && "text-red-500")}>{format(day, 'd')}</span>
                            <div className="space-y-1">
                                {tasksByMunicipio && Object.entries(tasksByMunicipio).map(([municipio, tasks]) => {
                                    const earliestTaskDate = tasks.reduce((earliest, current) => new Date(current.startDate) < new Date(earliest.startDate) ? current : earliest).startDate;
                                    return(
                                        <Badge key={municipio} variant="secondary" className={cn("w-full text-left justify-start truncate px-1.5 py-0.5", getTaskStatusColor(tasks[0].status || 'Pendiente'))}>
                                            {municipio} ({tasks.length})
                                        </Badge>
                                    )
                                })}
                            </div>
                        </div>
                        );
                    })}
                </div>
                 <div className="mt-4">
                    <h3 className="font-semibold mb-2">Tareas para el {format(selectedDate, 'PPP', {locale: es})}</h3>
                    <ScrollArea className="h-48 border rounded-lg p-2">
                        {loadingSchedule ? <Loader2 className="animate-spin" /> : tasksForSelectedDate.length > 0 ? (
                        <div className="space-y-2 pr-4">
                            {tasksForSelectedDate.map(task => (
                                <div key={task.id} className="flex justify-between items-center p-2 border rounded-md">
                                    <div className="flex items-center gap-2">
                                        <div className={cn('w-2 h-2 rounded-full', getTaskStatusColor(task.status || 'Pendiente'))}></div>
                                        <div>
                                            <p className="font-semibold text-sm">{task.title}</p>
                                            <p className="text-xs text-muted-foreground">{task.municipio} - Equipos: {task.equipmentIds?.length || 0}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Badge variant="outline" className={cn("text-xs", statusColors[task.status || 'Pendiente'])}>{task.status}</Badge>
                                        <div className="flex gap-1">
                                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditingTask(task); setIsFormOpen(true); }}>
                                                <Edit className="h-4 w-4"/>
                                            </Button>
                                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDeleteTask(task.id!)}>
                                                <Trash2 className="h-4 w-4 text-destructive"/>
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                        ) : (
                            <div className="flex items-center justify-center h-full">
                                <p className="text-muted-foreground text-sm">No hay tareas programadas.</p>
                            </div>
                        )}
                    </ScrollArea>
                </div>
            </CardContent>
        </Card>
    );
}
