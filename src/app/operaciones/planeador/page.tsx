
'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { DndContext, type DragEndEvent, useSensors, useSensor, PointerSensor, KeyboardSensor } from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { TaskColumn } from '@/components/tasks/task-column';
import { getTasks, updateTask } from '@/lib/actions/tasks';
import { getUsers, type UserProfileData } from '@/lib/actions/users';
import { useInventory } from '@/contexts/inventory-context';
import type { TaskData, InventarioEquipoData } from '@/lib/schema';
import { AppShell } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { PlusCircle, Loader2 } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { TaskForm } from '@/components/tasks/task-form';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { useSearchParams } from 'next/navigation';
import { PageHeader } from '@/components/page-header';

type TaskStatus = 'PENDIENTE' | 'EN CURSO' | 'EN ESPERA' | 'COMPLETADO';

const statuses: TaskStatus[] = ['PENDIENTE', 'EN CURSO', 'EN ESPERA', 'COMPLETADO'];

function PlaneadorPageComponent() {
    const { user, userProfile } = useAuth();
    const { equipos: inventory, loading: inventoryLoading, fetchAllData: fetchInventoryData } = useInventory();
    const [tasks, setTasks] = useState<(TaskData & { id: string })[]>([]);
    const [users, setUsers] = useState<UserProfileData[]>([]);
    const [loading, setLoading] = useState(true);
    const { toast } = useToast();
    const searchParams = useSearchParams();

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedTask, setSelectedTask] = useState<(TaskData & { id: string }) | null>(null);

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const fetchAllData = useCallback(async () => {
        setLoading(true);
        try {
            const tasksPromise = getTasks();
            const usersPromise = getUsers();
            const inventoryPromise = fetchInventoryData();

            const [tasksData, usersData] = await Promise.all([tasksPromise, usersPromise, inventoryPromise]);
            
            setTasks(tasksData);
            setUsers(usersData);
            
            const taskIdFromUrl = searchParams.get('taskId');
            if (taskIdFromUrl) {
                const foundTask = tasksData.find(t => t.id === taskIdFromUrl);
                if (foundTask) {
                    setSelectedTask(foundTask);
                    setIsModalOpen(true);
                }
            }
        } catch (error) {
            console.error("Error fetching data for planner:", error);
            toast({ title: 'Error', description: 'No se pudieron cargar los datos del planeador.', variant: 'destructive' });
        } finally {
            setLoading(false);
        }
    }, [toast, fetchInventoryData, searchParams]);

    useEffect(() => {
        fetchAllData();
    }, [fetchAllData]);
    
    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event;
        if (over && active.id !== over.id) {
            const taskId = active.id as string;
            const newStatus = over.id as TaskStatus;
            
            const originalTask = tasks.find(t => t.id === taskId);
            if (originalTask && originalTask.status !== newStatus) {
                // Optimistic UI update
                setTasks(prevTasks => prevTasks.map(t => 
                    t.id === taskId ? { ...t, status: newStatus } : t
                ));

                const result = await updateTask(taskId, { status: newStatus }, user!.uid, `Estado cambiado a ${newStatus}`);
                
                if (!result.success) {
                    // Revert UI change on failure
                    toast({ title: 'Error', description: 'No se pudo actualizar la tarea.', variant: 'destructive'});
                    setTasks(prevTasks => prevTasks.map(t =>
                        t.id === taskId ? originalTask : t
                    ));
                } else {
                    toast({ title: 'Tarea Actualizada', description: `La tarea se movió a "${newStatus}".` });
                }
            }
        }
    };
    
    const handleTaskClick = (task: TaskData & { id: string }) => {
        setSelectedTask(task);
        setIsModalOpen(true);
    };

    const handleOpenNewTask = () => {
        setSelectedTask(null);
        setIsModalOpen(true);
    };

    const handleFormSuccess = () => {
        setIsModalOpen(false);
        fetchAllData();
    };
    
    const tasksByStatus = useMemo(() => {
        const grouped: Record<TaskStatus, (TaskData & { id: string })[]> = {
            'PENDIENTE': [],
            'EN CURSO': [],
            'EN ESPERA': [],
            'COMPLETADO': [],
        };
        tasks.forEach(task => {
            if (task.status) {
                grouped[task.status as TaskStatus]?.push(task);
            }
        });
        return grouped;
    }, [tasks]);

    if (loading || inventoryLoading) {
        return <div className="flex justify-center items-center h-[calc(100vh-10rem)]"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>
    }

    return (
        <div className="flex flex-col h-full">
            <PageHeader 
              title="Planeador de Tareas"
              description="Gestiona el flujo de trabajo del equipo de soporte arrastrando tareas entre columnas."
            >
              <Button onClick={handleOpenNewTask}>
                  <PlusCircle className="mr-2 h-4 w-4" /> Nueva Tarea
              </Button>
            </PageHeader>
            <DndContext onDragEnd={handleDragEnd} sensors={sensors}>
                <div className="flex-grow flex gap-4 overflow-x-auto mt-4">
                    {statuses.map(status => (
                        <TaskColumn
                            key={status}
                            status={status}
                            tasks={tasksByStatus[status]}
                            users={users}
                            inventory={inventory}
                            onCardClick={handleTaskClick}
                            userProfile={userProfile}
                        />
                    ))}
                </div>
            </DndContext>
        
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogContent className="max-w-4xl p-0">
                    <TaskForm task={selectedTask} onSuccess={handleFormSuccess} userId={user?.uid} />
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default function OperacionesPlaneadorPage() {
    return (
        <AppShell>
            <PlaneadorPageComponent />
        </AppShell>
    )
}
