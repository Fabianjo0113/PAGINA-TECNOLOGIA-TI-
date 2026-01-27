"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { TaskData } from "@/lib/schema";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { getInitials } from "@/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Edit, Trash2 } from 'lucide-react';
import { Button } from "../ui/button";

interface TaskCardProps {
  task: TaskData & { id: string };
}

const priorityStyles: { [key: string]: string } = {
  "BAJA": "bg-blue-100 text-blue-800",
  "MEDIA": "bg-yellow-100 text-yellow-800",
  "ALTA": "bg-orange-100 text-orange-800",
  "URGENTE": "bg-red-100 text-red-800",
};

export function TaskCard({ task }: TaskCardProps) {
  return (
    <Card className="mb-2 cursor-pointer hover:bg-card-foreground/5 transition-colors shadow-sm">
      <CardContent className="p-3">
        <div className="flex justify-between items-start">
            <p className="font-semibold text-sm leading-tight pr-4">{task.title}</p>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-6 w-6 -mr-2 -mt-1 flex-shrink-0">
                        <MoreHorizontal className="h-4 w-4" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                    <DropdownMenuItem>
                        <Edit className="mr-2 h-4 w-4" />
                        Editar
                    </DropdownMenuItem>
                     <DropdownMenuItem className="text-destructive">
                        <Trash2 className="mr-2 h-4 w-4" />
                        Eliminar
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
        <div className="flex items-center justify-between mt-3 text-xs">
          <Badge variant="outline" className={priorityStyles[task.priority]}>{task.priority}</Badge>
          
          {task.assigneeId && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <Avatar className="h-6 w-6">
                    <AvatarFallback>{getInitials(task.assigneeId)}</AvatarFallback>
                  </Avatar>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Asignado a: {task.assigneeId}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
