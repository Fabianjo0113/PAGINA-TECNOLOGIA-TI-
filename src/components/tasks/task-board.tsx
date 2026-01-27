'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { getTasks } from '@/lib/actions/tasks';
import type { TaskData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import { TaskCard } from './task-card';
import { ScrollArea } from '../ui/scroll-area';
import { Badge } from '../ui/badge';

const statusStyles: { [key: string]: { border: string, bg: string, text: string } } = {
  "PENDIENTE": { border: "border-blue-500", bg: "bg-blue-50", text: "text-blue-800" },
  "EN PROGRESO": { border: "border-yellow-500", bg: "bg-yellow-50", text: "text-yellow-800" },
  "BLOQUEADO": { border: "border-red-500", bg: "bg-red-50", text: "text-red-800" },
  "COMPLETADO": { border: "border-green-500", bg: "bg-green-50", text: "text-green-800" },
};

export default function TaskBoard() {
  const [tasks, setTasks] = useState<(TaskData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadTasks() {
      setLoading(true);
      const fetchedTasks = await getTasks();
      setTasks(fetchedTasks);
      setLoading(false);
    }
    loadTasks();
  }, []);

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
    <div className="flex gap-4 h-full overflow-x-auto pb-4">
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
                                <TaskCard key={task.id} task={task} />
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
  );
}
