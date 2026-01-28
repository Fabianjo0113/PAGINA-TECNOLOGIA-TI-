
'use client';

import React, { useEffect, useState } from 'react';
import { getTasks } from '@/lib/actions/tasks';
import { useAuth } from '@/hooks/use-auth';
import { type TaskData } from '@/lib/schema';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Loader2, Ticket } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"


const statusStyles: { [key: string]: string } = {
  "PENDIENTE": "bg-blue-100 text-blue-800",
  "EN CURSO": "bg-yellow-100 text-yellow-800",
  "EN ESPERA": "bg-orange-100 text-orange-800",
  "COMPLETADO": "bg-green-100 text-green-800",
};

export function MyTasksList() {
    const { user } = useAuth();
    const [tasks, setTasks] = useState<(TaskData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedTask, setSelectedTask] = useState<(TaskData & { id: string }) | null>(null);

    useEffect(() => {
        if (user) {
            getTasks({ userId: user.uid }).then(data => {
                setTasks(data);
                setLoading(false);
            });
        }
    }, [user]);

    if (loading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Mis Solicitudes</CardTitle>
                    <CardDescription>Historial de tus tickets de soporte.</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-center p-12">
                    <Loader2 className="h-8 w-8 animate-spin" />
                </CardContent>
            </Card>
        );
    }

    return (
        <>
            <Card>
                <CardHeader>
                    <CardTitle>Mis Solicitudes</CardTitle>
                    <CardDescription>Historial de tus tickets de soporte.</CardDescription>
                </CardHeader>
                <CardContent>
                     <div className="table-responsive">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Asunto</TableHead>
                                    <TableHead>Fecha Creación</TableHead>
                                    <TableHead>Estado</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {tasks.length > 0 ? (
                                    tasks.map(task => (
                                        <TableRow key={task.id} className="cursor-pointer" onClick={() => setSelectedTask(task)}>
                                            <TableCell className="font-medium">{task.title}</TableCell>
                                            <TableCell>{task.createdAt ? format(new Date(task.createdAt), 'Pp', { locale: es }) : 'N/A'}</TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className={cn(statusStyles[task.status])}>
                                                    {task.status}
                                                </Badge>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={3} className="h-24 text-center">
                                            No has creado ninguna solicitud todavía.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                     </div>
                </CardContent>
            </Card>
            
            <Dialog open={!!selectedTask} onOpenChange={() => setSelectedTask(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{selectedTask?.title}</DialogTitle>
                        <DialogDescription>
                            Creado el {selectedTask?.createdAt ? format(new Date(selectedTask.createdAt), 'PPP', { locale: es }) : ''}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4 text-sm">
                        <p><strong>Estado: </strong><Badge variant="outline" className={cn(statusStyles[selectedTask?.status || 'PENDIENTE'])}>{selectedTask?.status}</Badge></p>
                        <div>
                            <h4 className="font-semibold">Descripción:</h4>
                            <p className="text-muted-foreground">{selectedTask?.description}</p>
                        </div>
                        {selectedTask?.resolutionDetails && (
                             <div>
                                <h4 className="font-semibold">Última Actualización / Resolución:</h4>
                                <p className="text-muted-foreground italic border-l-2 pl-3 mt-1">"{selectedTask.resolutionDetails}"</p>
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
