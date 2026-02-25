"use client";

import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { PlantaPersonalSchema, type PlantaPersonalData } from '@/lib/schema';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Save, Loader2, CalendarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PersonalFormProps {
    initialData?: Partial<PlantaPersonalData>;
    onSubmit: (data: PlantaPersonalData) => Promise<void>;
    isLoading?: boolean;
    className?: string;
}

export function PersonalForm({ initialData, onSubmit, isLoading = false, className }: PersonalFormProps) {
    const form = useForm<PlantaPersonalData>({
        resolver: zodResolver(PlantaPersonalSchema),
        defaultValues: {
            identificacion: '',
            nombres: '',
            apellidos: '',
            descripcion_cargo: '',
            nombre_centro_costo: '',
            correo: '',
            ...initialData,
        },
    });

    React.useEffect(() => {
        form.reset({
            identificacion: '',
            nombres: '',
            apellidos: '',
            descripcion_cargo: '',
            nombre_centro_costo: '',
            correo: '',
            ...initialData,
        });
    }, [initialData, form]);

    return (
        <Form {...form}>
            <form id="personal-form" onSubmit={form.handleSubmit(onSubmit)} className={cn("space-y-4", className)}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="identificacion" render={({ field }) => (
                        <FormItem><FormLabel>Identificación</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="correo" render={({ field }) => (
                        <FormItem><FormLabel>Correo Electrónico</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="nombres" render={({ field }) => (
                        <FormItem><FormLabel>Nombres</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="apellidos" render={({ field }) => (
                        <FormItem><FormLabel>Apellidos</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <FormField control={form.control} name="descripcion_cargo" render={({ field }) => (
                        <FormItem><FormLabel>Descripción del Cargo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                     <FormField control={form.control} name="nombre_centro_costo" render={({ field }) => (
                        <FormItem><FormLabel>Nombre Centro de Costo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
            </form>
        </Form>
    );
}