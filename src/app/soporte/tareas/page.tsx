
'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { getTasks, updateTask } from '@/lib/actions/tasks';
import { getUsers } from '@/lib/actions/users';
import type { UserProfileData, TaskData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, PlusCircle } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { TaskForm } from '@/components/tasks/task-form';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/page-header';
import { AppShell } from '@/components/app-shell';
import { DndContext, closestCenter, type DragEndEvent } from '@dnd-kit/core';
import { TaskColumn } from '@/components/tasks/task-column';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';


type TaskStatus = 'PENDIENTE' | 'EN CURSO' | 'EN ESPERA' | 'COMPLETADO';

const statusStyles: { [key in TaskStatus | string]: { border: string, bg: string, text: string } } = {
  "PENDIENTE": { border: "border-blue-500", bg: "bg-blue-50", text: "text-blue-800" },
  "EN CURSO": { border: "border-yellow-500", bg: "bg-yellow-50", text: "text-yellow-800" },
  "EN ESPERA": { border: "border-red-500", bg: "bg-red-50", text: "text-red-800" },
  "COMPLETADO": { border: "border-green-500", bg: "bg-green-50", text: "text-green-800" },
};

function TaskBoardComponent() {
  const [tasks, setTasks] = useState<(TaskData & { id: string })[]>([]);
  const [users, setUsers] = useState<UserProfileData[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<(TaskData & { id: string }) | null>(null);
  const { toast } = useToast();
  
  const [taskToUpdate, setTaskToUpdate] = useState<{ taskId: string; newStatus: TaskStatus; currentTask: TaskData & { id: string } } | null>(null);
  const [updateReason, setUpdateReason] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);


  const fetchTasksAndUsers = async () => {
    setLoading(true);
    const [fetchedTasks, fetchedUsers] = await Promise.all([
        getTasks(),
        getUsers()
    ]);
    setTasks(fetchedTasks);
    setUsers(fetchedUsers);
    setLoading(false);
  };

  useEffect(() => {
    fetchTasksAndUsers();
  }, []);

  const openTaskModal = (task: (TaskData & { id: string }) | null) => {
    setSelectedTask(task);
    setIsModalOpen(true);
  };
  
  const handleFormSuccess = () => {
    setIsModalOpen(false);
    fetchTasksAndUsers();
  };
  
  const columns = useMemo(() => {
    const statusColumns: Record<TaskStatus, (TaskData & { id: string })[]> = {
      'PENDIENTE': [],
      'EN CURSO': [],
      'EN ESPERA': [],
      'COMPLETADO': [],
    };
    tasks.forEach(task => {
      const statusKey = task.status as TaskStatus;
      // Handle legacy or unexpected statuses
      if (statusColumns[statusKey]) {
        statusColumns[statusKey].push(task);
      } else if (statusKey === ('BLOQUEADO' as any)) { // Legacy status mapping
        statusColumns['EN ESPERA'].push(task);
      } else if (statusKey === ('EN PROGRESO' as any)) { // Legacy status mapping
        statusColumns['EN CURSO'].push(task);
      }
    });
    return Object.entries(statusColumns) as [TaskStatus, (TaskData & { id: string })[]][];
  }, [tasks]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over) return;

    const oldStatus = active.data.current?.sortable.containerId as TaskStatus;
    const newStatus = (over.data.current?.sortable?.containerId || over.id) as TaskStatus;
    const taskId = active.id as string;
    
    if (oldStatus === newStatus) {
      return;
    }
    
    const currentTask = tasks.find(t => t.id === taskId);
    if (!currentTask) return;

    if (newStatus === 'EN ESPERA' || newStatus === 'COMPLETADO') {
        setTaskToUpdate({ taskId, newStatus, currentTask });
        setUpdateReason(currentTask.resolutionDetails || '');
    } else {
        setTasks(prevTasks => prevTasks.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
        updateTask(taskId, { status: newStatus });
    }
  };

  const handleConfirmStatusChange = async () => {
    if (!taskToUpdate) return;
    
    const { taskId, newStatus } = taskToUpdate;

    if ((newStatus === 'EN ESPERA' || newStatus === 'COMPLETADO') && !updateReason.trim()) {
        toast({
            title: "Se requiere un detalle",
            description: `Por favor, ingresa ${newStatus === 'EN ESPERA' ? 'el motivo de la espera' : 'los detalles de la resolución'}.`,
            variant: "destructive",
        });
        return;
    }
    
    setIsUpdating(true);

    const updateData: Partial<TaskData> = {
        status: newStatus,
        resolutionDetails: updateReason
    };
    
    setTasks(prevTasks => prevTasks.map(t => t.id === taskId ? { ...t, ...updateData } : t));
    
    await updateTask(taskId, updateData);

    toast({
        title: "Tarea actualizada",
        description: `La tarea se ha movido a "${newStatus}".`
    });
    
    setIsUpdating(false);
    setTaskToUpdate(null);
    setUpdateReason('');
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  return (
    <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <PageHeader
        title="Tablero de Tareas"
        description="Visualiza y gestiona todas las tareas, incidentes y requerimientos."
      >
        <Button onClick={() => openTaskModal(null)}>
            <PlusCircle className="mr-2 h-4 w-4"/> Nueva Tarea
        </Button>
      </PageHeader>
      <div className="flex gap-4 h-full overflow-x-auto pb-4 mt-6">
        {columns.map(([status, tasksInColumn]) => (
            <TaskColumn 
                key={status} 
                status={status}
                tasks={tasksInColumn}
                users={users}
                onCardClick={openTaskModal}
            />
        ))}
      </div>
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[625px]">
            <TaskForm task={selectedTask} onSuccess={handleFormSuccess} />
        </DialogContent>
      </Dialog>
      <Dialog open={!!taskToUpdate} onOpenChange={() => setTaskToUpdate(null)}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Mover Tarea a "{taskToUpdate?.newStatus}"</DialogTitle>
                <DialogDescription>
                    {taskToUpdate?.newStatus === 'EN ESPERA' 
                        ? 'Por favor, describe por qué esta tarea está en espera.' 
                        : 'Por favor, añade los detalles de la resolución o cierre de la tarea.'}
                </DialogDescription>
            </DialogHeader>
            <div className="py-4 space-y-2">
                <Label htmlFor="update-reason">
                    {taskToUpdate?.newStatus === 'EN ESPERA' ? 'Motivo de la espera' : 'Detalles de la resolución'}
                </Label>
                <Textarea 
                    id="update-reason"
                    value={updateReason}
                    onChange={(e) => setUpdateReason(e.target.value)}
                    rows={5}
                />
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => setTaskToUpdate(null)}>Cancelar</Button>
                <Button onClick={handleConfirmStatusChange} disabled={isUpdating}>
                    {isUpdating && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                    Actualizar Estado
                </Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>
    </DndContext>
  );
}

export default function TareasPage() {
    return (
        <AppShell>
            <TaskBoardComponent />
        </AppShell>
    )
}
