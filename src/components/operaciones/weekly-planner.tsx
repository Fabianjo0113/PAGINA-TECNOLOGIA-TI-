
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { format, addMonths, subMonths, startOfWeek, endOfWeek, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, getDay, startOfToday, differenceInCalendarDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, PlusCircle, Calendar as CalendarIcon, Loader2, Edit, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MantenimientoProgramadoSchema, type MantenimientoProgramadoData } from '@/lib/schema';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { DatePicker } from '@/components/ui/date-picker';
import { getMantenimientosProgramados, saveMantenimientoProgramado, updateMantenimientoProgramado, deleteMantenimientoProgramado, getUsers } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Combobox } from '../ui/combobox';
import { regionalData } from '@/lib/nomenclatura-data';
import { getColombianHolidays } from '@/lib/holidays';
import { Badge } from '../ui/badge';
import { ScrollArea } from '../ui/scroll-area';

const getTaskStatusColor = (date: Date): string => {
    const today = startOfToday();
    const taskDate = startOfToday(date);
    const daysUntilDue = differenceInCalendarDays(taskDate, today);

    if (daysUntilDue < 0) return 'bg-red-500'; // Overdue
    if (daysUntilDue === 0) return 'bg-red-500'; // Due today
    if (daysUntilDue <= 7) return 'bg-yellow-500'; // Due within a week
    return 'bg-green-500'; // More than a week away
};


const MaintenanceForm = ({ 
    task, 
    onSave, 
    onCancel,
    technicians
}: { 
    task?: Partial<MantenimientoProgramadoData>, 
    onSave: (data: MantenimientoProgramadoData) => void, 
    onCancel: () => void,
    technicians: { label: string; value: string }[]
}) => {
    const form = useForm<MantenimientoProgramadoData>({
        resolver: zodResolver(MantenimientoProgramadoSchema),
        defaultValues: {
            title: task?.title || '',
            date: task?.date ? new Date(task.date) : new Date(),
            municipio: task?.municipio || '',
            status: task?.status || 'Pendiente',
            observaciones: task?.observaciones || ''
        }
    });

    const municipioOptions = useMemo(() => {
      const uniqueMunicipios = [...new Set(regionalData.map(item => item.municipio.trim()))];
      return uniqueMunicipios.sort().map(m => ({ label: m, value: m }));
    }, []);

    const handleSubmit = (data: MantenimientoProgramadoData) => {
        onSave(data);
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                 <FormField control={form.control} name="title" render={({ field }) => (
                    <FormItem>
                        <FormLabel>Título / Técnico Asignado</FormLabel>
                        <Combobox
                            options={technicians}
                            value={field.value}
                            onChange={field.onChange}
                            placeholder="Seleccionar técnico..."
                        />
                        <FormMessage />
                    </FormItem>
                )} />
                 <FormField control={form.control} name="date" render={({ field }) => (
                    <FormItem><FormLabel>Fecha</FormLabel><DatePicker date={field.value} setDate={field.onChange} /><FormMessage /></FormItem>
                 )} />
                 <FormField control={form.control} name="municipio" render={({ field }) => (
                    <FormItem>
                        <FormLabel>Municipio</FormLabel>
                        <Combobox
                            options={municipioOptions}
                            value={field.value}
                            onChange={field.onChange}
                            placeholder="Seleccionar municipio..."
                        />
                        <FormMessage />
                    </FormItem>
                 )} />
                 <FormField control={form.control} name="observaciones" render={({ field }) => (
                    <FormItem><FormLabel>Observaciones</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
                 )} />
                 <DialogFooter>
                    <Button type="button" variant="ghost" onClick={onCancel}>Cancelar</Button>
                    <Button type="submit">Guardar Tarea</Button>
                 </DialogFooter>
            </form>
        </Form>
    );
};

export function WeeklyPlanner() {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [scheduledMaintenances, setScheduledMaintenances] = useState<MantenimientoProgramadoData[]>([]);
    const [loadingSchedule, setLoadingSchedule] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingTask, setEditingTask] = useState<MantenimientoProgramadoData | null>(null);
    const [technicians, setTechnicians] = useState<{ label: string; value: string }[]>([]);

    const [holidays, setHolidays] = useState<{ date: Date; name: string }[]>([]);
    const [selectedDate, setSelectedDate] = useState<Date>(new Date());
    const { toast } = useToast();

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
        
        if (result.success) {
            toast({ title: `Tarea ${editingTask ? 'actualizada' : 'creada'}.` });
            setIsFormOpen(false);
            setEditingTask(null);
            fetchScheduledMaintenances();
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
        scheduledMaintenances.filter(task => isSameDay(new Date(task.date), selectedDate))
    , [scheduledMaintenances, selectedDate]);
    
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
                        <DialogContent>
                             <DialogHeader>
                                <DialogTitle>{editingTask ? 'Editar Tarea' : 'Nueva Tarea de Mantenimiento'}</DialogTitle>
                            </DialogHeader>
                            <MaintenanceForm 
                                task={editingTask || undefined} 
                                onSave={handleSaveTask}
                                onCancel={() => setIsFormOpen(false)}
                                technicians={technicians}
                            />
                        </DialogContent>
                    </Dialog>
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
                        const dayTasks = scheduledMaintenances.filter(task => isSameDay(new Date(task.date), day));
                        const isHoliday = holidays.some(h => isSameDay(h.date, day));

                        return (
                        <div key={day.toString()} className={cn("h-24 border-b border-r p-1 flex flex-col gap-1 overflow-y-auto cursor-pointer hover:bg-muted/50", !isCurrentMonth && "bg-gray-50 text-muted-foreground", isSameDay(day, selectedDate) && "ring-2 ring-primary")} onClick={() => setSelectedDate(day)}>
                            <span className={cn("font-medium self-start text-xs", isToday && "bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center", isHoliday && "text-red-500")}>{format(day, 'd')}</span>
                            <div className="space-y-1">
                                {dayTasks.map(task => (
                                    <div key={task.id} className="relative group">
                                         <Badge variant="secondary" className={cn("w-full text-left justify-start truncate px-1.5 py-0.5", getTaskStatusColor(new Date(task.date)))}>
                                            {task.title}
                                         </Badge>
                                    </div>
                                ))}
                            </div>
                        </div>
                        );
                    })}
                </div>
                 <div className="mt-4">
                    <h3 className="font-semibold mb-2">Tareas para el {format(selectedDate, 'PPP', {locale: es})}</h3>
                    <ScrollArea className="h-40 border rounded-lg p-2">
                        {loadingSchedule ? <Loader2 className="animate-spin" /> : tasksForSelectedDate.length > 0 ? (
                        <div className="space-y-2">
                            {tasksForSelectedDate.map(task => (
                                <div key={task.id} className="flex justify-between items-center p-2 border rounded-md">
                                    <div className="flex items-center gap-2"><div className={cn('w-2 h-2 rounded-full', getTaskStatusColor(new Date(task.date)))}></div><div><p className="font-semibold text-sm">{task.title}</p><p className="text-xs text-muted-foreground">{task.municipio}</p></div></div>
                                    <div className="flex gap-1"><Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditingTask(task); setIsFormOpen(true); }}><Edit className="h-4 w-4"/></Button><Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDeleteTask(task.id!)}><Trash2 className="h-4 w-4 text-destructive"/></Button></div>
                                </div>
                            ))}
                        </div>
                        ) : (
                            <div className="flex items-center justify-center h-full"><p className="text-muted-foreground text-sm">No hay tareas programadas.</p></div>
                        )}
                    </ScrollArea>
                </div>
            </CardContent>
        </Card>
    );
}

