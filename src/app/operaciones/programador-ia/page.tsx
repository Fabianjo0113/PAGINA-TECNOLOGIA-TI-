
'use client';

import { useState, useMemo, useEffect } from 'react';
import { PageHeader } from '@/components/page-header';
import { AppShell } from '@/components/app-shell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useInventory } from '@/contexts/inventory-context';
import type { InventarioEquipoData, MaintenancePlan as MaintenancePlanData } from '@/lib/schema';
import { Loader2, Bot, Wand2, ListChecks, Check, AlertTriangle, Send } from 'lucide-react';
import { getMantenimientosProgramados, checkOverdueMaintenance } from '@/lib/actions/maintenance-schedule';
import { generateMaintenancePlan } from '@/ai/flows/generate-maintenance-plan';
import { prioritizeTask } from '@/ai/flows/prioritize-task-flow';
import { saveTask } from '@/lib/actions/tasks';
import { useToast } from '@/hooks/use-toast';
import { getUsers } from '@/lib/actions/users';
import type { UserProfileData } from '@/lib/schema';
import { useAuth } from '@/hooks/use-auth';

export default function ProgramadorIaPage() {
    const { equipos, loading: inventoryLoading } = useInventory();
    const { toast } = useToast();
    const [selectedMunicipio, setSelectedMunicipio] = useState<string>('');
    const [overdueItems, setOverdueItems] = useState<(InventarioEquipoData & { id: string })[]>([]);
    const [loadingOverdue, setLoadingOverdue] = useState(false);
    const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
    const [isCreatingTasks, setIsCreatingTasks] = useState(false);
    const [generatedPlan, setGeneratedPlan] = useState<MaintenancePlanData | null>(null);
    const [technicians, setTechnicians] = useState<UserProfileData[]>([]);

    useEffect(() => {
        const fetchTechs = async () => {
            const users = await getUsers();
            setTechnicians(users.filter(u => u.role?.includes('tecnico')));
        }
        fetchTechs();
    }, []);

    const municipiosWithOverdue = useMemo(() => {
        const municipios = new Set<string>();
        equipos.forEach(eq => {
            if (eq.ubicacion) municipios.add(eq.ubicacion);
        });
        return Array.from(municipios).sort();
    }, [equipos]);

    const handleMunicipioSelect = async (municipio: string) => {
        setSelectedMunicipio(municipio);
        setGeneratedPlan(null);
        setLoadingOverdue(true);
        const { overdueItems: allOverdue } = await checkOverdueMaintenance();
        const filtered = allOverdue.filter(item => item.ubicacion === municipio);
        setOverdueItems(filtered);
        setLoadingOverdue(false);
    };

    const handleGeneratePlan = async () => {
        if (overdueItems.length === 0) return;
        setIsGeneratingPlan(true);
        try {
            const plan = await generateMaintenancePlan({
                municipio: selectedMunicipio,
                equipment: overdueItems.map(e => ({ id: e.id, nombreEquipo: e.nombreEquipo || 'N/A', ubicacion: e.ubicacion || 'N/A', usuarioAsignado: e.usuarioAsignado || 'N/A', serial: e.serial || 'N/A' }))
            });
            setGeneratedPlan(plan);
        } catch (error) {
            console.error("Error generating plan:", error);
            toast({ title: 'Error de IA', description: 'No se pudo generar el plan de mantenimiento.', variant: 'destructive' });
        } finally {
            setIsGeneratingPlan(false);
        }
    };

    const handleExecutePlan = async () => {
        if (!generatedPlan || !user) {
            toast({ title: 'Error', description: 'No hay plan o usuario para ejecutar.', variant: 'destructive' });
            return;
        }
        setIsCreatingTasks(true);
        let createdCount = 0;
        
        try {
            for (const taskTitle of generatedPlan.tasks) {
                const aiResult = await prioritizeTask({
                    title: taskTitle,
                    description: `Parte del plan de mantenimiento para ${selectedMunicipio}. Resumen del plan: ${generatedPlan.summary}`,
                    taskType: 'MANTENIMIENTO',
                    municipio: selectedMunicipio,
                    technicians: technicians.map(t => ({ id: t.id!, name: t.displayName || '', location: t.location || '', regional: t.regional || '' })),
                });

                const result = await saveTask({
                    title: taskTitle,
                    description: `Tarea generada por IA. Justificación de prioridad: ${aiResult.reasoning}`,
                    status: 'PENDIENTE',
                    priority: aiResult.priority,
                    assigneeId: aiResult.suggestedAssigneeId,
                    reporterId: user.uid,
                    taskType: 'MANTENIMIENTO',
                    municipio: selectedMunicipio,
                }, user.uid);

                if (result.success) {
                    createdCount++;
                }
            }
            toast({ title: 'Plan Ejecutado', description: `${createdCount} tareas han sido creadas y asignadas en el planeador.` });
            setGeneratedPlan(null);
            handleMunicipioSelect(selectedMunicipio); // Refresh overdue list
        } catch (error) {
            console.error("Error executing plan:", error);
            toast({ title: 'Error', description: 'No se pudieron crear todas las tareas.', variant: 'destructive' });
        } finally {
            setIsCreatingTasks(false);
        }
    };
    
    const { user } = useAuth();

    return (
        <AppShell>
            <div className="w-full space-y-6">
                <PageHeader 
                    title="Programador de Mantenimiento con IA"
                    description="Selecciona una sede para identificar equipos con mantenimiento vencido y deja que la IA genere un plan de acción."
                />
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
                    <div className="md:col-span-1 space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">1. Seleccionar Sede</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <Select onValueChange={handleMunicipioSelect} value={selectedMunicipio}>
                                    <SelectTrigger><SelectValue placeholder="Elige un municipio..." /></SelectTrigger>
                                    <SelectContent>
                                        <ScrollArea className="h-72">
                                            {municipiosWithOverdue.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                                        </ScrollArea>
                                    </SelectContent>
                                </Select>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-base"><AlertTriangle className="text-destructive h-5 w-5"/> Equipos Vencidos</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {loadingOverdue ? <div className="flex justify-center p-4"><Loader2 className="animate-spin" /></div> : (
                                    overdueItems.length > 0 ? (
                                        <div className="space-y-2">
                                            <p className="text-sm text-muted-foreground">{overdueItems.length} equipos requieren mantenimiento.</p>
                                            <Button className="w-full" onClick={handleGeneratePlan} disabled={isGeneratingPlan}>
                                                {isGeneratingPlan ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Wand2 className="mr-2 h-4 w-4" />}
                                                Generar Plan con IA
                                            </Button>
                                        </div>
                                    ) : (
                                        <p className="text-sm text-center py-4 text-muted-foreground">{selectedMunicipio ? "No hay equipos vencidos en esta sede." : "Selecciona una sede para ver los equipos."}</p>
                                    )
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    <div className="md:col-span-2">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-base"><Bot className="text-primary"/> Plan de Mantenimiento Sugerido</CardTitle>
                            </CardHeader>
                            <CardContent className="min-h-[300px]">
                                {isGeneratingPlan ? (
                                    <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                                        <Loader2 className="h-8 w-8 animate-spin mb-4" />
                                        <p>La IA está analizando los datos y generando el plan...</p>
                                    </div>
                                ) : generatedPlan ? (
                                    <div className="space-y-4">
                                        <h3 className="font-bold text-lg">{generatedPlan.title}</h3>
                                        <p className="text-sm text-muted-foreground italic">{generatedPlan.summary}</p>
                                        <ul className="space-y-2">
                                            {generatedPlan.tasks.map((task, index) => (
                                                <li key={index} className="flex items-start gap-3 p-3 bg-muted/50 rounded-md">
                                                    <div className="mt-1"><ListChecks className="h-5 w-5 text-primary"/></div>
                                                    <span className="text-sm">{task}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                                        <Bot className="h-12 w-12 mb-4" />
                                        <p>El plan de mantenimiento aparecerá aquí.</p>
                                    </div>
                                )}
                            </CardContent>
                             {generatedPlan && (
                                <CardFooter className="border-t pt-4 flex justify-end">
                                    <Button onClick={handleExecutePlan} disabled={isCreatingTasks}>
                                        {isCreatingTasks ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Send className="mr-2 h-4 w-4"/>}
                                        {isCreatingTasks ? "Creando Tareas..." : "Ejecutar Plan y Crear Tareas"}
                                    </Button>
                                </CardFooter>
                            )}
                        </Card>
                    </div>
                </div>
            </div>
        </AppShell>
    );
}
