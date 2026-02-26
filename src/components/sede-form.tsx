
"use client";

import React, { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { type SedeData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, Save } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { regionalData } from '@/lib/nomenclatura-data';
import { DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui/dialog';

const sedeFormSchema = z.object({
    regional: z.string().min(1, 'La regional es requerida.'),
    municipio: z.string().min(1, 'El municipio es requerido.'),
    direccion: z.string().optional(),
    telefono: z.string().optional(),
    celular: z.string().optional(),
    codigo: z.string().optional(),
});

type SedeFormValues = z.infer<typeof sedeFormSchema>;

interface SedeFormProps {
    sede: (SedeData & { id: string }) | null;
    onSave: (data: SedeData) => Promise<void>;
    onCancel: () => void;
    isSaving: boolean;
}

export function SedeForm({ sede, onSave, onCancel, isSaving }: SedeFormProps) {
    const form = useForm<SedeFormValues>({
        resolver: zodResolver(sedeFormSchema),
        defaultValues: {
            regional: '',
            municipio: '',
            direccion: '',
            telefono: '',
            celular: '',
            codigo: '',
            ...sede
        },
    });

    useEffect(() => {
        form.reset(sede || {
            regional: '',
            municipio: '',
            direccion: '',
            telefono: '',
            celular: '',
            codigo: '',
        });
    }, [sede, form]);

    const onSubmit = (data: SedeFormValues) => {
        onSave(data as SedeData);
    };

    const uniqueRegionales = useMemo(() => [...new Set(regionalData.map(item => item.departamento).filter(Boolean))].map(r => ({label: r, value: r})), []);

    return (
        <>
            <DialogHeader>
                <DialogTitle>{sede ? 'Editar Sede' : 'Nueva Sede'}</DialogTitle>
                <DialogDescription>
                    {sede ? `Modifica los detalles para ${sede.municipio}.` : 'Completa los detalles para una nueva sede.'}
                </DialogDescription>
            </DialogHeader>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 p-6 max-h-[70vh] overflow-y-auto">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField control={form.control} name="municipio" render={({ field }) => (
                            <FormItem><FormLabel>Municipio</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                        <FormField control={form.control} name="regional" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Regional</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl>
                                    <SelectContent>
                                        {uniqueRegionales.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )} />
                    </div>
                    <FormField control={form.control} name="direccion" render={({ field }) => (
                        <FormItem><FormLabel>Dirección</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField control={form.control} name="telefono" render={({ field }) => (
                            <FormItem><FormLabel>Teléfono</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                        <FormField control={form.control} name="celular" render={({ field }) => (
                            <FormItem><FormLabel>Celular</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                    </div>
                     <FormField control={form.control} name="codigo" render={({ field }) => (
                        <FormItem><FormLabel>Código</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                </form>
            </Form>
            <DialogFooter className="p-6 border-t">
                <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
                <Button type="submit" form="sede-form" onClick={form.handleSubmit(onSubmit)} disabled={isSaving}>
                    {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    Guardar
                </Button>
            </DialogFooter>
        </>
    );
}
