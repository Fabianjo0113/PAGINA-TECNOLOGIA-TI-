
"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { type MantenimientoProgramadoData, type InventarioEquipoData, type TaskData, type MaintenancePlan, MaintenancePlanInputSchema, MaintenanceEquipmentItemSchema } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { format, getMonth, getYear, differenceInDays, isValid, addDays, isSameDay, isPast, startOfWeek, endOfWeek, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, addMonths } from 'date-fns';
import { es } from 'date-fns/locale';
import { Loader2, PlusCircle, Edit, Trash2, CalendarIcon, AlertTriangle, FileText, Settings, ArrowRight, ArrowLeft, MapPin, Eye, CheckCircle, Plane, Wrench, Package, HardDrive, User as UserIcon, History, ChevronLeft, ChevronRight, Wand2, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger, DialogClose } from '@/components/ui/dialog';
import { saveMaintenanceVisit, getMaintenanceVisits, updateMantenimientoProgramado, checkOverdueMaintenance, deleteMaintenanceVisit, getEquipmentByLocation } from '@/lib/actions/maintenance-schedule';
import { useToast } from '@/hooks/use-toast';
import { useInventory, InventoryProvider } from '@/contexts/inventory-context';
import { useAuth } from '@/hooks/use-auth';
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
import { DndContext, closestCenter, type DragEndEvent, useSensor, useSensors, PointerSensor } from '@dnd-kit/core';
import { useSortable, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { getUsers } from '@/lib/actions/users';
import type { UserProfileData } from '@/lib/schema';
import { getInitials } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { viaticoDescriptionOptions } from '@/lib/viaticos-data';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import { TaskForm } from '@/components/tasks/task-form';
import { useDroppable } from '@dnd-kit/core';
import { generateMaintenancePlan } from '@/ai/flows/generate-maintenance-plan';
import { Separator } from '@/components/ui/separator';


// Maintenance Task Card
interface MaintenanceTaskCardProps {
    task: MantenimientoProgramadoData & { id: string };
    users: UserProfileData[];
    onClick: () => void;
    isAdmin: boolean;
    onDelete: (taskId: string) => void;
}

const priorityStyles: Record<string, string> = {
  BAJA: "bg-blue-100 text-blue-800",
  MEDIA: "bg-yellow-100 text-yellow-800",
  ALTA: "bg-orange-100 text-orange-800",
  URGENTE: "bg-red-100 text-red-800",
};

const MaintenanceTaskCard = ({ task, users, onClick, isAdmin, onDelete }: MaintenanceTaskCardProps) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });
    const style = { transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : 'auto', opacity: isDragging ? 0.7 : 1 };
    const assignee = users.find(u => u.id === task.assigneeId);
    
    return (
        <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
            <Card onClick={onClick} className="mb-2 cursor-grab active:cursor-grabbing hover:bg-card-foreground/5 transition-colors shadow-sm relative group">
                {isAdmin && (
                    <Button 
                        variant="ghost" 
                        size="icon" 
                        className="absolute top-1 right-1 h-6 w-6 text-destructive opacity-0 group-hover:opacity-100 transition-opacity z-10"
                        onClick={(e) => {
                            e.stopPropagation(); // prevent card click
                            onDelete(task.id);
                        }}
                    >
                        <Trash2 className="h-4 w-4"/>
                    </Button>
                )}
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
    isAdmin: boolean;
    onDelete: (taskId: string) => void;
}

const columnStatusStyles: Record<string, { border: string, bg: string, text: string }> = {
    "Pendiente": { border: "border-blue-500", bg: "bg-blue-50", text: "text-blue-800" },
    "En Progreso": { border: "border-yellow-500", bg: "bg-yellow-50", text: "text-yellow-800" },
    "Realizado": { border: "border-green-500", bg: "bg-green-50", text: "text-green-800" },
    "Reprogramado": { border: "border-purple-500", bg: "bg-purple-50", text: "text-purple-800" },
    "Cancelado": { border: "border-gray-500", bg: "bg-gray-50", text: "text-gray-800" },
};

const MaintenanceTaskColumn = ({ status, tasks, users, onCardClick, isAdmin, onDelete }: MaintenanceTaskColumnProps) => {
    const { setNodeRef, isOver } = useDroppable({ id: status });
    const styles = columnStatusStyles[status!] || { border: "border-gray-500", bg: "bg-gray-50", text: "text-gray-800" };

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
                                tasks.map(task => <MaintenanceTaskCard key={task.id} task={task} users={users} onClick={() => onCardClick(task)} isAdmin={isAdmin} onDelete={onDelete} />)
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

const MaintenanceSchedule = ({ equipos, onSedeClick, panicMode, overdueItems }: { equipos: (InventarioEquipoData & { id: string })[], onSedeClick: (sede: string) => void, panicMode: boolean, overdueItems: string[] }) => {
    
    const sedesAgrupadas = useMemo(() => {
        const porRegional: Record<string, { [sede: string]: { pendientes: number, total: number } }> = {};
        
        equipos.forEach(eq => {
            const regional = eq.regional || 'Sin Regional';
            const sede = eq.ubicacion || 'Sin Ubicación';

            if (!porRegional[regional]) {
                porRegional[regional] = {};
            }
            if (!porRegional[regional][sede]) {
                porRegional[regional][sede] = { pendientes: 0, total: 0 };
            }

            porRegional[regional][sede].total++;
            if (overdueItems.includes(eq.id)) {
                porRegional[regional][sede].pendientes++;
            }
        });

        const sortedRegionales = Object.keys(porRegional).sort((a, b) => a.localeCompare(b));
        
        return sortedRegionales.map(regional => ({
            nombreRegional: regional,
            sedes: Object.entries(porRegional[regional])
                .map(([sede, counts]) => ({ ...counts, nombreSede: sede }))
                .sort((a, b) => b.pendientes - a.pendientes) // Sort sedes by pending items
        }));

    }, [equipos, overdueItems]);

    if (sedesAgrupadas.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-64 text-center border-2 border-dashed rounded-lg">
                <CheckCircle className="w-12 h-12 text-green-500 mb-4" />
                <h3 className="text-xl font-semibold">¡Todo al día!</h3>
                <p className="text-muted-foreground">No hay equipos con estado crítico en el inventario para esta vista.</p>
            </div>
        );
    }
    
    return (
        <div className="space-y-8">
            {sedesAgrupadas.map(({ nombreRegional, sedes }) => (
                <div key={nombreRegional}>
                    <h3 className="text-xl font-bold mb-4 border-b pb-2 text-primary">{nombreRegional}</h3>
                     <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {sedes.map(({ nombreSede, pendientes, total }) => {
                            return (
                                <div key={nombreSede} className="card-standard group" onClick={() => onSedeClick(nombreSede)}>
                                     <div className={cn("card-status-bar", pendientes > 0 ? "status-falla" : "status-activo")}></div>
                                    <div className="p-4 flex flex-col gap-2 flex-grow">
                                         <h3 className="font-bold text-slate-800 uppercase tracking-wide">{nombreSede}</h3>
                                         <p className="text-[11px] text-slate-500 mb-4">{pendientes} equipo(s) pendiente(s) de {total} totales</p>
                                         {pendientes > 0 && <Badge variant="destructive">{pendientes} atrasada(s)</Badge>}
                                         <Button
                                            size="xs"
                                            className="w-full mt-auto"
                                        >
                                            <Eye className="mr-2 h-3 w-3" />
                                            Gestionar Sede
                                        </Button>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>
            ))}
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
                                        const statusStyle = columnStatusStyles[task.status!] || columnStatusStyles['Pendiente'];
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
    const { products: inventario, loading: inventoryLoading, sedes } = useInventory();
    const router = useRouter();
    const [visits, setVisits] = useState<(MantenimientoProgramadoData & { id: string})[]>([]);
    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [selectedTask, setSelectedTask] = useState<(MantenimientoProgramadoData & { id: string }) | null>(null);
    const [overdueMaintenance, setOverdueMaintenance] = useState<(InventarioEquipoData & { id: string })[]>([]);
    const { toast } = useToast();
    const { user, userProfile } = useAuth();
    const [users, setUsers] = useState<UserProfileData[]>([]);
    const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);
    const isAdmin = userProfile?.role?.includes('admin') || userProfile?.role?.includes('lider_proceso');

    const [sedeGestion, setSedeGestion] = useState<string | null>(null);
    const [panicMode, setPanicMode] = useState(false);
    const [viewMode, setViewMode] = useState<'kanban' | 'schedule' | 'calendar'>('kanban');

    const [isPlannerOpen, setIsPlannerOpen] = useState(false);
    const [plannerStep, setPlannerStep] = useState<'select_location' | 'select_equipment' | 'view_plan'>('select_location');
    const [plannerRegion, setPlannerRegion] = useState('');
    const [plannerMunicipio, setPlannerMunicipio] = useState('');
    const [equipmentForPlanner, setEquipmentForPlanner] = useState<(InventarioEquipoData & { id: string })[]>([]);
    const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);
    const [isFetchingOverdue, setIsFetchingOverdue] = useState(false);
    const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
    const [generatedPlan, setGeneratedPlan] = useState<MaintenancePlan | null>(null);


    const QuickTaskSchema = z.object({
        title: z.string().min(3, "El título es requerido."),
        regional: z.string().min(1, "Debe seleccionar una regional."),
        municipio: z.string().min(1, "Debe seleccionar un municipio."),
        assetIds: z.array(z.string()).optional().default([]),
        startDate: z.date({ required_error: "La fecha de inicio es requerida." }),
        endDate: z.date({ required_error: "La fecha de fin es requerida." }),
        assigneeId: z.string().optional().nullable(),
        priority: z.enum(["BAJA", "MEDIA", "ALTA", "URGENTE"]).optional().default("MEDIA"),
        observaciones: z.string().optional().default(''),
    }).refine(data => data.endDate >= data.startDate, {
        message: "La fecha de fin no puede ser anterior a la de inicio.",
        path: ["endDate"],
    });
    type QuickTaskValues = z.infer<typeof QuickTaskSchema>;

    const quickTaskForm = useForm<QuickTaskValues>({
        resolver: zodResolver(QuickTaskSchema),
        defaultValues: { title: '', regional: '', municipio: '', assetIds: [], startDate: new Date(), endDate: new Date(), assigneeId: null, priority: 'MEDIA', observaciones: '' },
    });

    const { watch, setValue } = quickTaskForm;
    const watchedRegional = watch('regional');
    const watchedMunicipio = watch('municipio');

    const regionalOptions = useMemo(() => {
      const uniqueRegionales = [...new Set(sedes.map(s => s.regional).filter(Boolean))];
      return uniqueRegionales.sort().map(r => ({ label: r.toUpperCase(), value: r.toUpperCase() }));
    }, [sedes]);
  
    const municipioOptions = useMemo(() => {
        if (!watchedRegional) return [];
        const regionToCompare = watchedRegional.trim().toUpperCase();
        return sedes
            .filter(sede => sede.regional?.trim().toUpperCase() === regionToCompare)
            .map(sede => ({ 
                label: sede.municipio.trim().toUpperCase(), 
                value: sede.municipio.trim().toUpperCase() 
            }))
            .sort((a, b) => a.label.localeCompare(b.label));
    }, [watchedRegional, sedes]);
    
    const equiposEnMunicipio = useMemo(() => {
        if (!watchedMunicipio) return [];
        const municipioToCompare = watchedMunicipio.trim().toUpperCase();
        return inventario.filter(eq => eq.ubicacion?.trim().toUpperCase() === municipioToCompare);
    }, [inventario, watchedMunicipio]);
    
    const plannerMunicipioOptions = useMemo(() => {
        if (!plannerRegion) return [];
        const regionToCompare = plannerRegion.trim().toUpperCase();
        const municipios = sedes
            .filter(sede => sede.regional?.trim().toUpperCase() === regionToCompare)
            .map(sede => ({ 
                label: sede.municipio.trim().toUpperCase(), 
                value: sede.municipio.trim().toUpperCase() 
            }));
        const uniqueMunicipios = Array.from(new Map(municipios.map(item => [item.label, item])).values());
        return uniqueMunicipios.sort((a, b) => a.label.localeCompare(b.label));
    }, [plannerRegion, sedes]);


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
            setOverdueMaintenance(overdueResult.overdueItems || []);
            if (overdueResult.overdueItems && overdueResult.overdueItems.length > 0) setPanicMode(true);
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchAllData();
    }, [fetchAllData]);

    const resetPlanner = () => {
        setPlannerStep('select_location');
        setPlannerRegion('');
        setPlannerMunicipio('');
        setEquipmentForPlanner([]);
        setSelectedAssetIds([]);
        setGeneratedPlan(null);
    };

    const fetchEquipmentForPlanner = useCallback(async () => {
        if (!plannerMunicipio) return;
        
        setIsFetchingOverdue(true);
        setPlannerStep('select_equipment'); 
        
        const result = await getEquipmentByLocation(plannerMunicipio);
        
        setEquipmentForPlanner(result.equipment || []);
        setSelectedAssetIds((result.equipment || []).map(item => item.id!));
        setIsFetchingOverdue(false);
    }, [plannerMunicipio]);

    useEffect(() => {
        if (isPlannerOpen && plannerMunicipio && plannerStep === 'select_location') {
            fetchEquipmentForPlanner();
        }
    }, [plannerMunicipio, isPlannerOpen, plannerStep, fetchEquipmentForPlanner]);


    const handleGeneratePlanWithSelection = async () => {
        if (selectedAssetIds.length === 0) {
            toast({ title: 'Sin Selección', description: 'Debes seleccionar al menos un equipo para generar el plan.', variant: 'destructive' });
            return;
        }
        
        const selectedEquipment = equipmentForPlanner.filter(item => selectedAssetIds.includes(item.id!));
        
        setIsGeneratingPlan(true);
        setGeneratedPlan(null);
        try {
            const planInput: z.infer<typeof MaintenancePlanInputSchema> = {
                municipio: plannerMunicipio,
                equipment: selectedEquipment.map(e => ({
                    id: e.id!,
                    nombreEquipo: e.nombreEquipo || e.nombre || 'N/A',
                    usuarioAsignado: e.usuarioAsignado || 'N/A',
                    ubicacion: e.ubicacion || 'N/A',
                    serial: e.serial || 'N/A',
                }))
            };
            const plan = await generateMaintenancePlan(planInput);
            setGeneratedPlan(plan);
            setPlannerStep('view_plan');
        } catch (error) {
            console.error("Error generating maintenance plan:", error);
            toast({ title: 'Error de IA', description: 'No se pudo generar el plan de mantenimiento.', variant: 'destructive' });
        } finally {
            setIsGeneratingPlan(false);
        }
    };
    
    const handleApplyPlan = () => {
        if (!generatedPlan) return;
        
        const taskDescription = `${generatedPlan.summary}\n\nTareas Sugeridas:\n${generatedPlan.tasks.join('\n')}`;
    
        quickTaskForm.setValue('title', generatedPlan.title);
        quickTaskForm.setValue('municipio', plannerMunicipio);
        quickTaskForm.setValue('observaciones', taskDescription);
        
        const sedeInfo = sedes.find(s => s.municipio.toUpperCase() === plannerMunicipio.toUpperCase());
        if (sedeInfo) {
            quickTaskForm.setValue('regional', sedeInfo.regional);
        }
    
        quickTaskForm.setValue('assetIds', selectedAssetIds);
        
        toast({ title: "Plan Aplicado", description: "El formulario de tarea rápida ha sido rellenado con el plan generado." });
        setIsPlannerOpen(false);
        resetPlanner();
    };
    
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
    
    const handleSuccess = () => {
        setSelectedTask(null);
        fetchAllData();
    };

    const handleDeleteTask = async () => {
        if (!deletingTaskId) return;
        
        setIsSaving(true);
        const result = await deleteMaintenanceVisit(deletingTaskId);
        
        if (result.success) {
            toast({ title: 'Tarea Eliminada', description: 'La tarea ha sido eliminada permanentemente.' });
            await fetchAllData();
        } else {
            toast({ title: 'Error', description: result.error || 'No se pudo eliminar la tarea.', variant: 'destructive' });
        }
        
        setIsSaving(false);
        setDeletingTaskId(null);
    };

    const equiposParaCronograma = useMemo(() => {
        if (!userProfile) return [];
        if (isAdmin) {
            return inventario || [];
        }
        if (!userProfile.regional) return [];
        
        const userRegional = userProfile.regional.toUpperCase();
        return (inventario || []).filter(eq => eq.regional?.toUpperCase() === userRegional);
    }, [inventario, isAdmin, userProfile]);

    return (
      <div className="space-y-6">
        <PageHeader 
            title="Planeador de Operaciones"
            description="Organiza y da seguimiento a las visitas y tareas del equipo de soporte."
        >
            <div className="flex items-center gap-2">
                <Dialog open={isPlannerOpen} onOpenChange={(open) => { if (!open) resetPlanner(); setIsPlannerOpen(open); }}>
                    <DialogTrigger asChild>
                       <Button variant="outline">
                            <Wand2 className="mr-2 h-4 w-4" /> Generar Plan con IA
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-3xl">
                        <DialogHeader>
                            <DialogTitle>Generador de Plan de Mantenimiento con IA</DialogTitle>
                            <DialogDescription>
                                {plannerStep === 'select_location' && 'Selecciona una región y municipio para buscar equipos que requieran atención.'}
                                {plannerStep === 'select_equipment' && `Se encontraron ${equipmentForPlanner.length} equipos. Selecciona cuáles incluir en el plan.`}
                                {plannerStep === 'view_plan' && 'Revisa el plan sugerido por la IA.'}
                            </DialogDescription>
                        </DialogHeader>

                        {plannerStep === 'select_location' && (
                            <div className="py-4 space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                     <div>
                                        <Label>Regional</Label>
                                        <Select value={plannerRegion} onValueChange={(value) => { setPlannerRegion(value); setPlannerMunicipio('');}}>
                                            <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                                            <SelectContent>
                                                {regionalOptions.map(option => ( <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem> ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div>
                                        <Label>Municipio</Label>
                                        <Select value={plannerMunicipio} onValueChange={setPlannerMunicipio} disabled={!plannerRegion}>
                                            <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                                            <SelectContent>
                                                <ScrollArea className="h-60">
                                                    {plannerMunicipioOptions.map(option => ( <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>))}
                                                </ScrollArea>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                            </div>
                        )}
                        
                        {plannerStep === 'select_equipment' && (
                            <div className="py-4 space-y-4">
                                {isFetchingOverdue ? <div className="flex justify-center items-center h-48"><Loader2 className="h-8 w-8 animate-spin" /></div> : (
                                    <ScrollArea className="h-64 border rounded-md">
                                        <div className="p-4 space-y-2">
                                            <div className="flex items-center space-x-2"><Checkbox id="select-all-planner" checked={selectedAssetIds.length === equipmentForPlanner.length} onCheckedChange={(checked) => setSelectedAssetIds(checked ? equipmentForPlanner.map(item => item.id!) : [])} /><Label htmlFor="select-all-planner" className="font-semibold">Seleccionar todos ({selectedAssetIds.length}/{equipmentForPlanner.length})</Label></div>
                                            <Separator />
                                            {equipmentForPlanner.map(item => (
                                                <div key={item.id} className="flex items-center space-x-2"><Checkbox id={item.id} checked={selectedAssetIds.includes(item.id!)} onCheckedChange={(checked) => setSelectedAssetIds(prev => checked ? [...prev, item.id!] : prev.filter(id => id !== item.id!))} /><Label htmlFor={item.id} className="text-sm font-normal">{item.nombreEquipo} (Usuario: {item.usuarioAsignado || 'N/A'})</Label></div>
                                            ))}
                                        </div>
                                    </ScrollArea>
                                )}
                            </div>
                        )}
                        
                        {plannerStep === 'view_plan' && (
                            <div className="py-4 space-y-4 max-h-[60vh] overflow-y-auto pr-4">
                                {isGeneratingPlan ? <div className="flex justify-center items-center h-48"><Loader2 className="h-8 w-8 animate-spin" /></div> : generatedPlan ? (
                                    <>
                                        <h3 className="font-bold text-lg">{generatedPlan.title}</h3>
                                        <p className="text-sm bg-muted p-3 rounded-md">{generatedPlan.summary}</p>
                                        <div><h4 className="font-semibold mb-2">Tareas Recomendadas:</h4><ul className="list-disc list-inside space-y-1 text-sm">{generatedPlan.tasks.map((task, index) => <li key={index}>{task}</li>)}</ul></div>
                                    </>
                                ) : null}
                            </div>
                        )}

                        <DialogFooter>
                            {plannerStep === 'select_location' && ( <><DialogClose asChild><Button type="button" variant="ghost">Cancelar</Button></DialogClose></> )}
                            {plannerStep === 'select_equipment' && ( <><Button type="button" variant="ghost" onClick={() => setPlannerStep('select_location')}>Volver</Button><Button onClick={handleGeneratePlanWithSelection} disabled={isGeneratingPlan || selectedAssetIds.length === 0}>{isGeneratingPlan ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Wand2 className="mr-2 h-4 w-4"/>}Generar Plan ({selectedAssetIds.length})</Button></> )}
                            {plannerStep === 'view_plan' && ( <><Button type="button" variant="ghost" onClick={() => setPlannerStep('select_equipment')}>Volver</Button><Button onClick={handleApplyPlan}>Aplicar Plan</Button></> )}
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
                <Button onClick={() => quickTaskForm.reset()} className="h-10">
                    <PlusCircle className="mr-2 h-4 w-4" /> Agregar Tarea
                </Button>
            </div>
        </PageHeader>
        <Card className="bg-white p-6 rounded-2xl shadow-lg border-blue-100">
          <Form {...quickTaskForm}>
            <form onSubmit={quickTaskForm.handleSubmit(handleCreateQuickTask)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
                    <FormField control={quickTaskForm.control} name="title" render={({ field }) => (
                         <FormItem>
                            <FormLabel>Título / Actividad</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar actividad..." /></SelectTrigger></FormControl>
                                <SelectContent>
                                    {activityOptions.map(option => (
                                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FormMessage/>
                         </FormItem>
                    )} />
                     <FormField control={quickTaskForm.control} name="regional" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Regional</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value || ''}>
                                <FormControl>
                                    <SelectTrigger><SelectValue placeholder="Seleccionar Regional..." /></SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {regionalOptions.map(option => (
                                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )} />
                     <FormField
                        control={quickTaskForm.control}
                        name="municipio"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Municipio</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value || ''} disabled={!watchedRegional}>
                                    <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Seleccionar Municipio..." />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        <ScrollArea className="h-60">
                                            {municipioOptions.map(option => (
                                                <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                            ))}
                                        </ScrollArea>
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
                 <FormField control={quickTaskForm.control} name="observaciones" render={({ field }) => (
                    <FormItem><FormLabel>Observaciones</FormLabel><FormControl><Textarea {...field} placeholder="Añade aquí el resumen y tareas del plan generado por la IA o cualquier otra nota relevante." /></FormControl><FormMessage /></FormItem>
                )} />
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
                        <MaintenanceTaskColumn status="Pendiente" tasks={tasksByStatus['Pendiente']} users={users} onCardClick={setSelectedTask} isAdmin={isAdmin} onDelete={setDeletingTaskId}/>
                        <MaintenanceTaskColumn status="En Progreso" tasks={tasksByStatus['En Progreso']} users={users} onCardClick={setSelectedTask} isAdmin={isAdmin} onDelete={setDeletingTaskId} />
                        <MaintenanceTaskColumn status="Realizado" tasks={tasksByStatus['Realizado']} users={users} onCardClick={setSelectedTask} isAdmin={isAdmin} onDelete={setDeletingTaskId} />
                        <MaintenanceTaskColumn status="Reprogramado" tasks={tasksByStatus['Reprogramado']} users={users} onCardClick={setSelectedTask} isAdmin={isAdmin} onDelete={setDeletingTaskId} />
                        <MaintenanceTaskColumn status="Cancelado" tasks={tasksByStatus['Cancelado']} users={users} onCardClick={setSelectedTask} isAdmin={isAdmin} onDelete={setDeletingTaskId} />
                    </div>
                  </DndContext>
                )}
            </TabsContent>
            <TabsContent value="schedule" className="mt-4">
                <MaintenanceSchedule equipos={equiposParaCronograma} onSedeClick={(sede) => setSedeGestion(sede)} panicMode={panicMode} overdueItems={overdueMaintenance.map(item => item.id)} />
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
            <DialogContent className="max-w-3xl">
                {selectedTask && (
                    <TaskForm
                        task={selectedTask as TaskData & { id: string }}
                        onSuccess={handleSuccess}
                        userId={user?.uid}
                    />
                )}
            </DialogContent>
        </Dialog>
         <AlertDialog open={!!deletingTaskId} onOpenChange={(open) => !open && setDeletingTaskId(null)}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Esta acción no se puede deshacer. Se eliminará la tarea permanentemente.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <ShadcnAlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDeleteTask} className="bg-destructive hover:bg-destructive/90" disabled={isSaving}>
                        {isSaving && <Loader2 className="animate-spin mr-2"/>}
                        Eliminar
                    </AlertDialogAction>
                </ShadcnAlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
        <Dialog open={isPlannerOpen} onOpenChange={(open) => { if (!open) resetPlanner(); setIsPlannerOpen(open); }}>
            <DialogContent className="max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Generador de Plan de Mantenimiento con IA</DialogTitle>
                    <DialogDescription>
                        {plannerStep === 'select_location' && 'Selecciona una región y municipio para buscar equipos que requieran atención.'}
                        {plannerStep === 'select_equipment' && `Se encontraron ${equipmentForPlanner.length} equipos. Selecciona cuáles incluir en el plan.`}
                        {plannerStep === 'view_plan' && 'Revisa el plan sugerido por la IA.'}
                    </DialogDescription>
                </DialogHeader>

                {plannerStep === 'select_location' && (
                    <div className="py-4 space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                             <div>
                                <Label>Regional</Label>
                                <Select value={plannerRegion} onValueChange={(value) => { setPlannerRegion(value); setPlannerMunicipio('');}}>
                                    <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                                    <SelectContent>
                                        {regionalOptions.map(option => ( <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem> ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <Label>Municipio</Label>
                                <Select value={plannerMunicipio} onValueChange={setPlannerMunicipio} disabled={!plannerRegion}>
                                    <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                                    <SelectContent>
                                        <ScrollArea className="h-60">
                                            {plannerMunicipioOptions.map(option => ( <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>))}
                                        </ScrollArea>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </div>
                )}
                
                {plannerStep === 'select_equipment' && (
                    <div className="py-4 space-y-4">
                        {isFetchingOverdue ? <div className="flex justify-center items-center h-48"><Loader2 className="h-8 w-8 animate-spin" /></div> : (
                            <ScrollArea className="h-64 border rounded-md">
                                <div className="p-4 space-y-2">
                                    <div className="flex items-center space-x-2"><Checkbox id="select-all-planner" checked={selectedAssetIds.length === equipmentForPlanner.length} onCheckedChange={(checked) => setSelectedAssetIds(checked ? equipmentForPlanner.map(item => item.id!) : [])} /><Label htmlFor="select-all-planner" className="font-semibold">Seleccionar todos ({selectedAssetIds.length}/{equipmentForPlanner.length})</Label></div>
                                    <Separator />
                                    {equipmentForPlanner.map(item => (
                                        <div key={item.id} className="flex items-center space-x-2"><Checkbox id={item.id} checked={selectedAssetIds.includes(item.id!)} onCheckedChange={(checked) => setSelectedAssetIds(prev => checked ? [...prev, item.id!] : prev.filter(id => id !== item.id!))} /><Label htmlFor={item.id} className="text-sm font-normal">{item.nombreEquipo} (Usuario: {item.usuarioAsignado || 'N/A'})</Label></div>
                                    ))}
                                </div>
                            </ScrollArea>
                        )}
                    </div>
                )}
                
                {plannerStep === 'view_plan' && (
                    <div className="py-4 space-y-4 max-h-[60vh] overflow-y-auto pr-4">
                        {isGeneratingPlan ? <div className="flex justify-center items-center h-48"><Loader2 className="h-8 w-8 animate-spin" /></div> : generatedPlan ? (
                            <>
                                <h3 className="font-bold text-lg">{generatedPlan.title}</h3>
                                <p className="text-sm bg-muted p-3 rounded-md">{generatedPlan.summary}</p>
                                <div><h4 className="font-semibold mb-2">Tareas Recomendadas:</h4><ul className="list-disc list-inside space-y-1 text-sm">{generatedPlan.tasks.map((task, index) => <li key={index}>{task}</li>)}</ul></div>
                            </>
                        ) : null}
                    </div>
                )}

                <DialogFooter>
                    {plannerStep === 'select_location' && ( <><DialogClose asChild><Button type="button" variant="ghost">Cancelar</Button></DialogClose></> )}
                    {plannerStep === 'select_equipment' && ( <><Button type="button" variant="ghost" onClick={() => setPlannerStep('select_location')}>Volver</Button><Button onClick={handleGeneratePlanWithSelection} disabled={isGeneratingPlan || selectedAssetIds.length === 0}>{isGeneratingPlan ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Wand2 className="mr-2 h-4 w-4"/>}Generar Plan ({selectedAssetIds.length})</Button></> )}
                    {plannerStep === 'view_plan' && ( <><Button type="button" variant="ghost" onClick={() => setPlannerStep('select_equipment')}>Volver</Button><Button onClick={handleApplyPlan}>Aplicar Plan</Button></> )}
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
