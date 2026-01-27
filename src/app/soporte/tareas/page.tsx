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

type TaskStatus = 'PENDIENTE' | 'EN PROGRESO' | 'BLOQUEADO' | 'COMPLETADO';

const statusStyles: { [key in TaskStatus]: { border: string, bg: string, text: string } } = {
  "PENDIENTE": { border: "border-blue-500", bg: "bg-blue-50", text: "text-blue-800" },
  "EN PROGRESO": { border: "border-yellow-500", bg: "bg-yellow-50", text: "text-yellow-800" },
  "BLOQUEADO": { border: "border-red-500", bg: "bg-red-50", text: "text-red-800" },
  "COMPLETADO": { border: "border-green-500", bg: "bg-green-50", text: "text-green-800" },
};

function TaskBoardComponent() {
  const [tasks, setTasks] = useState<(TaskData & { id: string })[]>([]);
  const [users, setUsers] = useState<UserProfileData[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<(TaskData & { id: string }) | null>(null);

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
      'EN PROGRESO': [],
      'BLOQUEADO': [],
      'COMPLETADO': [],
    };
    tasks.forEach(task => {
      const statusKey = task.status as TaskStatus;
      if (statusColumns[statusKey]) {
        statusColumns[statusKey].push(task);
      }
    });
    return Object.entries(statusColumns) as [TaskStatus, (TaskData & { id: string })[]][];
  }, [tasks]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
        const activeContainer = active.data.current?.sortable.containerId;
        const overContainer = over.data.current?.sortable.containerId;

        if (activeContainer !== overContainer) {
            const taskId = active.id as string;
            const newStatus = over.id as TaskStatus;

            // Optimistic UI update
            setTasks(prevTasks => {
                const taskIndex = prevTasks.findIndex(t => t.id === taskId);
                if (taskIndex === -1) return prevTasks;

                const updatedTasks = [...prevTasks];
                updatedTasks[taskIndex] = { ...updatedTasks[taskIndex], status: newStatus };
                return updatedTasks;
            });
            
            // Call server action
            updateTask(taskId, { status: newStatus });
        }
    }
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
