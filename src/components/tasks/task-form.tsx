'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { TaskSchema, type TaskData, type UserProfileData, type InventarioEquipoData } from '@/lib/schema';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker';
import { useToast } from '@/hooks/use-toast';
import { saveTask, updateTask } from '@/lib/actions/tasks';
import { getUsers } from '@/lib/actions/users';
import { getInventarioEquipos } from '@/lib/actions/inventory';
import { Loader2, Save } from 'lucide-react';
import { DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Combobox } from '../ui/combobox';

interface TaskFormProps {
    task?: (TaskData & { id: string }) | null;
    onSuccess: () => void;
}

export function TaskForm({ task, onSuccess }: TaskFormProps) {
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(false);
    const [users, setUsers] = useState<UserProfileData[]>([]);
    const [inventory, setInventory] = useState<(InventarioEquipoData & { id: string })[]>([]);

    const form = useForm<TaskData>({
        resolver: zodResolver(TaskSchema),
        defaultValues: {
            title: '',
            description: '',
            status: 'PENDIENTE',
            priority: 'MEDIA',
            assigneeId: null,
            assetId: null,
            dueDate: null,
        },
    });

    useEffect(() => {
        async function loadData() {
            const [userList, inventoryList] = await Promise.all([
                getUsers(),
                getInventarioEquipos()
            ]);
            setUsers(userList);
            setInventory(inventoryList);
        }
        loadData();
    }, []);

    useEffect(() => {
        if (task) {
            form.reset({
                ...task,
                dueDate: task.dueDate ? new Date(task.dueDate) : null,
            });
        } else {
            form.reset({
                title: '',
                description: '',
                status: 'PENDIENTE',
                priority: 'MEDIA',
                assigneeId: null,
                assetId: null,
                dueDate: null,
            });
        }
    }, [task, form]);
    
    const inventoryOptions = useMemo(() => {
        return inventory.map(item => ({
            value: item.id,
            label: `${item.nombreEquipo} (S/N: ${item.serial || 'N/A'})`,
        }));
    }, [inventory]);

    const onSubmit = async (data: TaskData) => {
        setIsLoading(true);
        const result = task 
            ? await updateTask(task.id, data) 
            : await saveTask(data);

        setIsLoading(false);
        if (result.success) {
            toast({ title: `Tarea ${task ? 'actualizada' : 'creada'}`, description: `La tarea "${data.title}" se ha guardado.` });
            onSuccess();
        } else {
            toast({ title: 'Error', description: result.error, variant: 'destructive' });
        }
    };

    return (
        <>
            <DialogHeader>
                <DialogTitle>{task ? 'Editar Tarea' : 'Nueva Tarea'}</DialogTitle>
                <DialogDescription>
                    {task ? 'Modifica los detalles de la tarea.' : 'Completa la información para crear una nueva tarea.'}
                </DialogDescription>
            </DialogHeader>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4 max-h-[70vh] overflow-y-auto pr-4">
                    <FormField control={form.control} name="title" render={({ field }) => (
                        <FormItem><FormLabel>Título</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="description" render={({ field }) => (
                        <FormItem><FormLabel>Descripción</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <div className="grid grid-cols-2 gap-4">
                        <FormField control={form.control} name="status" render={({ field }) => (
                            <FormItem><FormLabel>Estado</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent><SelectItem value="PENDIENTE">Pendiente</SelectItem><SelectItem value="EN PROGRESO">En Progreso</SelectItem><SelectItem value="BLOQUEADO">Bloqueado</SelectItem><SelectItem value="COMPLETADO">Completado</SelectItem></SelectContent></Select><FormMessage /></FormItem>
                        )} />
                        <FormField control={form.control} name="priority" render={({ field }) => (
                            <FormItem><FormLabel>Prioridad</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent><SelectItem value="BAJA">Baja</SelectItem><SelectItem value="MEDIA">Media</SelectItem><SelectItem value="ALTA">Alta</SelectItem><SelectItem value="URGENTE">Urgente</SelectItem></SelectContent></Select><FormMessage /></FormItem>
                        )} />
                    </div>
                     <div className="grid grid-cols-2 gap-4">
                         <FormField
                            control={form.control}
                            name="assigneeId"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Asignado a</FormLabel>
                                    <Select
                                        onValueChange={(value) => {
                                            field.onChange(value === "UNASSIGNED" ? null : value);
                                        }}
                                        value={field.value || 'UNASSIGNED'}
                                    >
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Sin asignar"/>
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="UNASSIGNED">Sin asignar</SelectItem>
                                            {users.map(u => (
                                                <SelectItem key={u.id} value={u.id!}>
                                                    {u.displayName}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField control={form.control} name="dueDate" render={({ field }) => (
                           <FormItem><FormLabel>Fecha Límite</FormLabel><DatePicker date={field.value || undefined} setDate={(date) => field.onChange(date)} /></FormItem>
                        )} />
                    </div>
                    <FormField
                        control={form.control}
                        name="assetId"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Activo del Inventario (Opcional)</FormLabel>
                                <Combobox
                                    options={inventoryOptions}
                                    value={field.value || ''}
                                    onChange={(value) => field.onChange(value || null)}
                                    placeholder="Buscar equipo por nombre o serial..."
                                    useInternalSearch
                                />
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <DialogFooter className="pt-4">
                        <Button type="submit" disabled={isLoading}>
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Save className="mr-2 h-4 w-4"/>}
                            Guardar
                        </Button>
                    </DialogFooter>
                </form>
            </Form>
        </>
    );
}
