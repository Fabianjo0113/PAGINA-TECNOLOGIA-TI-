
'use client';

import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { TaskCard } from './task-card';
import type { TaskData, UserProfileData, InventarioEquipoData } from '@/lib/schema';
import { cn } from "@/lib/utils";

type TaskStatus = 'PENDIENTE' | 'EN CURSO' | 'EN ESPERA' | 'COMPLETADO';

const statusStyles: { [key in TaskStatus | string]: { border: string, bg: string, text: string } } = {
  "PENDIENTE": { border: "border-blue-500", bg: "bg-blue-50", text: "text-blue-800" },
  "EN CURSO": { border: "border-yellow-500", bg: "bg-yellow-50", text: "text-yellow-800" },
  "EN ESPERA": { border: "border-red-500", bg: "bg-red-50", text: "text-red-800" },
  "COMPLETADO": { border: "border-green-500", bg: "bg-green-50", text: "text-green-800" },
};

interface TaskColumnProps {
  status: TaskStatus;
  tasks: (TaskData & { id: string })[];
  users: UserProfileData[];
  inventory: (InventarioEquipoData & { id: string })[];
  onCardClick: (task: TaskData & { id: string }) => void;
  userProfile: UserProfileData | null;
}

export function TaskColumn({ status, tasks, users, inventory, onCardClick, userProfile }: TaskColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: status,
  });

  const styles = statusStyles[status] || { border: "border-gray-500", bg: "bg-gray-50", text: "text-gray-800" };

  return (
    <div ref={setNodeRef} className="min-w-[300px] w-1/4 h-full flex flex-col">
      <div className="flex items-center justify-between p-2 sticky top-0 bg-background/80 backdrop-blur-sm z-10">
        <h3 className={`font-semibold text-sm ${styles.text}`}>{status}</h3>
        <Badge variant="secondary" className={styles.bg}>{tasks.length}</Badge>
      </div>
      <Card className={cn(
        "flex-grow border-t-4",
        styles.border,
        isOver ? 'bg-primary/10' : styles.bg
      )}>
        <ScrollArea className="h-[calc(100vh-22rem)]">
          <CardContent className="p-2 space-y-2">
            <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
              {tasks.length > 0 ? (
                tasks.map(task => (
                  <TaskCard 
                    key={task.id}
                    task={task} 
                    users={users}
                    inventory={inventory}
                    onClick={() => onCardClick(task)}
                    userProfile={userProfile}
                  />
                ))
              ) : (
                <div className="flex items-center justify-center h-24 text-xs text-muted-foreground">
                  No hay tareas aquí.
                </div>
              )}
            </SortableContext>
          </CardContent>
        </ScrollArea>
      </Card>
    </div>
  );
}
