
"use client";

import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, Save } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { SupplierData } from '@/lib/schema';

const supplierFormSchema = z.object({
  nombre: z.string().min(3, "El nombre es requerido."),
  nit: z.string().min(5, "El NIT es requerido.").optional().or(z.literal('')),
  direccion: z.string().min(5, "La dirección es requerida.").optional().or(z.literal('')),
  ciudad: z.string().min(3, "La ciudad es requerida.").optional().or(z.literal('')),
  telefono: z.string().min(7, "El teléfono es requerido.").optional().or(z.literal('')),
  email: z.string().email("Correo electrónico inválido.").optional().or(z.literal('')),
  contacto: z.string().min(3, "El nombre del contacto es requerido.").optional().or(z.literal('')),
});

type SupplierFormValues = z.infer<typeof supplierFormSchema>;

interface SupplierFormProps {
    initialData?: Partial<SupplierData>;
    onSubmit: (data: SupplierFormValues) => Promise<void>;
    isLoading?: boolean;
    className?: string;
}

export function SupplierForm({ initialData, onSubmit, isLoading = false, className }: SupplierFormProps) {
    const form = useForm<SupplierFormValues>({
        resolver: zodResolver(supplierFormSchema),
        defaultValues: {
            nombre: '',
            nit: '',
            direccion: '',
            ciudad: '',
            telefono: '',
            email: '',
            contacto: '',
            ...initialData
        },
    });
    
    React.useEffect(() => {
        form.reset(initialData || {
            nombre: '',
            nit: '',
            direccion: '',
            ciudad: '',
            telefono: '',
            email: '',
            contacto: '',
        });
    }, [initialData, form]);

    return (
        <Form {...form}>
            <form id="supplier-form-id" onSubmit={form.handleSubmit(onSubmit)} className={cn("space-y-4", className)}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="nombre" render={({ field }) => (
                        <FormItem><FormLabel>Nombre Proveedor</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="nit" render={({ field }) => (
                        <FormItem><FormLabel>NIT</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
                <FormField control={form.control} name="direccion" render={({ field }) => (
                    <FormItem><FormLabel>Dirección</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="ciudad" render={({ field }) => (
                        <FormItem><FormLabel>Ciudad</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="telefono" render={({ field }) => (
                        <FormItem><FormLabel>Teléfono</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="email" render={({ field }) => (
                        <FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="contacto" render={({ field }) => (
                        <FormItem><FormLabel>Contacto Principal</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
            </form>
        </Form>
    );
}

// Export the Zod schema if it needs to be used elsewhere
export { supplierFormSchema };
export type { SupplierFormValues };
