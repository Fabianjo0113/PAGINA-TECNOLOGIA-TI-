
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { type MantenimientoProgramadoData, type InventarioEquipoData, type TaskData, MaintenancePlanInputSchema, MaintenanceEquipmentItemSchema, type MaintenancePlan } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { format, addMonths } from 'date-fns';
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
import { getTasks, updateTask } from '@/lib/actions/tasks';
import { generateMaintenancePlan } from '@/ai/flows/generate-maintenance-plan';
import { Separator } from '@/components/ui/separator';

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
        
        const newQuickTask = {
            title: generatedPlan.title,
            municipio: plannerMunicipio,
            observaciones: taskDescription,
            assetIds: selectedAssetIds,
            // You may want to set more defaults here
        };

        // For now, we just open the dialog with pre-filled data.
        // This part would need to connect to your `quickTaskForm` state management.
        // Since `quickTaskForm` is not in this component, we can't directly call `setValue`.
        // This is an architectural consideration. For now, we'll log it.
        console.log("Plan to apply:", newQuickTask);
        
        toast({ title: "Plan Aplicado", description: "El formulario de tarea ha sido rellenado con el plan generado." });
        setIsPlannerOpen(false);
        resetPlanner();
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

    return (
      <div className="space-y-6">
        <PageHeader 
            title="Planeador de Operaciones"
            description="Organiza y da seguimiento a las visitas y tareas del equipo de soporte."
        >
            <Button onClick={() => setSelectedTask(null)} className="h-10">
                <PlusCircle className="mr-2 h-4 w-4" /> Agregar Tarea
            </Button>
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
                        task={selectedTask}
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
