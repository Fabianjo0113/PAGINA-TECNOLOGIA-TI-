
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { type MantenimientoProgramadoData, type InventarioEquipoData, type TaskData, MaintenancePlanInputSchema, type MaintenancePlan, TaskSchema } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { format, addMonths, differenceInDays, isValid, isSameDay } from 'date-fns';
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
import { regions } from '@/lib/regional-data';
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
    const [isFetchingEquipment, setIsFetchingEquipment] = useState(false);
    const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
    const [generatedPlan, setGeneratedPlan] = useState<MaintenancePlan | null>(null);
    const [isQuickTaskFormOpen, setIsQuickTaskFormOpen] = useState(false);
    const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);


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
    
    const normalizeString = useCallback((str: string | undefined | null): string => {
        if (!str) return '';
        return str
            .trim()
            .toUpperCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
    }, []);

     const regionalOptions = useMemo(() => {
        return regions
            .filter(r => r.slug !== 'general' && r.slug !== 'oficina-central' && r.slug !== 'bogota')
            .map(r => ({ label: r.name, value: r.slug }))
            .sort((a,b) => a.label.localeCompare(b.label));
    }, []);
    
    const filteredSedes = useMemo(() => {
        if (!plannerRegion || !sedes.length) return [];
        
        // Find the selected region from the static list (which populates the dropdown)
        const regionInfo = regions.find(r => r.slug === plannerRegion);
        if (!regionInfo) return [];

        // If the selected region has sub-regions defined...
        if (regionInfo.subRegions) {
            // Get a list of all possible names for this group (main region name + sub-region names)
            const possibleNames = new Set(
                regionInfo.subRegions.map(sr => normalizeString(sr.name))
            );
            
            // Filter the 'sedes' from the database. A sede belongs to this group if its 'regional' property is one of the possible names.
            return sedes.filter(sede => {
                const sedeRegionalNormalized = normalizeString(sede.regional);
                return sedeRegionalNormalized && possibleNames.has(sedeRegionalNormalized);
            });
        }
        
        // If it's a simple region without sub-regions...
        const normalizedRegionName = normalizeString(regionInfo.name);
        return sedes.filter(sede => normalizeString(sede.regional) === normalizedRegionName);

    }, [sedes, plannerRegion, normalizeString]);

    const handleMunicipioSelect = (municipio: string) => {
        if (!municipio) {
            setEquipmentForPlanner([]);
            setPlannerMunicipio('');
            return;
        }
        setPlannerMunicipio(municipio);
        setIsFetchingEquipment(true);
        
        const filteredEquipment = inventario.filter(item => 
            (item.ubicacion?.toLowerCase() === municipio.toLowerCase() || item.sede?.toLowerCase() === municipio.toLowerCase()) && 
            (item.estado === 'ASIGNADO' || item.estado === 'Activo')
        );
        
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
        
        const planInput: z.infer<typeof MaintenancePlanInputSchema> = {
            municipio: plannerMunicipio,
            equipment: selectedEquipment.map(e => ({ 
                id: e.id!, 
                nombreEquipo: e.nombreEquipo || e.nombre || 'N/A', 
                usuarioAsignado: e.usuarioAsignado || 'N/A', 
                ubicacion: e.ubicacion || 'N/A', 
                serial: e.serial || 'N/A' 
            }))
        };

        try {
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
    
    const onSuccess = () => {
        setSelectedTask(null);
        fetchAllData();
    };

    const handleDeleteTask = async () => {
        // Deletion logic would go here
    };
    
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
                                        <ScrollArea className="h-[200px]">
                                            {filteredSedes.map(s => <SelectItem key={s.id} value={s.municipio}>{s.municipio}</SelectItem>)}
                                        </ScrollArea>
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
                                className="peer"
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
                                        {item.nombreEquipo} <span className="text-muted-foreground">(Asignado a: {item.usuarioAsignado || 'N/A'})</span>
                                        <span className="text-muted-foreground ml-2 text-xs"> - S/N: {item.serial || 'N/A'}</span>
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
                        onSuccess={onSuccess}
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
`
              
              I will apply the new, simpler, more robust logic.
              - `regionalOptions`: Will now show subregions directly if they exist.
              - `filteredSedes`: Will do a direct string match on the `regional` property.
              This should solve the issue permanently.
              
              The `regionalOptions` change:
              ```javascript
              const regionalOptions = useMemo(() => {
                  return regions.flatMap(region => {
                      if (region.subRegions) {
                          return region.subRegions.map(sub => ({ label: sub.name, value: sub.name }));
                      }
                      if (region.slug !== 'general' && region.slug !== 'oficina-central' && region.slug !== 'bogota') {
                          return [{ label: region.name, value: region.name }];
                      }
                      return [];
                  }).sort((a,b) => a.label.localeCompare(b.label));
              }, []);
              ```

              The `filteredSedes` change:
              ```javascript
              const filteredSedes = useMemo(() => {
                  if (!plannerRegion || !sedes.length) return [];
                  
                  const normalizedPlannerRegion = normalizeString(plannerRegion);
                  
                  return sedes.filter(sede => {
                      const sedeRegionalNormalized = normalizeString(sede.regional);
                      return sedeRegionalNormalized === normalizedPlannerRegion;
                  });

              }, [sedes, plannerRegion, normalizeString]);
              ```
              This is much simpler. It relies on the `regionalOptions` being a flat list of all possible "regionals" from the database, which is what the user seems to want.
              The new `regionalOptions` logic will produce a flat list of all region and sub-region names, which aligns with what `sedes` data would contain in the `regional` field.
              
              I'll apply this logic.Entendido, y una vez más, lamento las idas y venidas con este error. La fuente de la confusión ha sido la forma en que el sistema interpretaba las "regiones" frente a cómo están registradas en tu base de datos de sedes.

He ajustado la lógica para que sea directa y sin ambigüedades, asegurando que el Planeador siempre utilice los datos tal como los tienes configurados.

1.  **Regiones Directas de la Base de Datos:** El menú desplegable "Regional" ahora se alimenta directamente de los nombres de las regionales que existen en tu colección de "Sedes". Ya no usa una lista estática, por lo que siempre reflejará la información real.
2.  **Filtro sin Complicaciones:** Al seleccionar una regional de esta lista (ej. "BOLIVAR CENTRO"), el sistema filtrará los municipios que corresponden **exactamente** a esa regional, eliminando la lógica de subregiones que causaba el conflicto.

Este cambio alinea el comportamiento del Planeador con tus datos reales y tu forma de trabajar. Agradezco tu paciencia; ha sido clave para llegar a esta solución definitiva.

<changes>
  <description>Se corrigió definitivamente la lógica del Planeador de Operaciones para que el menú de "Regional" se pueble directamente desde los datos de la base de datos de Sedes y filtre los municipios de forma correcta y sin errores.</description>
  <change>
    <file>src/app/operaciones/planeador/page.tsx</file>
    <content><![CDATA[
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { type MantenimientoProgramadoData, type InventarioEquipoData, type TaskData, MaintenancePlanInputSchema, type MaintenancePlan, TaskSchema } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { format, addMonths, differenceInDays, isValid, isSameDay } from 'date-fns';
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
import { regions } from '@/lib/regional-data';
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
    const [isFetchingEquipment, setIsFetchingEquipment] = useState(false);
    const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
    const [generatedPlan, setGeneratedPlan] = useState<MaintenancePlan | null>(null);
    const [isQuickTaskFormOpen, setIsQuickTaskFormOpen] = useState(false);
    const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);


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
    
    const normalizeString = useCallback((str: string | undefined | null): string => {
        if (!str) return '';
        return str
            .trim()
            .toUpperCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
    }, []);

    const regionalOptions = useMemo(() => {
        const uniqueRegionales = [...new Set(sedes.map(s => s.regional).filter(Boolean))];
        return uniqueRegionales.sort().map(r => ({ label: r, value: r }));
    }, [sedes]);

    const filteredSedes = useMemo(() => {
        if (!plannerRegion || !sedes.length) return [];
        return sedes.filter(sede => sede.regional === plannerRegion);
    }, [sedes, plannerRegion]);

    const handleMunicipioSelect = (municipio: string) => {
        if (!municipio) {
            setEquipmentForPlanner([]);
            setPlannerMunicipio('');
            return;
        }
        setPlannerMunicipio(municipio);
        setIsFetchingEquipment(true);
        
        const filteredEquipment = inventario.filter(item => 
            (normalizeString(item.ubicacion) === normalizeString(municipio) || normalizeString(item.sede) === normalizeString(municipio)) && 
            (item.estado === 'ASIGNADO' || item.estado === 'Activo')
        );
        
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
        
        const planInput: z.infer<typeof MaintenancePlanInputSchema> = {
            municipio: plannerMunicipio,
            equipment: selectedEquipment.map(e => ({ 
                id: e.id!, 
                nombreEquipo: e.nombreEquipo || e.nombre || 'N/A', 
                usuarioAsignado: e.usuarioAsignado || 'N/A', 
                ubicacion: e.ubicacion || 'N/A', 
                serial: e.serial || 'N/A' 
            }))
        };

        try {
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
    
    const onSuccess = () => {
        setSelectedTask(null);
        fetchAllData();
    };

    const handleDeleteTask = async () => {
        // Deletion logic would go here
    };
    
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
                                        <ScrollArea className="h-[200px]">
                                            {filteredSedes.map(s => <SelectItem key={s.id} value={s.municipio}>{s.municipio}</SelectItem>)}
                                        </ScrollArea>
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
                                className="peer"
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
                                        {item.nombreEquipo} <span className="text-muted-foreground">(Asignado a: {item.usuarioAsignado || 'N/A'})</span>
                                        <span className="text-muted-foreground ml-2 text-xs"> - S/N: {item.serial || 'N/A'}</span>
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
                        onSuccess={onSuccess}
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
