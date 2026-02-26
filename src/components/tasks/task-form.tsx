
'use client';

import React, { useEffect, useState, useMemo, useRef } from 'react';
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
import { Loader2, Save, MapPin, User as UserIcon, History } from 'lucide-react';
import { DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '../ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useInventory } from '@/contexts/inventory-context';
import { getInitials } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '../ui/scroll-area';

interface TaskFormProps {
    task?: (TaskData & { id: string }) | null;
    onSuccess: () => void;
    userId?: string;
}

export function TaskForm({ task, onSuccess, userId }: TaskFormProps) {
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(false);
    const [users, setUsers] = useState<UserProfileData[]>([]);
    const { products: inventory, loading: inventoryLoading, sedes } = useInventory();
    const [selectedAssetInfo, setSelectedAssetInfo] = useState<InventarioEquipoData | null>(null);

    const form = useForm<TaskData>({
        resolver: zodResolver(TaskSchema),
        defaultValues: {
            title: '',
            description: '',
            resolutionDetails: '',
            status: 'PENDIENTE',
            priority: 'MEDIA',
            taskType: 'OTRO',
            assigneeId: null,
            assetId: null,
            peripheralSerial: null,
            startDate: null,
            endDate: null,
            regional: '',
            municipio: '',
        },
    });
    
    const { control, handleSubmit: handleHookSubmit, setValue, getValues, watch, trigger, reset } = form;
    
    const assetId = watch('assetId');
    const status = watch('status');
    const watchedRegional = watch('regional');
    const watchedMunicipio = watch('municipio');

    const userInventory = useMemo(() => {
        if (!userId || !inventory.length) return [];
        let filteredInventory = inventory;
        if (watchedMunicipio && watchedMunicipio !== 'Todos') {
            filteredInventory = inventory.filter(item => item.ubicacion?.toLowerCase() === watchedMunicipio.toLowerCase());
        } else if (watchedRegional && watchedRegional !== 'Todos') {
            filteredInventory = inventory.filter(item => item.regional?.toLowerCase() === watchedRegional.toLowerCase());
        }
        return filteredInventory;
    }, [userId, inventory, watchedRegional, watchedMunicipio]);
    
    useEffect(() => {
        if (assetId) {
            const selectedAssetIsInList = userInventory.some(item => item.id === assetId);
            if (!selectedAssetIsInList) {
                setValue('assetId', null);
                setSelectedAssetInfo(null);
            }
        }
    }, [userInventory, assetId, setValue]);

    const inventoryOptions = useMemo(() => {
        if (inventoryLoading) return [];
        return userInventory.map(item => ({
            value: item.id,
            label: `${item.nombreEquipo} (S/N: ${item.serial || 'N/A'})`,
        }));
    }, [userInventory, inventoryLoading]);

    useEffect(() => {
        async function loadUsers() {
            const userList = await getUsers();
            setUsers(userList);
        }
        loadUsers();
    }, []);

    useEffect(() => {
        if (task) {
            form.reset({
                ...task,
                startDate: task.startDate ? new Date(task.startDate) : null,
                endDate: task.endDate ? new Date(task.endDate) : null,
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
                taskType: 'OTRO',
                assigneeId: null,
                assetId: null,
                peripheralSerial: null,
                startDate: null,
                endDate: null,
                regional: '',
                municipio: '',
            });
            setSelectedAssetInfo(null);
        }
    }, [task, form, inventory]);
    
    const regionalOptions = useMemo(() => {
        if (!sedes) return [];
        const uniqueRegionales = [...new Set(sedes.map(s => s.regional).filter(Boolean))];
        return uniqueRegionales.sort().map(r => ({ label: r, value: r }));
    }, [sedes]);

    const prevRegional = useRef(watchedRegional);

    useEffect(() => {
        if (prevRegional.current !== watchedRegional) {
            setValue('municipio', '');
        }
        prevRegional.current = watchedRegional;
    }, [watchedRegional, setValue]);

    const municipioOptions = useMemo(() => {
        if (!watchedRegional || !sedes) return [];
        return sedes
            .filter(s => s.regional === watchedRegional && s.municipio)
            .map(s => ({ label: s.municipio, value: s.municipio }))
            .sort((a, b) => a.label.localeCompare(b.label));
    }, [watchedRegional, sedes]);
    
    useEffect(() => {
        const fetchAssetInfo = async () => {
            if (assetId) {
                form.setValue('peripheralSerial', null);
                const asset = inventory.find(i => i.id === assetId);
                setSelectedAssetInfo(asset || null);
                if (asset) {
                    const currentDescription = form.getValues('description');
                    if (!currentDescription || currentDescription.startsWith('Revisión para el equipo:')) {
                       form.setValue('description', `Revisión para el equipo: ${asset.nombreEquipo || 'Equipo sin nombre'} (S/N: ${asset.serial || 'N/A'}) ubicado en ${asset.ubicacion || 'N/A'}.`);
                    }
                    if (asset.regional) setValue('regional', asset.regional);
                    if (asset.ubicacion) setValue('municipio', asset.ubicacion);
                }
            } else {
                setSelectedAssetInfo(null);
            }
        };
        fetchAssetInfo();
    }, [assetId, form, inventory, getValues, setValue]);

    const onSubmit = async (data: TaskData) => {
        if (!userId) {
            toast({ title: 'Error', description: 'No se ha podido identificar al usuario.', variant: 'destructive'});
            return;
        }
        setIsLoading(true);
        const result = task 
            ? await updateTask(task.id, data, userId, data.resolutionDetails)
            : await saveTask(data, userId);

        setIsLoading(false);
        if (result.success) {
            toast({ title: `Tarea ${task ? 'actualizada' : 'creada'}`, description: `La tarea "${data.title}" se ha guardado.` });
            onSuccess();
        } else {
            toast({ title: 'Error', description: result.error, variant: 'destructive' });
        }
    };
    
    const sortedHistory = useMemo(() => {
        if (!task?.history) return [];
        return [...task.history].sort((a, b) => new Date(b.timestamp as string).getTime() - new Date(a.timestamp as string).getTime());
    }, [task?.history]);

    return (
        <>
            <DialogHeader className="p-4 bg-primary text-primary-foreground rounded-t-lg">
                <DialogTitle>{task ? 'Editar Tarea' : 'Nueva Tarea'}</DialogTitle>
                <DialogDescription className="text-primary-foreground/80">
                    {task ? 'Modifica los detalles de la tarea.' : 'Completa la información para crear una nueva tarea.'}
                </DialogDescription>
            </DialogHeader>
            <Form {...form}>
                <form onSubmit={handleHookSubmit(onSubmit)} className="flex flex-col h-full">
                    <div className="flex-grow space-y-4 p-6 max-h-[65vh] overflow-y-auto">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div className="md:col-span-2">
                                <FormField control={form.control} name="title" render={({ field }) => (
                                    <FormItem><FormLabel>Título</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                            </div>
                            <div className="md:col-span-2">
                                <FormField control={form.control} name="taskType" render={({ field }) => (
                                    <FormItem><FormLabel>Tipo de Tarea</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                                            <SelectContent>
                                                <SelectItem value="MANTENIMIENTO">Mantenimiento</SelectItem>
                                                <SelectItem value="REVISION">Revisión</SelectItem>
                                                <SelectItem value="ACOMPAÑAMIENTO">Acompañamiento</SelectItem>
                                                <SelectItem value="OTRO">Otro</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    <FormMessage /></FormItem>
                                )} />
                            </div>
                            <div className="md:col-span-1">
                                <FormField
                                    control={form.control}
                                    name="regional"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Regional</FormLabel>
                                            <Select onValueChange={field.onChange} value={field.value || ''}>
                                                <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar regional..." /></SelectTrigger></FormControl>
                                                <SelectContent>
                                                    <ScrollArea className="h-60">
                                                        {regionalOptions.map(option => (
                                                            <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                                        ))}
                                                    </ScrollArea>
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                            <div className="md:col-span-1">
                                <FormField
                                    control={form.control}
                                    name="municipio"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Municipio</FormLabel>
                                            <Select onValueChange={field.onChange} value={field.value || ''} disabled={!watchedRegional}>
                                                <FormControl><SelectTrigger><SelectValue placeholder={!watchedRegional ? "Selecciona una regional" : "Seleccionar municipio..."} /></SelectTrigger></FormControl>
                                                <SelectContent>
                                                    <ScrollArea className="h-60">
                                                    {municipioOptions.map(option => (
                                                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                                    ))}
                                                    </ScrollArea>
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                            <div className="md:col-span-1">
                                <FormField control={form.control} name="startDate" render={({ field }) => (
                                    <FormItem className="flex flex-col"><FormLabel>Fecha de Inicio</FormLabel><DatePicker date={field.value || undefined} setDate={(date) => field.onChange(date)} /></FormItem>
                                )} />
                            </div>
                            <div className="md:col-span-1">
                                <FormField control={form.control} name="endDate" render={({ field }) => (
                                    <FormItem className="flex flex-col"><FormLabel>Fecha de Fin</FormLabel><DatePicker date={field.value || undefined} setDate={(date) => field.onChange(date)} /></FormItem>
                                )} />
                            </div>
                            <div className="md:col-span-4">
                                <FormField control={form.control} name="assetId" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Activo del Inventario (Opcional)</FormLabel>
                                        <Select onValueChange={(value) => field.onChange(value === "none" ? null : value)} value={field.value || 'none'} disabled={!watchedMunicipio}>
                                            <FormControl><SelectTrigger><SelectValue placeholder={!watchedMunicipio ? "Selecciona un municipio primero" : "Selecciona un equipo..."} /></SelectTrigger></FormControl>
                                            <SelectContent>
                                                <ScrollArea className="h-60">
                                                    <SelectItem value="none">Ninguno</SelectItem>
                                                    {inventoryOptions.map(option => (
                                                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                                    ))}
                                                </ScrollArea>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )} />
                            </div>
                            {selectedAssetInfo && (
                                <div className="md:col-span-4">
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
                                </div>
                            )}
                            {selectedAssetInfo && selectedAssetInfo.dispositivosAdicionales && selectedAssetInfo.dispositivosAdicionales.length > 0 && (
                                <div className="md:col-span-4">
                                    <FormField control={form.control} name="peripheralSerial" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Periférico Específico (Opcional)</FormLabel>
                                            <Select onValueChange={(value) => field.onChange(value === "NONE" ? null : value)} value={field.value || "NONE"}>
                                                <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar un periférico..."/></SelectTrigger></FormControl>
                                                <SelectContent>
                                                    <SelectItem value="NONE">Ninguno (Tarea para el equipo principal)</SelectItem>
                                                    {selectedAssetInfo.dispositivosAdicionales.map((p, index) => (
                                                        <SelectItem key={p.serial || `perif-${index}`} value={p.serial || `no-serial-${index}`}>
                                                            {p.tipo} {p.marca} (S/N: {p.serial || 'No especificado'})
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                </div>
                            )}
                            <div className="md:col-span-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                                <FormField control={form.control} name="status" render={({ field }) => (
                                    <FormItem><FormLabel>Estado</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent><SelectItem value="PENDIENTE">Pendiente</SelectItem><SelectItem value="EN CURSO">En Curso</SelectItem><SelectItem value="EN ESPERA">En Espera</SelectItem><SelectItem value="COMPLETADO">Completado</SelectItem></SelectContent></Select><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="priority" render={({ field }) => (
                                    <FormItem><FormLabel>Prioridad</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent><SelectItem value="BAJA">Baja</SelectItem><SelectItem value="MEDIA">Media</SelectItem><SelectItem value="ALTA">Alta</SelectItem><SelectItem value="URGENTE">Urgente</SelectItem></SelectContent></Select><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="assigneeId" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Asignado a</FormLabel>
                                        <Select
                                            onValueChange={(value) => {
                                                field.onChange(value === "UNASSIGNED" ? null : value);
                                            }}
                                            value={field.value || 'UNASSIGNED'}
                                        >
                                            <FormControl><SelectTrigger><SelectValue placeholder="Sin asignar"/></SelectTrigger></FormControl>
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
                                )} />
                            </div>
                            <div className="md:col-span-4">
                                <FormField control={form.control} name="description" render={({ field }) => (
                                    <FormItem><FormLabel>Descripción</FormLabel><FormControl><Textarea {...field} rows={4} /></FormControl><FormMessage /></FormItem>
                                )} />
                            </div>
                            {(status === 'EN CURSO' || status === 'COMPLETADO' || status === 'EN ESPERA') && (
                                <div className="md:col-span-4">
                                    <FormField control={form.control} name="resolutionDetails" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Observaciones de la Revisión</FormLabel>
                                            <FormControl>
                                                <Textarea {...field} value={field.value ?? ''} placeholder="Añade aquí los detalles técnicos, diagnóstico y solución aplicada..." />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                </div>
                            )}
                        </div>
                        
                        {task && (
                            <Accordion type="single" collapsible className="w-full px-4">
                                <AccordionItem value="history">
                                    <AccordionTrigger>Historial de Actividad</AccordionTrigger>
                                    <AccordionContent>
                                        {sortedHistory.length > 0 ? (
                                            <div className="space-y-6 max-h-60 overflow-y-auto p-1">
                                                {sortedHistory.map((entry, index) => (
                                                    <div key={index} className="flex gap-3">
                                                        <div className="flex flex-col items-center">
                                                            <Avatar className="h-6 w-6 text-xs"><AvatarFallback>{getInitials(entry.userName)}</AvatarFallback></Avatar>
                                                            {index < sortedHistory.length - 1 && <div className="w-px flex-grow bg-border"></div>}
                                                        </div>
                                                        <div className="pb-4">
                                                            <p className="text-sm">
                                                                <span className="font-semibold">{entry.userName}</span>
                                                                <span className="text-muted-foreground"> {entry.action.toLowerCase()}:</span>
                                                            </p>
                                                            {entry.details && <p className="text-xs text-muted-foreground italic mt-1 pl-2 border-l-2 ml-2">"{entry.details}"</p>}
                                                            <p className="text-xs text-muted-foreground mt-1">{format(new Date(entry.timestamp as string), 'Pp', { locale: es })}</p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-sm text-muted-foreground text-center py-4">No hay historial para esta tarea.</p>
                                        )}
                                    </AccordionContent>
                                </AccordionItem>
                            </Accordion>
                        )}
                    </div>
                    <DialogFooter className="p-4 border-t bg-background sm:justify-end">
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
