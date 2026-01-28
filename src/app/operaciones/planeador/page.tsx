
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { type MantenimientoProgramadoData, type InventarioEquipoData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { format, getMonth, getYear, differenceInDays, isValid, addDays, isSameDay, isPast, startOfWeek, endOfWeek, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, addMonths } from 'date-fns';
import { es } from 'date-fns/locale';
import { Loader2, PlusCircle, Edit, Trash2, CalendarIcon, AlertTriangle, FileText, Settings, ArrowRight, ArrowLeft, MapPin, Eye, CheckCircle, Plane as Plane, Wrench, Package, HardDrive, User as UserIcon, History, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { saveMaintenanceVisit, getMaintenanceVisits, updateMantenimientoProgramado, checkOverdueMaintenance } from '@/lib/actions/maintenance-schedule';
import { useToast } from '@/hooks/use-toast';
import { useInventory, InventoryProvider } from '@/contexts/inventory-context';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/page-header';
import { DatePicker } from '@/components/ui/date-picker';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter as ShadcnAlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from '@/components/ui/badge';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useRouter } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppShell } from '@/components/app-shell';
import { DndContext, closestCenter, type DragEndEvent, useSensor, useSensors, PointerSensor, useDroppable } from '@dnd-kit/core';
import { useSortable, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { getUsers } from '@/lib/actions/users';
import type { UserProfileData } from '@/lib/schema';
import { getInitials } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { regions, atlanticoMunicipios, magdalenaMunicipios, bolivarNorteMunicipios, bolivarCentroMunicipios, bolivarSurMunicipios, cordobaAltoSinuMunicipios, cordobaBajoSinuMunicipios, sucreMunicipios, centralMunicipios } from '@/lib/regional-data';
import { Combobox } from '@/components/ui/combobox';
import { viaticoDescriptionOptions } from '@/lib/viaticos-data';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import { TaskCard } from '@/components/tasks/task-card';
import { TaskColumn } from '@/components/tasks/task-column';

// Maintenance Task Card
interface MaintenanceTaskCardProps {
    task: MantenimientoProgramadoData & { id: string };
    users: UserProfileData[];
    onClick: () => void;
}

const priorityStyles: Record<string, string> = {
  BAJA: "bg-blue-100 text-blue-800",
  MEDIA: "bg-yellow-100 text-yellow-800",
  ALTA: "bg-orange-100 text-orange-800",
  URGENTE: "bg-red-100 text-red-800",
};

const MaintenanceTaskCard = ({ task, users, onClick }: MaintenanceTaskCardProps) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });
    const style = { transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : 'auto', opacity: isDragging ? 0.7 : 1 };
    const assignee = users.find(u => u.id === task.assigneeId);
    
    return (
        <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
            <Card onClick={onClick} className="mb-2 cursor-grab active:cursor-grabbing hover:bg-card-foreground/5 transition-colors shadow-sm">
                <CardContent className="p-3">
                    <div className="flex justify-between items-start">
                        <p className="font-semibold text-sm leading-tight pr-4">{task.title}</p>
                    </div>
                     <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1"><MapPin className="h-3 w-3"/>{task.municipio}</p>
                    <div className="flex items-center justify-between mt-3 text-xs">
                        <Badge variant="outline" className={priorityStyles[task.priority!]}>{task.priority}</Badge>
                        {assignee && (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Avatar className="h-6 w-6"><AvatarFallback>{getInitials(assignee.displayName)}</AvatarFallback></Avatar>
                              </TooltipTrigger>
                              <TooltipContent><p>Asignado a: {assignee.displayName}</p></TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

// Maintenance Task Column
interface MaintenanceTaskColumnProps {
    status: MantenimientoProgramadoData['status'];
    tasks: (MantenimientoProgramadoData & { id: string })[];
    users: UserProfileData[];
    onCardClick: (task: MantenimientoProgramadoData & { id: string }) => void;
}

const statusStyles: Record<string, { border: string, bg: string, text: string }> = {
    "Pendiente": { border: "border-blue-500", bg: "bg-blue-50", text: "text-blue-800" },
    "En Progreso": { border: "border-yellow-500", bg: "bg-yellow-50", text: "text-yellow-800" },
    "Realizado": { border: "border-green-500", bg: "bg-green-50", text: "text-green-800" },
    "Reprogramado": { border: "border-purple-500", bg: "bg-purple-50", text: "text-purple-800" },
    "Cancelado": { border: "border-gray-500", bg: "bg-gray-50", text: "text-gray-800" },
};

const MaintenanceTaskColumn = ({ status, tasks, users, onCardClick }: MaintenanceTaskColumnProps) => {
    const { setNodeRef, isOver } = useDroppable({ id: status });
    const styles = statusStyles[status!] || { border: "border-gray-500", bg: "bg-gray-50", text: "text-gray-800" };

    return (
        <div ref={setNodeRef} className="min-w-[300px] w-1/4 h-full flex flex-col">
            <div className="flex items-center justify-between p-2 sticky top-0 bg-background/80 backdrop-blur-sm z-10">
                <h3 className={`font-semibold text-sm ${styles.text}`}>{status}</h3>
                <Badge variant="secondary" className={styles.bg}>{tasks.length}</Badge>
            </div>
            <Card className={cn("flex-grow border-t-4", styles.border, isOver ? 'bg-primary/10' : styles.bg)}>
                <ScrollArea className="h-[calc(100vh-22rem)]">
                    <CardContent className="p-2 space-y-2">
                        <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
                            {tasks.length > 0 ? (
                                tasks.map(task => <MaintenanceTaskCard key={task.id} task={task} users={users} onClick={() => onCardClick(task)} />)
                            ) : (
                                <div className="flex items-center justify-center h-24 text-xs text-muted-foreground">No hay tareas aquí.</div>
                            )}
                        </SortableContext>
                    </CardContent>
                </ScrollArea>
            </Card>
        </div>
    );
};

const MaintenanceSchedule = ({ visits, onSedeClick }: { visits: (MantenimientoProgramadoData & { id: string })[], onSedeClick: (sede: string) => void }) => {
    const { equiposPendientesPorSede, sedesOrdenadas, totalEquiposPorSede } = useMemo(() => {
        const porSede: Record<string, (MantenimientoProgramadoData & { id: string })[]> = {};
        
        (visits || []).forEach(task => {
            const sede = task.municipio || 'Sin Ubicación';
            if (!porSede[sede]) {
                porSede[sede] = [];
            }
            porSede[sede].push(task);
        });

        const sedesOrdenadas = Object.keys(porSede).sort((a, b) => porSede[b].length - porSede[a].length);

        return { totalEquiposPorSede: {}, equiposPendientesPorSede: porSede, sedesOrdenadas };
    }, [visits]);

    if (sedesOrdenadas.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-64 text-center border-2 border-dashed rounded-lg">
                <CheckCircle className="w-12 h-12 text-green-500 mb-4" />
                <h3 className="text-xl font-semibold">¡Todo al día!</h3>
                <p className="text-muted-foreground">No hay mantenimientos programados en el cronograma.</p>
            </div>
        );
    }
    
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {sedesOrdenadas.map(sede => {
                const tasks = equiposPendientesPorSede[sede] || [];
                const taskCount = tasks.length;
                const overdueCount = tasks.filter(t => t.startDate && isPast(new Date(t.startDate)) && t.status === 'Pendiente').length;
                
                return (
                    <div key={sede} className="card-standard group" onClick={() => onSedeClick(sede)}>
                         <div className={cn("card-status-bar", overdueCount > 0 ? "status-falla" : "status-activo")}></div>
                        <div className="p-4 flex flex-col gap-2 flex-grow">
                             <h3 className="font-bold text-slate-800 uppercase tracking-wide">{sede}</h3>
                             <p className="text-[11px] text-slate-500 mb-4">{taskCount} tarea(s) programada(s)</p>
                             {overdueCount > 0 && <Badge variant="destructive">{overdueCount} atrasada(s)</Badge>}
                             <Button
                                size="xs"
                                className="w-full mt-auto"
                            >
                                <Eye className="mr-2 h-3 w-3" />
                                Gestionar Sede
                            </Button>
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

const CalendarView = ({ tasks, users, onTaskClick }: { tasks: (MantenimientoProgramadoData & { id: string })[], users: UserProfileData[], onTaskClick: (task: MantenimientoProgramadoData & { id: string }) => void }) => {
    const [currentDate, setCurrentDate] = useState(new Date());

    const start = startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 }); // Start on Monday
    const end = endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 });
    const days = eachDayOfInterval({ start, end });
    const weekdays = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

    const changeMonth = (amount: number) => {
        setCurrentDate(prev => addMonths(prev, amount));
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex justify-between items-center">
                    <CardTitle className="capitalize">{format(currentDate, 'MMMM yyyy', { locale: es })}</CardTitle>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="icon" onClick={() => changeMonth(-1)}><ChevronLeft className="h-4 w-4" /></Button>
                        <Button variant="outline" onClick={() => setCurrentDate(new Date())}>Hoy</Button>
                        <Button variant="outline" size="icon" onClick={() => changeMonth(1)}><ChevronRight className="h-4 w-4" /></Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-7 border-t border-l">
                    {weekdays.map(day => (
                        <div key={day} className="text-center font-semibold text-sm p-2 border-b border-r bg-muted">
                            {day}
                        </div>
                    ))}
                    {days.map(day => {
                        const isCurrentMonth = isSameMonth(day, currentDate);
                        const isToday = isSameDay(day, new Date());
                        const eventsForDay = tasks.filter(task => 
                            task.startDate && isSameDay(new Date(task.startDate), day)
                        );
                        
                        return (
                            <div key={day.toString()} className={cn("h-36 border-b border-r p-1 flex flex-col gap-1 overflow-y-auto", !isCurrentMonth && "bg-gray-50 text-muted-foreground")}>
                                <span className={cn("font-medium text-xs", isToday && "bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center")}>
                                    {format(day, 'd')}
                                </span>
                                <div className="space-y-1">
                                    {eventsForDay.map(task => {
                                        const statusStyle = statusStyles[task.status!] || statusStyles['Pendiente'];
                                        const assignee = users.find(u => u.id === task.assigneeId);
                                        return (
                                            <div key={task.id} onClick={() => onTaskClick(task)} className={cn("p-1 rounded-md text-xs cursor-pointer truncate", statusStyle.bg, statusStyle.text)}>
                                                <p className="font-semibold truncate">{task.title}</p>
                                                {assignee && <p className="truncate text-xs">{assignee.displayName}</p>}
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
    )
}

// Main Planner Component
function PlaneadorPageComponent() {
    const { products, loading: inventoryLoading } = useInventory();
    const router = useRouter();
    const [visits, setVisits] = useState<(MantenimientoProgramadoData & { id: string})[]>([]);
    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [selectedTask, setSelectedTask] = useState<(MantenimientoProgramadoData & { id: string }) | null>(null);
    const [overdueItems, setOverdueItems] = useState<string[]>([]);
    const { toast } = useToast();
    const [users, setUsers] = useState<UserProfileData[]>([]);

    const [sedeGestion, setSedeGestion] = useState<string | null>(null);
    const [panicMode, setPanicMode] = useState(false);
    const [viewMode, setViewMode] = useState<'schedule' | 'kanban' | 'calendar'>('kanban');


    const QuickTaskSchema = z.object({
        title: z.string().min(3, "El título es requerido."),
        regional: z.string().min(1, "Debe seleccionar una regional."),
        municipio: z.string().min(1, "Debe seleccionar un municipio."),
        assetIds: z.array(z.string()).optional().default([]),
        startDate: z.date({ required_error: "La fecha de inicio es requerida." }),
        endDate: z.date({ required_error: "La fecha de fin es requerida." }),
        assigneeId: z.string().optional().nullable(),
        priority: z.enum(["BAJA", "MEDIA", "ALTA", "URGENTE"]).optional().default("MEDIA"),
    }).refine(data => data.endDate >= data.startDate, {
        message: "La fecha de fin no puede ser anterior a la de inicio.",
        path: ["endDate"],
    });
    type QuickTaskValues = z.infer<typeof QuickTaskSchema>;

    const quickTaskForm = useForm<QuickTaskValues>({
        resolver: zodResolver(QuickTaskSchema),
        defaultValues: { title: '', regional: '', municipio: '', assetIds: [], startDate: new Date(), endDate: new Date(), assigneeId: null, priority: 'MEDIA' },
    });

    const { watch, setValue } = quickTaskForm;
    const watchedRegional = watch('regional');
    const watchedMunicipio = watch('municipio');

    const equiposEnMunicipio = useMemo(() => {
        if (!watchedMunicipio) return [];
        return products.filter(eq => eq.ubicacion === watchedMunicipio);
    }, [products, watchedMunicipio]);

    const regionalOptions = useMemo(() => {
        return regions.flatMap(region => {
            if (region.subRegions) {
                return region.subRegions.map(sub => ({ label: sub.name, value: sub.name }));
            }
            if (!['general', 'bogota', 'oficina-central'].includes(region.slug)) {
                return { label: region.name, value: region.name };
            }
            return [];
        }).sort((a,b) => a.label.localeCompare(b.label));
    }, []);

    const municipioOptions = useMemo(() => {
        if (!watchedRegional) return [];

        const regionMap: Record<string, string[]> = {
            'ATLÁNTICO': atlanticoMunicipios,
            'MAGDALENA': magdalenaMunicipios,
            'BOLIVAR NORTE': bolivarNorteMunicipios,
            'BOLIVAR CENTRO': bolivarCentroMunicipios,
            'BOLIVAR SUR': bolivarSurMunicipios,
            'CÓRDOBA ALTO SINÚ': cordobaAltoSinuMunicipios,
            'CÓRDOBA BAJO SINÚ': cordobaBajoSinuMunicipios,
            'CENTRAL': centralMunicipios,
            'SUCRE': sucreMunicipios
        };

        const municipios = regionMap[watchedRegional.toUpperCase()] || [];

        return municipios.sort().map(m => ({ label: m, value: m }));
    }, [watchedRegional]);
    
    const activityOptions = useMemo(() => 
        viaticoDescriptionOptions.map(opt => ({
            label: `${opt.icon} ${opt.label}`,
            value: opt.label,
        })), 
        []
    );

    useEffect(() => {
        const subscription = watch((value, { name }) => {
            if (name === 'regional') {
                setValue('municipio', '');
                setValue('assetIds', []);
            }
            if (name === 'municipio') {
                setValue('assetIds', []);
            }
        });
        return () => subscription.unsubscribe();
    }, [watch, setValue]);

    const fetchAllData = useCallback(async () => {
        setLoading(true);
        const [visitsData, usersData, overdueResult] = await Promise.all([
            getMaintenanceVisits(),
            getUsers(),
            checkOverdueMaintenance(),
        ]);
        setVisits(visitsData || []);
        setUsers(usersData);
        if (overdueResult.success) {
            setOverdueItems((overdueResult.overdueItems || []).map(item => item.id));
            if (overdueResult.overdueItems && overdueResult.overdueItems.length > 0) setPanicMode(true);
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchAllData();
    }, [fetchAllData]);
    
    const handleCreateQuickTask = async (data: QuickTaskValues) => {
        setIsSaving(true);
        const result = await saveMaintenanceVisit(data);

        if (result.id) {
            toast({ title: "Tarea Creada", description: "La nueva acción de soporte ha sido programada." });
            quickTaskForm.reset();
            await fetchAllData();
        } else {
             toast({ title: "Error", description: result.error || "No se pudo crear la tarea.", variant: "destructive" });
        }
        setIsSaving(false);
    };

    const handleStatusChange = async (id: string, newStatus: MantenimientoProgramadoData['status']) => {
        const result = await updateMantenimientoProgramado(id, { status: newStatus });
        if(result.success) {
            toast({ title: "Tarea actualizada", description: `La tarea se movió a "${newStatus}".` });
            fetchAllData();
        } else {
            toast({ title: "Error", description: result.error || "No se pudo actualizar la tarea.", variant: "destructive" });
        }
    };
    
    const tasksByStatus = useMemo(() => {
        const grouped: { [key: string]: (MantenimientoProgramadoData & { id: string })[] } = {
            "Pendiente": [],
            "En Progreso": [],
            "Realizado": [],
            "Cancelado": [],
            "Reprogramado": [],
        };
        (visits || []).forEach(visit => {
            const status = visit.status || 'Pendiente';
            if (grouped[status]) {
                grouped[status].push(visit);
            }
        });
        return grouped;
    }, [visits]);

    
     const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event;
        if (!over) return;
        const newStatus = over.id as MantenimientoProgramadoData['status'];
        const taskId = active.id as string;
        const task = visits.find(v => v.id === taskId);
        if (task && task.status !== newStatus) {
            await handleStatusChange(taskId, newStatus);
        }
    };

    const tareasSedeSeleccionada = useMemo(() => {
        if (!sedeGestion) return [];
        return (visits || []).filter(v => v.municipio === sedeGestion);
    }, [visits, sedeGestion]);

    return (
      <div className="space-y-6">
        <PageHeader 
            title="Planeador de Operaciones"
            description="Organiza y da seguimiento a las visitas y tareas del equipo de soporte."
        />
        <Card className="bg-white p-6 rounded-2xl shadow-lg border-blue-100">
          <Form {...quickTaskForm}>
            <form onSubmit={quickTaskForm.handleSubmit(handleCreateQuickTask)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
                    <FormField control={quickTaskForm.control} name="title" render={({ field }) => (
                         <FormItem>
                            <FormLabel>Título / Actividad</FormLabel>
                            <Combobox
                                options={activityOptions}
                                value={field.value}
                                onChange={field.onChange}
                                placeholder="Seleccionar actividad..."
                                useInternalSearch={true}
                            />
                            <FormMessage/>
                         </FormItem>
                    )} />
                     <FormField control={quickTaskForm.control} name="regional" render={({ field }) => (
                        <FormItem><FormLabel>Regional</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar Regional..." /></SelectTrigger></FormControl>
                                <SelectContent>{regionalOptions.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
                            </Select><FormMessage />
                        </FormItem>
                    )} />
                     <FormField
                        control={quickTaskForm.control}
                        name="municipio"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Municipio</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value} disabled={!watchedRegional}>
                                    <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar Municipio..." /></SelectTrigger></FormControl>
                                    <SelectContent>
                                        {municipioOptions.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
                    <FormField
                        control={quickTaskForm.control}
                        name="assetIds"
                        render={() => (
                            <FormItem className="lg:col-span-2">
                                <FormLabel>Equipos Específicos (Opcional)</FormLabel>
                                {inventoryLoading ? (
                                    <Skeleton className="h-24 w-full" />
                                ) : !watchedMunicipio ? (
                                    <div className="text-sm text-muted-foreground p-3 border rounded-md bg-muted/50">Selecciona un municipio para ver los equipos.</div>
                                ) : equiposEnMunicipio.length === 0 ? (
                                    <div className="text-sm text-muted-foreground p-3 border rounded-md bg-muted/50">No hay equipos registrados en este municipio.</div>
                                ) : (
                                    <ScrollArea className="h-24 w-full rounded-md border">
                                        <div className="p-2 space-y-2">
                                        {equiposEnMunicipio.map((equipo) => (
                                            <FormField
                                                key={equipo.id}
                                                control={quickTaskForm.control}
                                                name="assetIds"
                                                render={({ field }) => {
                                                    return (
                                                    <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                                                        <FormControl>
                                                            <Checkbox
                                                                checked={field.value?.includes(equipo.id)}
                                                                onCheckedChange={(checked) => {
                                                                    return checked
                                                                    ? field.onChange([...(field.value || []), equipo.id])
                                                                    : field.onChange(
                                                                        (field.value || []).filter(
                                                                            (value) => value !== equipo.id
                                                                        )
                                                                        )
                                                                }}
                                                            />
                                                        </FormControl>
                                                        <FormLabel className="font-normal text-sm">
                                                            {equipo.nombreEquipo} (S/N: {equipo.serial || 'N/A'})
                                                        </FormLabel>
                                                    </FormItem>
                                                    )
                                                }}
                                            />
                                        ))}
                                        </div>
                                    </ScrollArea>
                                )}
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField control={quickTaskForm.control} name="assigneeId" render={({ field }) => (<FormItem><FormLabel>Asignar a</FormLabel><Select onValueChange={val => field.onChange(val === 'null' ? null : val)} value={field.value || 'null'}><FormControl><SelectTrigger><SelectValue placeholder="Sin Asignar" /></SelectTrigger></FormControl><SelectContent><SelectItem value="null">Sin Asignar</SelectItem>{users.map(u => <SelectItem key={u.id} value={u.id!}>{u.displayName}</SelectItem>)}</SelectContent></Select></FormItem>)}/>
                        <FormField control={quickTaskForm.control} name="priority" render={({ field }) => ( <FormItem><FormLabel>Prioridad</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent><SelectItem value="BAJA">Baja</SelectItem><SelectItem value="MEDIA">Media</SelectItem><SelectItem value="ALTA">Alta</SelectItem><SelectItem value="URGENTE">Urgente</SelectItem></SelectContent></Select></FormItem> )}/>
                        <FormField control={quickTaskForm.control} name="startDate" render={({ field }) => ( <FormItem className="flex flex-col"><FormLabel>Inicio</FormLabel><DatePicker date={field.value} setDate={field.onChange} /></FormItem> )} />
                        <FormField control={quickTaskForm.control} name="endDate" render={({ field }) => ( <FormItem className="flex flex-col"><FormLabel>Fin</FormLabel><DatePicker date={field.value} setDate={field.onChange} /></FormItem> )} />
                    </div>
                </div>
              <div className="flex justify-end">
                <Button type="submit" disabled={isSaving} className="h-10">{isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <PlusCircle className="mr-2 h-4 w-4" />} Agregar Tarea</Button>
              </div>
            </form>
          </Form>
        </Card>
        <Tabs defaultValue={viewMode} onValueChange={(value) => setViewMode(value as any)}>
            <TabsList>
                <TabsTrigger value="kanban">Tablero Kanban</TabsTrigger>
                <TabsTrigger value="schedule">Cronograma de Sedes</TabsTrigger>
                <TabsTrigger value="calendar">Calendario</TabsTrigger>
            </TabsList>
            <TabsContent value="kanban" className="mt-4">
                {loading ? <div className="h-64 flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin"/></div> : (
                  <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                    <div className="flex gap-4 h-full overflow-x-auto pb-4">
                        <MaintenanceTaskColumn status="Pendiente" tasks={tasksByStatus['Pendiente']} users={users} onCardClick={setSelectedTask} />
                        <MaintenanceTaskColumn status="En Progreso" tasks={tasksByStatus['En Progreso']} users={users} onCardClick={setSelectedTask} />
                        <MaintenanceTaskColumn status="Realizado" tasks={tasksByStatus['Realizado']} users={users} onCardClick={setSelectedTask} />
                        <MaintenanceTaskColumn status="Reprogramado" tasks={tasksByStatus['Reprogramado']} users={users} onCardClick={setSelectedTask} />
                        <MaintenanceTaskColumn status="Cancelado" tasks={tasksByStatus['Cancelado']} users={users} onCardClick={setSelectedTask} />
                    </div>
                  </DndContext>
                )}
            </TabsContent>
            <TabsContent value="schedule" className="mt-4">
                <MaintenanceSchedule visits={visits} onSedeClick={(sede) => setSedeGestion(sede)} />
            </TabsContent>
            <TabsContent value="calendar" className="mt-4">
                {loading ? (
                    <Card><CardContent className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin"/></CardContent></Card>
                ) : (
                    <CalendarView tasks={visits} users={users} onTaskClick={setSelectedTask} />
                )}
            </TabsContent>
        </Tabs>
        <Dialog open={!!sedeGestion} onOpenChange={(open) => !open && setSedeGestion(null)}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Tareas Programadas en: {sedeGestion}</DialogTitle>
                    <DialogDescription>Listado de tareas de mantenimiento para esta sede.</DialogDescription>
                </DialogHeader>
                <ScrollArea className="max-h-[60vh] my-4">
                    <div className="space-y-3 pr-4">
                        {tareasSedeSeleccionada.length > 0 ? (
                            tareasSedeSeleccionada.map(task => (
                                <Card key={task.id} className="p-3 cursor-pointer hover:bg-muted" onClick={() => { setSelectedTask(task); setSedeGestion(null); }}>
                                    <p className="font-semibold text-sm">{task.title}</p>
                                    <p className="text-xs text-muted-foreground">Estado: {task.status} | Asignado a: {users.find(u => u.id === task.assigneeId)?.displayName || 'N/A'}</p>
                                    <div className="flex justify-between items-center mt-2">
                                        <Badge variant="outline" className={cn(priorityStyles[task.priority!])}>{task.priority}</Badge>
                                        <span className="text-xs text-muted-foreground">{format(new Date(task.startDate), 'dd MMM', { locale: es })}</span>
                                    </div>
                                </Card>
                            ))
                        ) : (
                            <p className="text-muted-foreground text-center py-6">No hay tareas programadas para esta sede.</p>
                        )}
                    </div>
                </ScrollArea>
            </DialogContent>
        </Dialog>
        <Dialog open={!!selectedTask} onOpenChange={(open) => !open && setSelectedTask(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>{selectedTask?.title}</DialogTitle><DialogDescription>Detalles de la tarea en {selectedTask?.municipio}</DialogDescription></DialogHeader>
            {selectedTask && (
                <div className="py-4 text-sm space-y-2">
                    <p><strong>Estado:</strong> {selectedTask.status}</p>
                    <p><strong>Fecha Inicio:</strong> {format(new Date(selectedTask.startDate), 'PPP', { locale: es })}</p>
                    <p><strong>Fecha Fin:</strong> {format(new Date(selectedTask.endDate), 'PPP', { locale: es })}</p>
                    {selectedTask.observaciones && <p><strong>Observaciones:</strong> {selectedTask.observaciones}</p>}
                    {selectedTask.assetIds && selectedTask.assetIds.length > 0 && (
                        <div>
                            <h4 className="font-semibold mt-2">Equipos Asignados:</h4>
                            <ul className="list-disc list-inside text-muted-foreground">
                                {selectedTask.assetIds.map(assetId => {
                                    const asset = products.find(p => p.id === assetId);
                                    return <li key={assetId}>{asset ? `${asset.nombreEquipo} (S/N: ${asset.serial})` : assetId}</li>
                                })}
                            </ul>
                        </div>
                    )}
                </div>
            )}
            <DialogFooter className="gap-2">
                <Button variant="outline" onClick={() => setSelectedTask(null)}>Cerrar</Button>
                {selectedTask && (
                    <Button asChild>
                        <Link href={`/financiera/viaticos/solicitud?municipioDestino=${encodeURIComponent(selectedTask.municipio)}&descripcion=${encodeURIComponent(`Visita técnica para: ${selectedTask.title}`)}&fechaSalida=${new Date(selectedTask.startDate).toISOString()}&fechaRetorno=${new Date(selectedTask.endDate).toISOString()}`}>
                            <Plane className="mr-2 h-4 w-4" /> Crear Viático
                        </Link>
                    </Button>
                )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
}

export default function PlaneadorPage() {
    return (
        <AppShell>
            <InventoryProvider>
                <PlaneadorPageComponent />
            </InventoryProvider>
        </AppShell>
    )
}

    