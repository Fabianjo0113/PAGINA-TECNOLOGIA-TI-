
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { type MantenimientoProgramadoData, type InventarioEquipoData, type TaskData, MaintenancePlanInputSchema, MaintenanceEquipmentItemSchema, type MaintenancePlan, TaskSchema } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { format, addMonths, differenceInDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { Loader2, PlusCircle, Wand2, Search, Calendar, FileText, Settings, Eye, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger, DialogClose } from '@/components/ui/dialog';
import { saveMaintenanceVisit, getMaintenanceVisits, updateMantenimientoProgramado, checkOverdueMaintenance, deleteMaintenanceVisit, generateOverdueMaintenanceTasks } from '@/lib/actions/maintenance-schedule';
import { useToast } from '@/hooks/use-toast';
import { useInventory, InventoryProvider } from '@/contexts/inventory-context';
import { useAuth } from '@/hooks/use-auth';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/page-header';
import { DatePicker } from '@/components/ui/date-picker';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter as ShadcnAlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useRouter } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppShell } from '@/components/app-shell';
import { DndContext, closestCenter, type DragEndEvent, useSensor, useSensors, PointerSensor } from '@dnd-kit/core';
import { getUsers, getRoleById, getRolesAndPermissions } from '@/lib/actions/users';
import type { UserProfileData } from '@/lib/schema';
import { viaticoDescriptionOptions } from '@/lib/viaticos-data';
import { Checkbox } from '@/components/ui/checkbox';
import { TaskForm } from '@/components/tasks/task-form';
import { TaskColumn } from '@/components/tasks/task-column';
import { getTasks, updateTask, saveTask as saveNewTask } from '@/lib/actions/tasks';
import { generateMaintenancePlan } from '@/ai/flows/generate-maintenance-plan';
import { Separator } from '@/components/ui/separator';
import { regions, bolivarNorteMunicipios, bolivarCentroMunicipios, bolivarSurMunicipios, cordobaBajoSinuMunicipios, cordobaAltoSinuMunicipios } from '@/lib/regional-data';
import { Badge } from '@/components/ui/badge';

function PlaneadorPageComponent() {
    const { products: inventario, loading: inventoryLoading, sedes } = useInventory();
    const [tasks, setTasks] = useState<(TaskData & { id: string})[]>([]);
    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [selectedTask, setSelectedTask] = useState<(TaskData & { id: string }) | null>(null);
    const { toast } = useToast();
    const { user, userProfile } = useAuth();
    const [users, setUsers] = useState<UserProfileData[]>([]);
    const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);
    const isAdmin = userProfile?.role?.includes('admin') || userProfile?.role?.includes('lider_proceso');

    const [isPlannerOpen, setIsPlannerOpen] = useState(false);
    const [plannerStep, setPlannerStep] = useState<'select_location' | 'select_equipment' | 'view_plan'>('select_location');
    const [plannerRegion, setPlannerRegion] = useState('');
    const [plannerMunicipio, setPlannerMunicipio] = useState('');
    const [equipmentForPlanner, setEquipmentForPlanner] = useState<(InventarioEquipoData & { id: string })[]>([]);
    const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);
    const [isFetchingEquipment, setIsFetchingEquipment] = useState(false);
    const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
    const [generatedPlan, setGeneratedPlan] = useState<MaintenancePlan | null>(null);
    const [isQuickTaskFormOpen, setIsQuickTaskFormOpen] = useState(false);

    const quickTaskForm = useForm<TaskData>({
        resolver: zodResolver(TaskSchema),
        defaultValues: { status: 'PENDIENTE', priority: 'MEDIA' },
    });

    const fetchAllData = useCallback(async () => {
        setLoading(true);
        const [tasksData, usersData] = await Promise.all([
            getTasks(),
            getUsers(),
        ]);
        setTasks(tasksData || []);
        setUsers(usersData);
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

    const handleMunicipioSelect = (municipio: string) => {
        if (!municipio) {
            setEquipmentForPlanner([]);
            setPlannerMunicipio('');
            return;
        }
        setPlannerMunicipio(municipio);
        setIsFetchingEquipment(true);
        const normalizeText = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
        const normalizedMunicipio = normalizeText(municipio);
        
        const filteredEquipment = inventario.filter(item => {
            const itemLocation = item.ubicacion || item.sede;
            return itemLocation && normalizeText(itemLocation) === normalizedMunicipio && (item.estado === 'ASIGNADO' || item.estado === 'Activo');
        });
        
        const equipmentToSelectByDefault = filteredEquipment.filter(item => {
            const lastMaintenance = item.ultimoEscaneo ? new Date(item.ultimoEscaneo) : null;
            const daysSinceLastScan = lastMaintenance ? differenceInDays(new Date(), lastMaintenance) : Infinity;
            return daysSinceLastScan >= 180;
        });

        setEquipmentForPlanner(filteredEquipment);
        setSelectedAssetIds(equipmentToSelectByDefault.map(e => e.id!));
        setIsFetchingEquipment(false);
        setPlannerStep('select_equipment');
    };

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
                equipment: selectedEquipment.map(e => ({ id: e.id!, nombreEquipo: e.nombreEquipo || e.nombre || 'N/A', usuarioAsignado: e.usuarioAsignado || 'N/A', ubicacion: e.ubicacion || 'N/A', serial: e.serial || 'N/A' }))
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
        quickTaskForm.reset({
            title: generatedPlan.title,
            description: taskDescription,
            assetIds: selectedAssetIds,
            status: 'PENDIENTE',
            priority: 'MEDIA',
        });
        setIsPlannerOpen(false);
        setIsQuickTaskFormOpen(true);
    };

    const handleSaveQuickTask = async (data: TaskData) => {
        if (!user) return;
        setIsSaving(true);
        const result = await saveNewTask(data, user.uid);
        setIsSaving(false);

        if (result.success) {
            toast({ title: 'Tarea Rápida Creada', description: 'La tarea ha sido añadida al tablero.' });
            setIsQuickTaskFormOpen(false);
            fetchAllData();
        } else {
            toast({ title: 'Error', description: result.error || 'No se pudo crear la tarea.', variant: 'destructive' });
        }
    };


    const handleStatusChange = async (id: string, newStatus: TaskData['status']) => {
        if (!user) return;
        const result = await updateTask(id, { status: newStatus }, user.uid);
        if(result.success) {
            toast({ title: "Tarea actualizada", description: `La tarea se movió a "${newStatus}".` });
            fetchAllData();
        } else {
            toast({ title: "Error", description: result.error || "No se pudo actualizar la tarea.", variant: 'destructive' });
        }
    };
    
    const tasksByStatus = useMemo(() => {
        const grouped: { [key: string]: (TaskData & { id: string })[] } = { "PENDIENTE": [], "EN CURSO": [], "EN ESPERA": [], "COMPLETADO": [] };
        (tasks || []).forEach(task => {
            const status = task.status || 'PENDIENTE';
            if (grouped[status]) {
                grouped[status].push(task);
            }
        });
        return grouped;
    }, [tasks]);

    const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event;
        if (!over) return;
        const newStatus = over.id as TaskData['status'];
        const taskId = active.id as string;
        const task = tasks.find(t => t.id === taskId);
        if (task && task.status !== newStatus) {
            await handleStatusChange(taskId, newStatus);
        }
    };
    
    const handleSuccess = () => {
        setSelectedTask(null);
        fetchAllData();
    };

    const handleDeleteTask = async () => {
        // Deletion logic would go here
    };
    
    const regionalOptions = useMemo(() => {
        return regions.flatMap(region => {
            if (region.subRegions) {
                return region.subRegions.map(sub => ({ label: sub.name, value: sub.name }));
            }
            if (region.slug === 'general' || region.slug === 'oficina-central' || region.slug === 'bogota') {
                return [];
            }
            return { label: region.name, value: region.name };
        }).sort((a,b) => a.label.localeCompare(b.label));
    }, []);

    const filteredSedes = useMemo(() => {
        if (!plannerRegion) return [];
        const normalize = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
        const normalizedRegion = normalize(plannerRegion);

        const regionConfig = regions.find(r => normalize(r.name) === normalizedRegion) || regions.find(r => r.subRegions?.some(sub => normalize(sub.name) === normalizedRegion));
        
        let municipiosPermitidos: string[] = [];

        if (regionConfig && regionConfig.name === 'BOLÍVAR') {
             if (normalizedRegion === 'BOLIVAR NORTE') municipiosPermitidos = bolivarNorteMunicipios;
             else if (normalizedRegion === 'BOLIVAR CENTRO') municipiosPermitidos = bolivarCentroMunicipios;
             else if (normalizedRegion === 'BOLIVAR SUR') municipiosPermitidos = bolivarSurMunicipios;
             else municipiosPermitidos = [...bolivarNorteMunicipios, ...bolivarCentroMunicipios, ...bolivarSurMunicipios];
        } else if (regionConfig && regionConfig.name === 'CÓRDOBA') {
             if (normalizedRegion === 'CÓRDOBA BAJO SINÚ') municipiosPermitidos = cordobaBajoSinuMunicipios;
             else if (normalizedRegion === 'CÓRDOBA ALTO SINÚ') municipiosPermitidos = cordobaAltoSinuMunicipios;
             else municipiosPermitidos = [...cordobaBajoSinuMunicipios, ...cordobaAltoSinuMunicipios];
        } else if (regionConfig) {
             return sedes.filter(sede => normalize(sede.regional || '') === normalize(regionConfig.name));
        }

        if (municipiosPermitidos.length > 0) {
            const municipiosSet = new Set(municipiosPermitidos.map(normalize));
            return sedes.filter(sede => municipiosSet.has(normalize(sede.municipio)));
        }
        
        return sedes.filter(sede => normalize(sede.regional || '') === normalizedRegion);
    }, [sedes, plannerRegion]);

    const areAllSelected = equipmentForPlanner.length > 0 && selectedAssetIds.length === equipmentForPlanner.length;
    const areSomeSelected = selectedAssetIds.length > 0 && selectedAssetIds.length < equipmentForPlanner.length;

    const handleSelectAll = (checked: boolean) => {
        if (checked) {
            setSelectedAssetIds(equipmentForPlanner.map(e => e.id!));
        } else {
            setSelectedAssetIds([]);
        }
    };
    
    const handleSelectAsset = (assetId: string, checked: boolean) => {
        setSelectedAssetIds(prev => 
            checked ? [...prev, assetId] : prev.filter(id => id !== assetId)
        );
    };

    return (
      <div className="space-y-6">
        <PageHeader 
            title="Planeador de Operaciones"
            description="Organiza y da seguimiento a las visitas y tareas del equipo de soporte."
        >
          <div className="flex gap-2">
            <Dialog open={isPlannerOpen} onOpenChange={(open) => { setIsPlannerOpen(open); if (!open) resetPlanner(); }}>
              <DialogTrigger asChild>
                  <Button variant="outline"><Wand2 className="mr-2 h-4 w-4"/> Generar Plan con IA</Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl">
                  {plannerStep === 'select_location' && (
                    <>
                        <DialogHeader><DialogTitle>Generador de Plan de Mantenimiento</DialogTitle><DialogDescription>Paso 1: Selecciona la ubicación para la visita.</DialogDescription></DialogHeader>
                        <div className="py-4 grid grid-cols-2 gap-4">
                            <div className="space-y-1">
                                <Label>Regional</Label>
                                 <Select onValueChange={setPlannerRegion} value={plannerRegion}>
                                    <SelectTrigger><SelectValue placeholder="Seleccionar..."/></SelectTrigger>
                                    <SelectContent>
                                        {regionalOptions.map(r => (
                                             <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1">
                                <Label>Municipio</Label>
                                <Select onValueChange={handleMunicipioSelect} value={plannerMunicipio} disabled={!plannerRegion}>
                                    <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                                    <SelectContent>
                                        {filteredSedes.map(s => <SelectItem key={s.id} value={s.municipio}>{s.municipio}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <DialogFooter><Button onClick={() => handleMunicipioSelect(plannerMunicipio)} disabled>Continuar</Button></DialogFooter>
                    </>
                  )}
                  {plannerStep === 'select_equipment' && (
                     <>
                        <DialogHeader><DialogTitle>Paso 2: Selecciona Equipos</DialogTitle><DialogDescription>Se encontraron {equipmentForPlanner.length} equipos en {plannerMunicipio}. Selecciona los que deseas incluir en el plan.</DialogDescription></DialogHeader>
                         <div className="flex items-center space-x-2 p-2 border-b">
                            <Checkbox 
                                id="select-all-planner" 
                                checked={areAllSelected} 
                                onCheckedChange={handleSelectAll}
                            />
                            <label htmlFor="select-all-planner" className="text-sm font-medium">
                                Seleccionar Todo ({selectedAssetIds.length} / {equipmentForPlanner.length})
                            </label>
                        </div>
                        <ScrollArea className="h-72"><div className="p-4 space-y-2">{isFetchingEquipment ? <Loader2 className="animate-spin" /> : equipmentForPlanner.map(item => {
                             const lastMaintenance = item.ultimoEscaneo ? new Date(item.ultimoEscaneo) : null;
                             const daysSinceLastScan = lastMaintenance ? differenceInDays(new Date(), lastMaintenance) : Infinity;
                             const isRecentlyMaintained = daysSinceLastScan < 180;
                            return (
                                <div key={item.id} className={cn("flex items-center space-x-3 p-2 rounded-md", isRecentlyMaintained && "opacity-60")}>
                                    <Checkbox id={`check-${item.id}`} checked={selectedAssetIds.includes(item.id!)} onCheckedChange={(checked) => handleSelectAsset(item.id!, !!checked)} />
                                    <label htmlFor={`check-${item.id}`} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex-grow">
                                        {item.nombreEquipo} (S/N: {item.serial || 'N/A'})
                                        <span className="text-muted-foreground ml-2"> - {item.usuarioAsignado || 'Sin asignar'}</span>
                                    </label>
                                    {isRecentlyMaintained && (
                                        <Badge variant="outline" className="text-green-600 border-green-600 text-xs">Atendido</Badge>
                                    )}
                                </div>
                            )
                        })}</div></ScrollArea>
                        <DialogFooter><Button onClick={() => setPlannerStep('select_location')} variant="outline">Atrás</Button><Button onClick={handleGeneratePlanWithSelection} disabled={isGeneratingPlan || selectedAssetIds.length === 0}>{isGeneratingPlan && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}Generar Plan</Button></DialogFooter>
                    </>
                  )}
                  {plannerStep === 'view_plan' && (
                     <>
                        <DialogHeader><DialogTitle>Paso 3: Revisa el Plan Generado</DialogTitle><DialogDescription>La IA ha creado el siguiente plan para los {selectedAssetIds.length} equipos seleccionados en {plannerMunicipio}.</DialogDescription></DialogHeader>
                        <div className="py-4 space-y-4">{isGeneratingPlan ? <Loader2 className="animate-spin" /> : generatedPlan ? (
                            <Card><CardHeader><CardTitle>{generatedPlan.title}</CardTitle><CardDescription>{generatedPlan.summary}</CardDescription></CardHeader><CardContent className="space-y-2 text-sm"><p className="font-semibold">Tareas Sugeridas:</p><ul className="list-disc list-inside space-y-1 text-muted-foreground">{generatedPlan.tasks.map((task, i) => <li key={i}>{task}</li>)}</ul></CardContent></Card>
                        ) : <p>No se pudo generar un plan.</p>}</div>
                        <DialogFooter><Button onClick={() => setPlannerStep('select_equipment')} variant="outline">Atrás</Button><Button onClick={handleApplyPlan} disabled={!generatedPlan}>Aplicar Plan y Crear Tarea</Button></DialogFooter>
                    </>
                  )}
              </DialogContent>
            </Dialog>
            <Dialog open={isQuickTaskFormOpen} onOpenChange={setIsQuickTaskFormOpen}>
              <DialogContent>
                  <DialogHeader><DialogTitle>Crear Tarea Rápida desde Plan</DialogTitle></DialogHeader>
                  <Form {...quickTaskForm}>
                    <form onSubmit={quickTaskForm.handleSubmit(handleSaveQuickTask)} className="space-y-4">
                        <FormField control={quickTaskForm.control} name="title" render={({ field }) => (<FormItem><FormLabel>Título</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)} />
                        <FormField control={quickTaskForm.control} name="description" render={({ field }) => (<FormItem><FormLabel>Descripción (generada por IA)</FormLabel><FormControl><Textarea {...field} rows={6} /></FormControl></FormItem>)} />
                        <p className="text-sm">Equipos asociados: {quickTaskForm.getValues('assetIds')?.length || 0}</p>
                        <DialogFooter><Button type="button" variant="ghost" onClick={() => setIsQuickTaskFormOpen(false)}>Cancelar</Button><Button type="submit" disabled={isSaving}>Crear Tarea</Button></DialogFooter>
                    </form>
                  </Form>
              </DialogContent>
            </Dialog>
            <Button onClick={() => setSelectedTask({} as any)} className="h-10">
                <PlusCircle className="mr-2 h-4 w-4" /> Agregar Tarea
            </Button>
          </div>
        </PageHeader>
        
        {loading ? <div className="h-64 flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin"/></div> : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <div className="flex gap-4 h-full overflow-x-auto pb-4">
                <TaskColumn status="PENDIENTE" tasks={tasksByStatus['PENDIENTE']} users={users} inventory={inventario} onCardClick={setSelectedTask}/>
                <TaskColumn status="EN CURSO" tasks={tasksByStatus['EN CURSO']} users={users} inventory={inventario} onCardClick={setSelectedTask} />
                <TaskColumn status="EN ESPERA" tasks={tasksByStatus['EN ESPERA']} users={users} inventory={inventario} onCardClick={setSelectedTask} />
                <TaskColumn status="COMPLETADO" tasks={tasksByStatus['COMPLETADO']} users={users} inventory={inventario} onCardClick={setSelectedTask} />
            </div>
          </DndContext>
        )}
        
        <Dialog open={selectedTask !== null} onOpenChange={(open) => !open && setSelectedTask(null)}>
            <DialogContent className="max-w-3xl">
                {selectedTask && (
                    <TaskForm
                        task={Object.keys(selectedTask).length > 0 ? selectedTask : null}
                        onSuccess={handleSuccess}
                        userId={user?.uid}
                    />
                )}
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
    );
}
