
"use client";

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useInventory } from '@/contexts/inventory-context';
import { useAuth } from '@/hooks/use-auth';
import { PageHeader } from '@/components/page-header';
import { AppShell } from '@/components/app-shell';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Loader2, Bot, List, CheckCircle, FilePlus } from 'lucide-react';
import { checkOverdueMaintenance, saveMaintenanceVisit, generateOverdueMaintenanceTasks } from '@/lib/actions/maintenance-schedule';
import { generateMaintenancePlan } from '@/ai/flows/generate-maintenance-plan';
import { prioritizeTask } from '@/ai/flows/prioritize-task-flow';
import { saveTask } from '@/lib/actions/tasks';
import { getUsers, type UserProfileData } from '@/lib/actions/users';
import { useToast } from '@/hooks/use-toast';
import type { InventarioEquipoData, MaintenancePlan } from '@/lib/schema';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"

export default function ProgramadorIaPage() {
    const { equipos, sedes, loading: inventoryLoading } = useInventory();
    const { user } = useAuth();
    const { toast } = useToast();
    
    const [overdueItems, setOverdueItems] = useState<(InventarioEquipoData & {id: string})[]>([]);
    const [technicians, setTechnicians] = useState<UserProfileData[]>([]);
    const [loadingData, setLoadingData] = useState(true);
    const [selectedSede, setSelectedSede] = useState<string | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [generatedPlan, setGeneratedPlan] = useState<MaintenancePlan | null>(null);
    const [isCreatingTasks, setIsCreatingTasks] = useState(false);
    const [isGeneratingAll, setIsGeneratingAll] = useState(false);

    const fetchInitialData = useCallback(async () => {
        setLoadingData(true);
        try {
            const [overdueResult, usersResult] = await Promise.all([
                checkOverdueMaintenance(),
                getUsers()
            ]);
    
            if (overdueResult.success) {
                setOverdueItems(overdueResult.overdueItems);
            } else {
                toast({ title: 'Error', description: 'No se pudieron cargar los equipos con mantenimiento vencido.', variant: 'destructive'});
            }

            setTechnicians(usersResult.filter(u => u.role?.includes('tecnico')));

        } catch (error) {
             toast({ title: 'Error', description: 'Fallo al cargar datos iniciales.', variant: 'destructive'});
        } finally {
            setLoadingData(false);
        }
    }, [toast]);
    
    useEffect(() => {
        fetchInitialData();
    }, [fetchInitialData]);

    const overdueBySede = useMemo(() => {
        return overdueItems.reduce((acc, item) => {
            const sede = item.ubicacion || 'Sin Ubicación';
            if (!acc[sede]) {
                acc[sede] = [];
            }
            acc[sede].push(item);
            return acc;
        }, {} as Record<string, (InventarioEquipoData & {id: string})[]>);
    }, [overdueItems]);

    const sedeOptions = useMemo(() => Object.keys(overdueBySede).sort(), [overdueBySede]);

    const handleGeneratePlan = async () => {
        if (!selectedSede) return;
        setIsGenerating(true);
        setGeneratedPlan(null);
        try {
            const equipmentForPlan = overdueBySede[selectedSede].map(e => ({
                id: e.id!,
                nombreEquipo: e.nombreEquipo || e.nombre || 'N/A',
                usuarioAsignado: e.usuarioAsignado || 'N/A',
                ubicacion: e.area || e.ubicacion || 'N/A',
                serial: e.serial || 'N/A',
            }));

            const plan = await generateMaintenancePlan({
                municipio: selectedSede,
                equipment: equipmentForPlan,
            });
            setGeneratedPlan(plan);

        } catch (error) {
            toast({ title: 'Error de IA', description: 'No se pudo generar el plan de mantenimiento.', variant: 'destructive'});
        } finally {
            setIsGenerating(false);
        }
    };
    
    const handleCreateTasks = async () => {
        if (!generatedPlan || !user) return;
        setIsCreatingTasks(true);
        
        const techniciansList = technicians.map(t => ({
            id: t.id!,
            name: t.displayName || '',
            location: t.location || '',
            regional: t.regional || '',
        }));

        try {
            let successfulCount = 0;
            for (const taskTitle of generatedPlan.tasks) {
                // 1. Get priority and assignee from AI
                const aiResult = await prioritizeTask({
                    title: taskTitle,
                    description: `Parte del plan: ${generatedPlan.title}. Resumen: ${generatedPlan.summary}`,
                    taskType: 'MANTENIMIENTO',
                    municipio: selectedSede || '',
                    technicians: techniciansList,
                });

                // 2. Save task with the new priority and assignee
                const result = await saveTask({
                    title: taskTitle,
                    description: `${generatedPlan.summary}\n\nJustificación de prioridad IA: ${aiResult.reasoning}\nJustificación de asignación IA: ${aiResult.assignmentReasoning}`,
                    status: 'PENDIENTE',
                    priority: aiResult.priority,
                    assigneeId: aiResult.suggestedAssigneeId,
                    taskType: 'MANTENIMIENTO',
                    municipio: selectedSede || '',
                    regional: sedes.find(s => s.municipio === selectedSede)?.regional || '',
                }, user.uid);
                
                if(result.success) {
                    successfulCount++;
                }
            }

            toast({ title: 'Tareas Creadas con IA', description: `Se crearon y asignaron ${successfulCount} tareas con prioridades automáticas.`});
            setGeneratedPlan(null);
            setSelectedSede(null);
            // Optionally, re-fetch overdue items as these are now planned
            await fetchInitialData();

        } catch (error) {
             toast({ title: 'Error', description: 'No se pudieron crear las tareas.', variant: 'destructive'});
        } finally {
            setIsCreatingTasks(false);
        }
    };
    
    const handleGenerateAllTasks = async () => {
        if (!user) return;
        setIsGeneratingAll(true);
        toast({ title: 'Iniciando proceso...', description: 'Buscando todos los equipos vencidos y generando tareas. Esto puede tardar.'});
        const result = await generateOverdueMaintenanceTasks(user.uid);
        if (result.success) {
            toast({ title: 'Proceso completado', description: `Se han creado ${result.count} nuevas tareas de mantenimiento.` });
            await fetchInitialData(); // Refresh the list of overdue items
        } else {
            toast({ title: 'Error', description: result.error || 'No se pudieron generar las tareas masivas.', variant: 'destructive'});
        }
        setIsGeneratingAll(false);
    };

    return (
        <AppShell>
            <div className="w-full space-y-6">
                <PageHeader 
                    title="Programador de Mantenimiento con IA"
                    description="Identifica equipos con mantenimiento vencido y genera planes de trabajo automáticamente."
                >
                    <Button onClick={handleGenerateAllTasks} disabled={isGeneratingAll}>
                        {isGeneratingAll ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Bot className="mr-2 h-4 w-4" />}
                        Generar Tareas para TODO Vencido
                    </Button>
                </PageHeader>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="md:col-span-1">
                        <Card>
                            <CardHeader>
                                <CardTitle>1. Seleccionar Sede</CardTitle>
                                <CardDescription>Elige una sede para ver los equipos que requieren atención.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {loadingData || inventoryLoading ? <Loader2 className="animate-spin" /> : (
                                    <Select onValueChange={setSelectedSede} value={selectedSede || ''}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Selecciona una sede..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {sedeOptions.map(sede => (
                                                <SelectItem key={sede} value={sede}>
                                                    {sede} ({overdueBySede[sede].length})
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    <div className="md:col-span-2">
                        <Card>
                            <CardHeader>
                                <CardTitle>2. Equipos con Mantenimiento Vencido</CardTitle>
                                <CardDescription>Estos son los equipos en la sede seleccionada que tienen más de 180 días sin un mantenimiento registrado.</CardDescription>
                            </CardHeader>
                            <CardContent>
                               {selectedSede && overdueBySede[selectedSede] ? (
                                   <ul className="space-y-2 max-h-48 overflow-y-auto">
                                       {overdueBySede[selectedSede].map(item => (
                                           <li key={item.id} className="text-sm p-2 bg-muted/50 rounded-md">
                                                <p className="font-semibold">{item.nombreEquipo}</p>
                                                <p className="text-xs text-muted-foreground">Usuario: {item.usuarioAsignado} | Serial: {item.serial}</p>
                                           </li>
                                       ))}
                                   </ul>
                               ) : (
                                   <p className="text-sm text-muted-foreground text-center py-8">Selecciona una sede para ver los equipos.</p>
                               )}
                            </CardContent>
                            <CardFooter>
                                <Button className="w-full" onClick={handleGeneratePlan} disabled={!selectedSede || isGenerating}>
                                    {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Bot className="mr-2 h-4 w-4" />}
                                    {isGenerating ? 'Generando Plan...' : 'Generar Plan de Mantenimiento con IA'}
                                </Button>
                            </CardFooter>
                        </Card>
                    </div>
                </div>

                <Dialog open={!!generatedPlan} onOpenChange={() => setGeneratedPlan(null)}>
                    <DialogContent className="max-w-2xl">
                        <DialogHeader>
                            <DialogTitle>{generatedPlan?.title}</DialogTitle>
                            <DialogDescription>{generatedPlan?.summary}</DialogDescription>
                        </DialogHeader>
                        <div className="py-4 space-y-4">
                            <h4 className="font-semibold">Tareas Propuestas:</h4>
                            <ul className="list-disc list-inside space-y-2 bg-muted p-4 rounded-md max-h-60 overflow-y-auto">
                                {generatedPlan?.tasks.map((task, index) => (
                                    <li key={index}>{task}</li>
                                ))}
                            </ul>
                        </div>
                        <DialogFooter>
                             <Button variant="outline" onClick={() => setGeneratedPlan(null)}>Cancelar</Button>
                             <Button onClick={handleCreateTasks} disabled={isCreatingTasks}>
                                {isCreatingTasks ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle className="mr-2 h-4 w-4" />}
                                {isCreatingTasks ? 'Creando...' : 'Crear Tareas'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        </AppShell>
    );
}
