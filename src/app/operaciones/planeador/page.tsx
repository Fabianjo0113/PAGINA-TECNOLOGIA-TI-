
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MantenimientoProgramadoSchema, type MantenimientoProgramadoData, type InventarioEquipoData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { format, eachDayOfInterval, isSameDay, getDay, startOfMonth, endOfMonth, addDays, startOfWeek, endOfWeek, addMonths, subMonths, isSameMonth, differenceInMonths, startOfToday } from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, PlusCircle, Calendar as CalendarIcon, Loader2, Edit, Trash2, X, FilePlus, Save, Map } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { getMantenimientosProgramados, saveMantenimientoProgramado, updateMantenimientoProgramado, deleteMantenimientoProgramado, getUsers, saveMantenimientosBatch } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Combobox } from '@/components/ui/combobox';
import { getColombianHolidays } from '@/lib/holidays';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { type DateRange } from 'react-day-picker';
import { Label } from '@/components/ui/label';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { useInventory } from '@/contexts/inventory-context';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useRouter } from 'next/navigation';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { DatePicker } from "@/components/ui/date-picker";
import { PageHeader } from '@/components/page-header';
import MapSection from '@/components/operaciones/map-section';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';


const getTaskStatusColor = (status: MantenimientoProgramadoData['status']): string => {
    switch (status) {
        case 'Pendiente': return 'bg-yellow-500 hover:bg-yellow-600';
        case 'En Progreso': return 'bg-blue-500 hover:bg-blue-600';
        case 'Realizado': return 'bg-green-500 hover:bg-green-600';
        case 'Cancelado': return 'bg-red-500 hover:bg-red-600';
        case 'Reprogramado': return 'bg-orange-500 hover:bg-orange-500';
        default: return 'bg-gray-400 hover:bg-gray-500';
    }
};

const statusColors: { [key: string]: string } = {
  'Pendiente': 'bg-yellow-100 text-yellow-800 border-yellow-300',
  'En Progreso': 'bg-blue-100 text-blue-800 border-blue-300',
  'Realizado': 'bg-green-100 text-green-800 border-green-300',
  'Cancelado': 'bg-red-100 text-red-800 border-red-300',
  'Reprogramado': 'bg-orange-100 text-orange-800 border-orange-300',
};

const MaintenanceForm = ({ task, onSave, onCancel, technicians, equipments }: { task?: MantenimientoProgramadoData, onSave: (data: MantenimientoProgramadoData) => Promise<void>, onCancel: () => void, technicians: { label: string, value: string }[], equipments: (InventarioEquipoData & {id: string})[] }) => {
    const form = useForm<MantenimientoProgramadoData>({
        resolver: zodResolver(MantenimientoProgramadoSchema),
        defaultValues: {
            title: '',
            municipio: '',
            startDate: new Date(),
            endDate: new Date(),
            status: 'Pendiente',
            observaciones: '',
            reprogramacionObservaciones: '',
            equipmentIds: [],
            ...task,
        },
    });

    const router = useRouter();

    const selectedMunicipio = form.watch('municipio');
    const [searchTerm, setSearchTerm] = useState('');

    const availableEquipments = useMemo(() => {
        if (!selectedMunicipio) return [];
        return equipments
            .filter(e => e.ubicacion?.toUpperCase() === selectedMunicipio.toUpperCase())
            .filter(e => e.nombreEquipo?.toLowerCase().includes(searchTerm.toLowerCase()));
    }, [equipments, selectedMunicipio, searchTerm]);

    const handleSubmit = async (data: MantenimientoProgramadoData) => {
        await onSave(data);
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                <ScrollArea className="h-[60vh] p-4">
                    <div className="space-y-4">
                        <FormField
                            control={form.control}
                            name="title"
                            render={({ field }) => (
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
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="municipio"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Municipio</FormLabel>
                                    <Combobox
                                        options={[...new Set(equipments.map(e => e.ubicacion || ''))].filter(Boolean).sort().map(m => ({ label: m, value: m }))}
                                        value={field.value}
                                        onChange={(value) => {
                                            field.onChange(value);
                                            form.setValue('equipmentIds', []); // Reset equipment selection on municipio change
                                        }}
                                        placeholder="Seleccionar municipio..."
                                    />
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        
                         <Card>
                            <CardHeader><CardTitle className="text-sm">Asignar Equipos</CardTitle></CardHeader>
                            <CardContent>
                               <Input placeholder="Buscar equipo por nombre..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="mb-2"/>
                                <ScrollArea className="h-40 border rounded-md">
                                    <div className="p-2 space-y-2">
                                        {availableEquipments.map(eq => (
                                            <FormField key={eq.id} control={form.control} name="equipmentIds" render={({ field }) => (
                                                <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md p-2 hover:bg-muted/50">
                                                    <FormControl>
                                                        <Checkbox checked={field.value?.includes(eq.id)} onCheckedChange={(checked) => {
                                                            return checked ? field.onChange([...(field.value || []), eq.id]) : field.onChange((field.value || []).filter(value => value !== eq.id))
                                                        }}/>
                                                    </FormControl>
                                                    <FormLabel className="text-xs font-normal leading-tight">
                                                        {eq.nombreEquipo} ({eq.usuarioAsignado})<br/>
                                                        <span className="text-muted-foreground">{eq.serial}</span>
                                                    </FormLabel>
                                                </FormItem>
                                            )} />
                                        ))}
                                    </div>
                                </ScrollArea>
                                <div className="mt-2 text-xs text-muted-foreground">Seleccionados: {form.watch('equipmentIds')?.length || 0}</div>
                            </CardContent>
                        </Card>

                        <FormField
                            control={form.control}
                            name="startDate"
                            render={({ field }) => (
                                <FormItem className="flex flex-col">
                                    <FormLabel>Rango de Fechas</FormLabel>
                                    <DateRangePicker date={{from: field.value, to: form.getValues('endDate')}} setDate={(range) => {
                                        if (range?.from) field.onChange(range.from);
                                        if (range?.to) form.setValue('endDate', range.to);
                                    }}/>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="status"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Estado</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                                        <SelectContent>
                                            <SelectItem value="Pendiente">Pendiente</SelectItem>
                                            <SelectItem value="En Progreso">En Progreso</SelectItem>
                                            <SelectItem value="Realizado">Realizado</SelectItem>
                                            <SelectItem value="Cancelado">Cancelado</SelectItem>
                                            <SelectItem value="Reprogramado">Reprogramado</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {form.watch('status') === 'Reprogramado' && (
                             <FormField
                                control={form.control}
                                name="reprogramacionObservaciones"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Motivo de Reprogramación</FormLabel>
                                        <FormControl><Textarea placeholder="Ej: El usuario no estaba disponible..." {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        )}

                        <FormField
                            control={form.control}
                            name="observaciones"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Observaciones</FormLabel>
                                    <FormControl><Textarea {...field} /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>
                </ScrollArea>
                <DialogFooter className="pt-4">
                    <Button type="button" variant="ghost" onClick={onCancel}>Cancelar</Button>
                    <Button type="submit">
                        <Save className="mr-2 h-4 w-4" /> Guardar Tarea
                    </Button>
                </DialogFooter>
            </form>
        </Form>
    );
};

export default function PlaneadorPage() {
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
    const [viewMode, setViewMode] = useState<'month' | 'week'>('month');

    const fetchTechnicians = async () => {
        const users = await getUsers();
        const techUsers = users.filter(u => Array.isArray(u.role) ? u.role.includes('tecnico') : u.role === 'tecnico');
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

            const params = new URLSearchParams();
            params.set('ambito', 'interregional');
            params.set('aplicaHotel', 'true');
            params.set('aplicaAlimentacion', 'true');
            params.set('municipioDestino', data.municipio || '');
            if(data.startDate) params.set('fechaInicio', new Date(data.startDate).toISOString());
            if(data.endDate) params.set('fechaFin', new Date(data.endDate).toISOString());
            params.set('descripcion', data.observaciones || `Mantenimiento para: ${data.title}`);
            params.set('solicitante', data.title || '');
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
            toast({ title: "No hay equipos", description: "No se encontraron equipos activos para programar en la selección actual.", variant: "default" });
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
        const newTasks: Omit<MantenimientoProgramadoData, 'id' | 'createdAt'>[] = [];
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

    const changeDate = (amount: number) => {
      setCurrentDate(prev => {
        if (viewMode === 'month') return addMonths(prev, amount);
        return amount > 0 ? addDays(prev, 7) : subDays(prev, 7);
      });
    };

    const calendarDays = useMemo(() => {
        const start = viewMode === 'month'
          ? startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 })
          : startOfWeek(currentDate, { weekStartsOn: 1 });
        const end = viewMode === 'month'
          ? endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 })
          : endOfWeek(currentDate, { weekStartsOn: 1 });
        return eachDayOfInterval({ start, end });
    }, [currentDate, viewMode]);

    const weekdays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
    const tasksForSelectedDate = useMemo(() => 
        scheduledMaintenances.filter(task => {
            const start = startOfToday(new Date(task.startDate));
            const end = task.endDate ? startOfToday(new Date(task.endDate)) : start;
            return selectedDate >= start && selectedDate <= end;
        })
    , [scheduledMaintenances, selectedDate]);

    const regionalOptions = useMemo(() => ['Todos', ...Array.from(new Set(products.map(item => item.regional).filter(Boolean)))], [products]);
    const municipioOptions = useMemo(() => {
        if (!selectedRegional || selectedRegional === 'Todos') return ['Todos', ...Array.from(new Set(products.map(item => item.ubicacion).filter(Boolean)))];
        return ['Todos', ...Array.from(new Set(products.filter(p => p.regional === selectedRegional).map(item => item.ubicacion).filter(Boolean)))];
    }, [products, selectedRegional]);

    const headerDateRange = useMemo(() => {
        if (viewMode === 'month') {
            return format(currentDate, 'MMMM yyyy', { locale: es });
        }
        const start = startOfWeek(currentDate, { weekStartsOn: 1 });
        const end = endOfWeek(currentDate, { weekStartsOn: 1 });
        return `${format(start, 'd MMM')} - ${format(end, 'd MMM, yyyy')}`;
    }, [currentDate, viewMode]);
    
    return (
        <div className="space-y-6">
             <PageHeader 
                title="Planeador de Operaciones y Mantenimiento"
                description="Planifica, asigna y visualiza las rutas y tareas del equipo técnico."
            />
            <Tabs defaultValue="planner" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="planner">Planeador Semanal</TabsTrigger>
                  <TabsTrigger value="map">Mapa de Operaciones</TabsTrigger>
                </TabsList>
                <TabsContent value="planner" className="mt-4">
                     <Card>
                        <CardHeader>
                            <div className="flex justify-between items-center">
                                <h2 className="text-xl font-semibold capitalize">{headerDateRange}</h2>
                                <div className="flex items-center gap-2">
                                     <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())}>Hoy</Button>
                                    <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => changeDate(-1)}><ChevronLeft className="h-4 w-4" /></Button>
                                    <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => changeDate(1)}><ChevronRight className="h-4 w-4" /></Button>
                                     <div className="flex items-center gap-1 bg-muted p-1 rounded-md">
                                        <Button variant={viewMode === 'month' ? 'secondary' : 'ghost'} size="sm" onClick={() => setViewMode('month')}>Mes</Button>
                                        <Button variant={viewMode === 'week' ? 'secondary' : 'ghost'} size="sm" onClick={() => setViewMode('week')}>Semana</Button>
                                     </div>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-7 border-t border-l">
                                {weekdays.map(day => ( <div key={day} className="text-center font-semibold text-sm p-2 border-b border-r bg-muted">{day}</div> ))}
                                {calendarDays.map(day => {
                                    const isCurrentMonth = isSameMonth(day, currentDate);
                                    const isToday = isSameDay(day, new Date());
                                    const dayTasks = scheduledMaintenances.filter(task => {
                                        const start = startOfToday(new Date(task.startDate));
                                        const end = task.endDate ? startOfToday(new Date(task.endDate)) : start;
                                        return day >= start && day <= end;
                                    });
                                    const isHoliday = holidays.some(h => isSameDay(h.date, day));
                                    
                                    return (
                                    <div key={day.toString()} className={cn("h-24 border-b border-r p-1 flex flex-col gap-1 overflow-y-auto", !isCurrentMonth && "bg-gray-50 text-muted-foreground", isSameDay(day, selectedDate) && "bg-blue-50" )} onClick={() => setSelectedDate(day)}>
                                        <span className={cn("font-medium self-start text-xs", isToday && "bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center", isHoliday && "text-red-500")}>{format(day, 'd')}</span>
                                        <div className="space-y-1">
                                            {dayTasks.map(task => {
                                                const start = startOfToday(new Date(task.startDate));
                                                const dayOfWeek = getDay(day);
                                                const isStart = isSameDay(day, start);

                                                return(
                                                    <div key={task.id}
                                                        className={cn("w-full text-white px-1 py-0.5 text-[10px] truncate cursor-pointer", getTaskStatusColor(task.status || 'Pendiente'), (isStart || dayOfWeek === 1) && "rounded-l-sm")}
                                                        onClick={(e) => { e.stopPropagation(); setEditingTask(task); setIsFormOpen(true); }}>
                                                        {isStart || dayOfWeek === 1 ? task.title : '\u00A0'}
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    </div>
                                    );
                                })}
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
                <TabsContent value="map">
                    <MapSection />
                </TabsContent>
            </Tabs>
             <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                <DialogContent className="max-w-3xl">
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
    );
}

    