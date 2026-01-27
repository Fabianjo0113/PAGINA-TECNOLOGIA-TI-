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
import { getInventarioEquipos, findInventarioById } from '@/lib/actions/inventory';
import { Loader2, Save, MapPin, User as UserIcon } from 'lucide-react';
import { DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Combobox } from '../ui/combobox';
import { Badge } from '../ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';

interface TaskFormProps {
    task?: (TaskData & { id: string }) | null;
    onSuccess: () => void;
}

export function TaskForm({ task, onSuccess }: TaskFormProps) {
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(false);
    const [users, setUsers] = useState<UserProfileData[]>([]);
    const [inventory, setInventory] = useState<(InventarioEquipoData & { id: string })[]>([]);
    const [selectedAssetInfo, setSelectedAssetInfo] = useState<InventarioEquipoData | null>(null);

    const form = useForm<TaskData>({
        resolver: zodResolver(TaskSchema),
        defaultValues: {
            title: '',
            description: '',
            resolutionDetails: '',
            status: 'PENDIENTE',
            priority: 'MEDIA',
            assigneeId: null,
            assetId: null,
            peripheralSerial: null,
            dueDate: null,
        },
    });
    
    const assetId = form.watch('assetId');
    const status = form.watch('status');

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
                peripheralSerial: task.peripheralSerial || null,
            });
            if(task.assetId) {
                const asset = inventory.find(i => i.id === task.assetId);
                setSelectedAssetInfo(asset || null);
            }
        } else {
            form.reset({
                title: '',
                description: '',
                resolutionDetails: '',
                status: 'PENDIENTE',
                priority: 'MEDIA',
                assigneeId: null,
                assetId: null,
                peripheralSerial: null,
                dueDate: null,
            });
            setSelectedAssetInfo(null);
        }
    }, [task, form, inventory]);
    
    useEffect(() => {
        const fetchAssetInfo = async () => {
            if (assetId) {
                form.setValue('peripheralSerial', null);
                const asset = await findInventarioById(assetId);
                setSelectedAssetInfo(asset);
                if (asset) {
                    const currentDescription = form.getValues('description');
                    if (!currentDescription || currentDescription.startsWith('Revisión para el equipo:')) {
                       form.setValue('description', `Revisión para el equipo: ${asset.nombreEquipo} (S/N: ${asset.serial || 'N/A'}) ubicado en ${asset.ubicacion}.`);
                    }
                }
            } else {
                setSelectedAssetInfo(null);
            }
        };
        fetchAssetInfo();
    }, [assetId, form]);

    const inventoryOptions = useMemo(() => {
        return inventory.map(item => ({
            value: item.id,
            label: `${item.nombreEquipo || 'Equipo sin nombre'} (Asignado a: ${item.usuarioAsignado || 'N/A'}) - S/N: ${item.serial || 'N/A'}, Placa: ${item.placa || 'N/A'}`,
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
                                />
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    {selectedAssetInfo && (
                        <Card className="bg-muted/50">
                            <CardContent className="p-3 text-xs grid grid-cols-2 gap-x-4 gap-y-1">
                                <div className="flex items-center gap-2 text-muted-foreground">
                                    <MapPin className="h-4 w-4" /> <strong>Ubicación:</strong>
                                    <span className="text-foreground">{selectedAssetInfo.ubicacion || 'N/A'}</span>
                                </div>
                                <div className="flex items-center gap-2 text-muted-foreground">
                                    <UserIcon className="h-4 w-4" /> <strong>Responsable:</strong>
                                    <span className="text-foreground">{selectedAssetInfo.usuarioAsignado || 'N/A'}</span>
                                </div>
                            </CardContent>
                        </Card>
                    )}
                    
                    {selectedAssetInfo && selectedAssetInfo.dispositivosAdicionales && selectedAssetInfo.dispositivosAdicionales.length > 0 && (
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-base">Periféricos Asociados</CardTitle>
                                <CardDescription className="text-xs">Si la tarea es para un periférico, selecciónalo.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <FormField
                                    control={form.control}
                                    name="peripheralSerial"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormControl>
                                                <RadioGroup
                                                    onValueChange={field.onChange}
                                                    value={field.value || ""}
                                                    className="grid grid-cols-1 md:grid-cols-2 gap-2"
                                                >
                                                {(selectedAssetInfo.dispositivosAdicionales || []).map((p, index) => (
                                                    <FormItem key={p.serial || `periph-${index}`} className="flex items-center space-x-3 space-y-0 border rounded-lg p-3 hover:bg-muted has-[:checked]:bg-primary/10 has-[:checked]:border-primary">
                                                        <FormControl>
                                                            <RadioGroupItem value={p.serial || `no-serial-${index}`} />
                                                        </FormControl>
                                                        <FormLabel className="font-normal w-full cursor-pointer">
                                                            <div className="flex justify-between items-center">
                                                                <span className="text-sm">{p.tipo} {p.marca}</span>
                                                                <Badge variant="outline">{p.modelo}</Badge>
                                                            </div>
                                                            <p className="text-xs text-muted-foreground">S/N: {p.serial || 'No especificado'}</p>
                                                        </FormLabel>
                                                    </FormItem>
                                                ))}
                                                </RadioGroup>
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </CardContent>
                        </Card>
                    )}
                    
                    <FormField control={form.control} name="description" render={({ field }) => (
                        <FormItem><FormLabel>Descripción</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
                    )} />

                    {(status === 'EN CURSO' || status === 'COMPLETADO' || status === 'EN ESPERA') && (
                        <FormField control={form.control} name="resolutionDetails" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Observaciones de la Revisión</FormLabel>
                                <FormControl>
                                    <Textarea {...field} value={field.value ?? ''} placeholder="Añade aquí los detalles técnicos, diagnóstico y solución aplicada..." />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />
                    )}

                    <div className="grid grid-cols-2 gap-4">
                        <FormField control={form.control} name="status" render={({ field }) => (
                            <FormItem><FormLabel>Estado</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent><SelectItem value="PENDIENTE">Pendiente</SelectItem><SelectItem value="EN CURSO">En Curso</SelectItem><SelectItem value="EN ESPERA">En Espera</SelectItem><SelectItem value="COMPLETADO">Completado</SelectItem></SelectContent></Select><FormMessage /></FormItem>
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
                           <FormItem className="flex flex-col"><FormLabel>Fecha Límite</FormLabel><DatePicker date={field.value || undefined} setDate={(date) => field.onChange(date)} /></FormItem>
                        )} />
                    </div>
                    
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
