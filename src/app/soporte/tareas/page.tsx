'use client';

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { getTasks, updateTask } from '@/lib/actions/tasks';
import { getUsers } from '@/lib/actions/users';
import type { UserProfileData, TaskData, InventarioEquipoData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, PlusCircle, Search } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { TaskForm } from '@/components/tasks/task-form';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/page-header';
import { AppShell } from '@/components/app-shell';
import { DndContext, closestCenter, type DragEndEvent, useSensor, useSensors, PointerSensor } from '@dnd-kit/core';
import { TaskColumn } from '@/components/tasks/task-column';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { useAuth } from '@/hooks/use-auth';
import { useInventory } from '@/contexts/inventory-context';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';


type TaskStatus = 'PENDIENTE' | 'EN CURSO' | 'EN ESPERA' | 'COMPLETADO';

function TaskBoardComponent() {
  const [tasks, setTasks] = useState<(TaskData & { id: string })[]>([]);
  const [users, setUsers] = useState<UserProfileData[]>([]);
  const { products: inventory, loading: inventoryLoading } = useInventory();
  const [tasksLoading, setTasksLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<(TaskData & { id: string }) | null>(null);
  const { toast } = useToast();
  const { user } = useAuth();
  
  const [taskToUpdate, setTaskToUpdate] = useState<{ taskId: string; newStatus: TaskStatus; currentTask: TaskData & { id: string } } | null>(null);
  const [updateReason, setUpdateReason] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const [filters, setFilters] = useState({ assigneeId: 'all', priority: 'all' });
  const [searchTerm, setSearchTerm] = useState('');


  const fetchTasksAndUsers = async () => {
    setTasksLoading(true);
    const [fetchedTasks, fetchedUsers] = await Promise.all([
        getTasks(),
        getUsers()
    ]);
    setTasks(fetchedTasks);
    setUsers(fetchedUsers);
    setTasksLoading(false);
  };

  useEffect(() => {
    fetchTasksAndUsers();
  }, []);
  
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  const openTaskModal = (task: (TaskData & { id: string }) | null) => {
    setSelectedTask(task);
    setIsModalOpen(true);
  };
  
  const handleFormSuccess = () => {
    setIsModalOpen(false);
    fetchTasksAndUsers();
  };
  
  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
        const assigneeMatch = filters.assigneeId === 'all' || task.assigneeId === filters.assigneeId;
        const priorityMatch = filters.priority === 'all' || task.priority === filters.priority;
        const searchMatch = searchTerm === '' ||
            task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (task.description && task.description.toLowerCase().includes(searchTerm.toLowerCase()));
        
        return assigneeMatch && priorityMatch && searchMatch;
    });
  }, [tasks, filters, searchTerm]);

  const columns = useMemo(() => {
    const statusColumns: Record<TaskStatus, (TaskData & { id: string })[]> = {
      'PENDIENTE': [],
      'EN CURSO': [],
      'EN ESPERA': [],
      'COMPLETADO': [],
    };
    filteredTasks.forEach(task => {
      const statusKey = task.status as TaskStatus;
      if (statusColumns[statusKey]) {
        statusColumns[statusKey].push(task);
      }
    });
    return Object.entries(statusColumns) as [TaskStatus, (TaskData & { id: string })[]][];
  }, [filteredTasks]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    
    const overIsColumn = columns.some(([status]) => status === over.id);

    const oldStatus = active.data.current?.sortable.containerId as TaskStatus;
    const newStatus = (overIsColumn ? over.id : over.data.current?.sortable.containerId) as TaskStatus;
    const taskId = active.id as string;
    
    if (oldStatus === newStatus) {
      return;
    }
    
    const currentTask = tasks.find(t => t.id === taskId);
    if (!currentTask) return;

    if (['EN CURSO', 'EN ESPERA', 'COMPLETADO'].includes(newStatus)) {
        setTaskToUpdate({ taskId, newStatus, currentTask });
        setUpdateReason(
          newStatus === 'COMPLETADO' ? (currentTask.resolutionDetails || '') : 
          newStatus === 'EN ESPERA' ? (currentTask.history?.find(h => h.action.includes(newStatus))?.details || '') :
          ''
        );
    } else {
        if (!user) {
            toast({ title: 'No autenticado', description: 'Debes iniciar sesión para mover tareas.', variant: 'destructive'});
            return;
        }
        setTasks(prevTasks => prevTasks.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
        updateTask(taskId, { status: newStatus }, user.uid, `Estado cambiado a ${newStatus}`);
    }
  };
  
  const getDialogTexts = (status: TaskStatus | undefined) => {
    switch (status) {
        case 'EN CURSO':
            return {
                title: 'Iniciar Tarea',
                description: 'Estás moviendo la tarea a "En Curso". Añade una observación inicial si es necesario.',
                label: 'Observación Inicial (Opcional)'
            };
        case 'EN ESPERA':
            return {
                title: 'Poner Tarea en Espera',
                description: 'Por favor, describe por qué esta tarea queda en espera.',
                label: 'Motivo de la espera'
            };
        case 'COMPLETADO':
            return {
                title: 'Completar Tarea',
                description: 'Por favor, añade los detalles de la resolución o cierre de la tarea.',
                label: 'Detalles de la resolución'
            };
        default:
            return { title: 'Actualizar Tarea', description: 'Añade una nota sobre este cambio de estado.', label: 'Observación' };
    }
  };

  const handleConfirmStatusChange = async () => {
    if (!taskToUpdate || !user) {
        if (!user) toast({ title: "No autenticado", description: "Debes iniciar sesión.", variant: "destructive" });
        return;
    }
    
    const { taskId, newStatus } = taskToUpdate;

    if ((newStatus === 'EN ESPERA' || newStatus === 'COMPLETADO') && !updateReason.trim()) {
        const dialogTexts = getDialogTexts(newStatus);
        toast({
            title: "Se requiere un detalle",
            description: `Por favor, ingresa ${dialogTexts.label.toLowerCase()}.`,
            variant: "destructive",
        });
        return;
    }
    
    setIsUpdating(true);
    
    const updateData: Partial<TaskData> = {
        status: newStatus,
        resolutionDetails: newStatus === 'COMPLETADO' ? updateReason : taskToUpdate.currentTask.resolutionDetails,
    };
    
    setTasks(prevTasks => prevTasks.map(t => t.id === taskId ? { ...t, ...updateData } : t));
    
    await updateTask(taskId, updateData, user.uid, updateReason);

    toast({
        title: "Tarea actualizada",
        description: `La tarea se ha movido a "${newStatus}".`
    });
    
    setIsUpdating(false);
    setTaskToUpdate(null);
    setUpdateReason('');
  };
  
  const dialogTexts = getDialogTexts(taskToUpdate?.newStatus);

  if (tasksLoading || inventoryLoading) {
    return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <PageHeader
        title="Tablero de Tareas"
        description="Visualiza y gestiona todas las tareas, incidentes y requerimientos."
      >
        <div className="flex items-center gap-2">
           <div className="relative">
             <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
             <Input placeholder="Buscar tarea..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-8 w-40 sm:w-64"/>
           </div>
           <Select value={filters.assigneeId} onValueChange={value => setFilters(f => ({ ...f, assigneeId: value }))}>
              <SelectTrigger className="w-[150px] hidden sm:flex">
                  <SelectValue placeholder="Asignado a" />
              </SelectTrigger>
              <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {users.map(user => <SelectItem key={user.id} value={user.id!}>{user.displayName}</SelectItem>)}
              </SelectContent>
          </Select>
           <Select value={filters.priority} onValueChange={value => setFilters(f => ({ ...f, priority: value }))}>
              <SelectTrigger className="w-[120px] hidden sm:flex">
                  <SelectValue placeholder="Prioridad" />
              </SelectTrigger>
              <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  {['BAJA', 'MEDIA', 'ALTA', 'URGENTE'].map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
          </Select>
          <Button onClick={() => openTaskModal(null)}>
              <PlusCircle className="mr-2 h-4 w-4"/> Nueva Tarea
          </Button>
        </div>
      </PageHeader>
      <div className="flex gap-4 h-full overflow-x-auto pb-4 mt-6">
        {columns.map(([status, tasksInColumn]) => (
            <TaskColumn 
                key={status} 
                status={status}
                tasks={tasksInColumn}
                users={users}
                inventory={inventory}
                onCardClick={openTaskModal}
            />
        ))}
      </div>
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[625px]">
            <TaskForm task={selectedTask} onSuccess={handleFormSuccess} userId={user?.uid}/>
        </DialogContent>
      </Dialog>
      <Dialog open={!!taskToUpdate} onOpenChange={() => setTaskToUpdate(null)}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>{dialogTexts.title}</DialogTitle>
                <DialogDescription>{dialogTexts.description}</DialogDescription>
            </DialogHeader>
            <div className="py-4 space-y-2">
                <Label htmlFor="update-reason">
                    {dialogTexts.label}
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
