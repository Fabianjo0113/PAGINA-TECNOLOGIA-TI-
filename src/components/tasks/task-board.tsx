'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { getTasks } from '@/lib/actions/tasks';
import { getUsers } from '@/lib/actions/users';
import type { UserProfileData, TaskData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, PlusCircle } from 'lucide-react';
import { TaskCard } from './task-card';
import { ScrollArea } from '../ui/scroll-area';
import { Badge } from '../ui/badge';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { TaskForm } from './task-form';
import { Button } from '../ui/button';
import { PageHeader } from '../page-header';
import { AppShell } from '../app-shell';


const statusStyles: { [key: string]: { border: string, bg: string, text: string } } = {
  "PENDIENTE": { border: "border-blue-500", bg: "bg-blue-50", text: "text-blue-800" },
  "EN PROGRESO": { border: "border-yellow-500", bg: "bg-yellow-50", text: "text-yellow-800" },
  "BLOQUEADO": { border: "border-red-500", bg: "bg-red-50", text: "text-red-800" },
  "COMPLETADO": { border: "border-green-500", bg: "bg-green-50", text: "text-green-800" },
};

export default function TaskBoard() {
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
    const statusColumns: { [key: string]: (TaskData & { id: string })[] } = {
      'PENDIENTE': [],
      'EN PROGRESO': [],
      'BLOQUEADO': [],
      'COMPLETADO': [],
    };
    tasks.forEach(task => {
      if (statusColumns[task.status]) {
        statusColumns[task.status].push(task);
      }
    });
    return Object.entries(statusColumns);
  }, [tasks]);

  if (loading) {
    return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  return (
    <>
      <PageHeader
        title="Tablero de Tareas"
        description="Visualiza y gestiona todas las tareas, incidentes y requerimientos."
      >
        <Button onClick={() => openTaskModal(null)}>
            <PlusCircle className="mr-2 h-4 w-4"/> Nueva Tarea
        </Button>
      </PageHeader>
      <div className="flex gap-4 h-full overflow-x-auto pb-4 mt-6">
        {columns.map(([status, tasksInColumn]) => {
          const styles = statusStyles[status];
          return (
              <div key={status} className={`min-w-[300px] w-1/4 h-full flex flex-col`}>
                  <div className="flex items-center justify-between p-2 sticky top-0 bg-background/80 backdrop-blur-sm z-10">
                      <h3 className={`font-semibold text-sm ${styles.text}`}>{status}</h3>
                      <Badge variant="secondary" className={styles.bg}>{tasksInColumn.length}</Badge>
                  </div>
                  <Card className={`flex-grow border-t-4 ${styles.border} ${styles.bg}`}>
                      <ScrollArea className="h-[calc(100vh-22rem)]">
                          <CardContent className="p-2 space-y-2">
                          {tasksInColumn.length > 0 ? (
                              tasksInColumn.map(task => (
                                  <DialogTrigger key={task.id} asChild>
                                    <div onClick={() => openTaskModal(task)}>
                                      <TaskCard task={task} users={users} />
                                    </div>
                                  </DialogTrigger>
                              ))
                          ) : (
                              <div className="flex items-center justify-center h-24 text-xs text-muted-foreground">
                                  No hay tareas aquí.
                              </div>
                          )}
                          </CardContent>
                      </ScrollArea>
                  </Card>
              </div>
          )
        })}
      </div>
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[625px]">
            <TaskForm task={selectedTask} onSuccess={handleFormSuccess} />
        </DialogContent>
      </Dialog>
    </>
  );
}
