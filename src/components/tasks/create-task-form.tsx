
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { TaskSchema, type TaskData } from '@/lib/schema';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth';
import { useInventory } from '@/contexts/inventory-context';
import { saveTask } from '@/lib/actions/tasks';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Send } from 'lucide-react';

export function CreateTaskForm() {
    const { user, userProfile } = useAuth();
    const { products: inventory } = useInventory();
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(false);

    const form = useForm<TaskData>({
        resolver: zodResolver(TaskSchema),
        defaultValues: {
            title: '',
            description: '',
            status: 'PENDIENTE',
            priority: 'MEDIA',
            assetId: null,
        },
    });

    const userInventory = useMemo(() => {
        if (!user || !inventory.length) return [];
        return inventory.filter(item => item.usuarioAsignado === userProfile?.displayName || item.cedula === userProfile?.documentoIdentidad);
    }, [user, userProfile, inventory]);

    const inventoryOptions = useMemo(() => {
        return userInventory.map(item => ({
            value: item.id,
            label: `${item.nombreEquipo} (S/N: ${item.serial || 'N/A'})`,
        }));
    }, [userInventory]);

    const onSubmit = async (data: TaskData) => {
        if (!user) {
            toast({ title: 'Error', description: 'Debes iniciar sesión para crear un ticket.', variant: 'destructive'});
            return;
        }
        setIsLoading(true);
        const result = await saveTask(data, user.uid);
        setIsLoading(false);

        if (result.success) {
            toast({ title: 'Ticket Creado', description: 'Tu solicitud ha sido enviada al equipo de soporte.' });
            form.reset();
        } else {
            toast({ title: 'Error', description: result.error || 'No se pudo crear el ticket.', variant: 'destructive' });
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Crear Nuevo Ticket</CardTitle>
                <CardDescription>Describe tu problema o solicitud.</CardDescription>
            </CardHeader>
            <CardContent>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField control={form.control} name="title" render={({ field }) => (
                            <FormItem><FormLabel>Asunto</FormLabel><FormControl><Input {...field} placeholder="Ej: No puedo acceder a la VPN" /></FormControl><FormMessage /></FormItem>
                        )} />

                        <FormField control={form.control} name="description" render={({ field }) => (
                            <FormItem><FormLabel>Describe el Problema</FormLabel><FormControl><Textarea {...field} placeholder="Detalla lo que sucede, incluyendo mensajes de error si los hay." rows={5} /></FormControl><FormMessage /></FormItem>
                        )} />

                        <FormField
                            control={form.control}
                            name="assetId"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Equipo Afectado (Opcional)</FormLabel>
                                    <Select
                                        onValueChange={(value) => field.onChange(value === "none" ? null : value)}
                                        value={field.value || ""}
                                    >
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Selecciona un equipo..." />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="none">Ninguno</SelectItem>
                                            {inventoryOptions.map(option => (
                                                <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        
                        <FormField control={form.control} name="priority" render={({ field }) => (
                            <FormItem><FormLabel>Prioridad</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent><SelectItem value="BAJA">Baja</SelectItem><SelectItem value="MEDIA">Media</SelectItem><SelectItem value="ALTA">Alta</SelectItem></SelectContent></Select><FormMessage /></FormItem>
                        )} />

                        <Button type="submit" disabled={isLoading} className="w-full">
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Send className="mr-2 h-4 w-4"/>}
                            {isLoading ? 'Enviando...' : 'Enviar Ticket'}
                        </Button>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
}
