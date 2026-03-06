

"use client";

import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { TaskData, UserProfileData, InventarioEquipoData } from '@/lib/schema';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { getInitials } from '@/lib/utils';
import { HardDrive, Plane, FileText, ShoppingCart } from 'lucide-react';
import Link from 'next/link';
import { Button } from '../ui/button';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { cn } from "@/lib/utils";

interface TaskCardProps {
  task: TaskData & { id: string };
  users: UserProfileData[];
  inventory: (InventarioEquipoData & { id: string })[];
  onClick: () => void;
  userProfile: UserProfileData | null;
}

const priorityStyles: { [key: string]: string } = {
  "BAJA": "bg-blue-100 text-blue-800",
  "MEDIA": "bg-yellow-100 text-yellow-800",
  "ALTA": "bg-orange-100 text-orange-800",
  "URGENTE": "bg-red-100 text-red-800",
};

export function TaskCard({ task, users, inventory, onClick, userProfile }: TaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 'auto',
    opacity: isDragging ? 0.7 : 1,
  };

  const assignee = users.find(u => u.id === task.assigneeId);
  const assigneeName = assignee?.displayName || 'Sin Asignar';
  const asset = task.assetId ? inventory.find(i => i.id === task.assetId) : null;
  
  const viaticosUrl = new URLSearchParams();
  if (task.municipio) viaticosUrl.set('municipioDestino', task.municipio);
  if (task.title) viaticosUrl.set('descripcion', `Para tarea: ${'' + task.title}`);
  if (task.startDate) viaticosUrl.set('fechaSalida', new Date(task.startDate).toISOString());
  if (task.endDate) viaticosUrl.set('fechaRetorno', new Date(task.endDate).toISOString());
  viaticosUrl.set('sourceTaskId', task.id);
  const viaticosQueryString = viaticosUrl.toString();

  const showViaticoButton = task.municipio && assignee?.location && task.municipio.trim().toLowerCase() !== assignee.location.trim().toLowerCase();
  const showActaButton = task.assetId && (task.taskType === 'MANTENIMIENTO' || task.taskType === 'REVISION');
  const showRepuestoButton = task.assetId && (task.taskType === 'MANTENIMIENTO' || task.taskType === 'REVISION');

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <Card onClick={onClick} className="mb-2 cursor-grab active:cursor-grabbing hover:bg-card-foreground/5 transition-colors shadow-sm flex flex-col">
        <CardContent className="p-3 pb-2 flex-grow">
          <div className="flex justify-between items-start">
              <p className="font-semibold text-sm leading-tight pr-4">{task.title}</p>
              {asset && (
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
          
          {asset && (
            <div className="mt-2 text-xs text-muted-foreground space-y-1">
              <p className="truncate"><b>Equipo:</b> {asset.nombreEquipo}</p>
            </div>
          )}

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
        {(showViaticoButton || showActaButton || showRepuestoButton) && (
            <CardFooter className="p-2 pt-0 border-t mt-2 flex gap-2">
                {showViaticoButton && (
                    <Button asChild variant="outline" size="xs" className="flex-1" onClick={(e) => e.stopPropagation()}>
                        <Link href={`/financiera/viaticos/solicitud?${viaticosQueryString}`}>
                            <Plane className="h-3 w-3 mr-1.5" />
                            Solicitar Viático
                        </Link>
                    </Button>
                )}
                {showActaButton && (
                    <Button asChild variant="outline" size="xs" className="flex-1" onClick={(e) => e.stopPropagation()}>
                        <Link href={`/crear-acta?sourceTaskId=${task.id}&inventarioId=${task.assetId}`}>
                            <FileText className="h-3 w-3 mr-1.5" />
                            Crear Acta
                        </Link>
                    </Button>
                )}
                {showRepuestoButton && (
                    <Button asChild variant="outline" size="xs" className="flex-1" onClick={(e) => e.stopPropagation()}>
                        <Link href={`/elab?source_task_id=${task.id}&source_asset_id=${task.assetId}`}>
                            <ShoppingCart className="h-3 w-3 mr-1.5" />
                            Solicitar Repuesto
                        </Link>
                    </Button>
                )}
            </CardFooter>
        )}
      </Card>
    </div>
  );
}

    
