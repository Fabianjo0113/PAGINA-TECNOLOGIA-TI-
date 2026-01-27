
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { TaskData, UserProfileData } from "@/lib/schema";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { getInitials } from "@/lib/utils";
import { HardDrive } from "lucide-react";
import Link from 'next/link';
import { Button } from "@/components/ui/button";

interface TaskCardProps {
  task: TaskData & { id: string };
  users: UserProfileData[];
}

const priorityStyles: { [key: string]: string } = {
  "BAJA": "bg-blue-100 text-blue-800",
  "MEDIA": "bg-yellow-100 text-yellow-800",
  "ALTA": "bg-orange-100 text-orange-800",
  "URGENTE": "bg-red-100 text-red-800",
};

export function TaskCard({ task, users }: TaskCardProps) {
  const assignee = users.find(u => u.id === task.assigneeId);
  const assigneeName = assignee?.displayName || 'Sin Asignar';

  return (
    <Card className="mb-2 cursor-pointer hover:bg-card-foreground/5 transition-colors shadow-sm">
      <CardContent className="p-3">
        <div className="flex justify-between items-start">
            <p className="font-semibold text-sm leading-tight pr-4">{task.title}</p>
            {task.assetId && (
                 <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-6 w-6" asChild>
                                <Link href={`/inventario/${task.assetId}`} onClick={(e) => e.stopPropagation()}>
                                    <HardDrive className="h-4 w-4 text-muted-foreground" />
                                </Link>
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>Ver equipo asociado</p>
                        </TooltipContent>
                    </Tooltip>
                 </TooltipProvider>
            )}
        </div>
        <div className="flex items-center justify-between mt-3 text-xs">
          <Badge variant="outline" className={priorityStyles[task.priority]}>{task.priority}</Badge>
          
          {assignee && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <Avatar className="h-6 w-6">
                    <AvatarFallback>{getInitials(assigneeName)}</AvatarFallback>
                  </Avatar>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Asignado a: {assigneeName}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
