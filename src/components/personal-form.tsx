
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
import { DatePicker } from './ui/date-picker';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface PersonalFormProps {
    initialData?: Partial<PlantaPersonalData>;
    onSubmit: (data: PlantaPersonalData) => Promise<void>;
    isLoading?: boolean;
}

export function PersonalForm({ initialData, onSubmit, isLoading = false }: PersonalFormProps) {
    const form = useForm<PlantaPersonalData>({
        resolver: zodResolver(PlantaPersonalSchema),
        defaultValues: {
            identificacion: '',
            nombres: '',
            apellidos: '',
            tipoContrato: '',
            fechaContrato: undefined,
            fechaVencimiento: undefined,
            descripcionCargo: '',
            cargo: '',
            centroCosto: '',
            nombreCentroCosto: '',
            correo: '',
            ...initialData,
            fechaContrato: initialData?.fechaContrato ? new Date(initialData.fechaContrato) : undefined,
            fechaVencimiento: initialData?.fechaVencimiento ? new Date(initialData.fechaVencimiento) : undefined,
        },
    });
    
    const [isFechaContratoOpen, setIsFechaContratoOpen] = React.useState(false);
    const [isFechaVencimientoOpen, setIsFechaVencimientoOpen] = React.useState(false);


    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="identificacion" render={({ field }) => (
                        <FormItem><FormLabel>Identificación</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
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
                 <FormField control={form.control} name="correo" render={({ field }) => (
                    <FormItem><FormLabel>Correo Electrónico</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <FormField control={form.control} name="tipoContrato" render={({ field }) => (
                        <FormItem><FormLabel>Tipo de Contrato</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                     <FormField control={form.control} name="descripcionCargo" render={({ field }) => (
                        <FormItem><FormLabel>Descripción del Cargo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <FormField control={form.control} name="cargo" render={({ field }) => (
                        <FormItem><FormLabel>Cargo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                     <FormField control={form.control} name="centroCosto" render={({ field }) => (
                        <FormItem><FormLabel>Centro de Costo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
                 <FormField control={form.control} name="nombreCentroCosto" render={({ field }) => (
                    <FormItem><FormLabel>Nombre Centro de Costo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="fechaContrato" render={({ field }) => (
                        <FormItem><FormLabel>Fecha de Contrato</FormLabel>
                            <DatePicker date={field.value} setDate={field.onChange} isOpen={isFechaContratoOpen} setIsOpen={setIsFechaContratoOpen} />
                        <FormMessage /></FormItem>
                    )} />
                     <FormField control={form.control} name="fechaVencimiento" render={({ field }) => (
                        <FormItem><FormLabel>Fecha de Vencimiento</FormLabel>
                             <DatePicker date={field.value} setDate={field.onChange} isOpen={isFechaVencimientoOpen} setIsOpen={setIsFechaVencimientoOpen} />
                        <FormMessage /></FormItem>
                    )} />
                </div>
                
                <div className="flex justify-end pt-4">
                    <Button type="submit" disabled={isLoading}>
                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                        Guardar Empleado
                    </Button>
                </div>
            </form>
        </Form>
    );
}
