'use client';

import React, { useEffect, useState } from 'react';
import { getTasks } from '@/lib/actions/tasks';
import type { TaskData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';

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

  if (loading) {
    return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {['PENDIENTE', 'EN PROGRESO', 'BLOQUEADO', 'COMPLETADO'].map(status => (
          <Card key={status}>
            <CardHeader>
              <CardTitle>{status}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {tasks.filter(t => t.status === status).map(task => (
                <Card key={task.id} className="p-2">
                  <p className="font-semibold">{task.title}</p>
                </Card>
              ))}
               {tasks.filter(t => t.status === status).length === 0 && (
                <p className="text-sm text-muted-foreground">No hay tareas en este estado.</p>
               )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
