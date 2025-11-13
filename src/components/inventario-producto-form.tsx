"use client";

import React from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { InventarioProductoFormSchema, type InventarioProductoFormValues } from '@/lib/schema';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Save, PlusCircle, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Textarea } from './ui/textarea';
import Image from 'next/image';

interface InventarioProductoFormProps {
    onSubmit: (data: InventarioProductoFormValues) => Promise<void>;
    isLoading?: boolean;
    className?: string;
}

const categories = [
    "Componentes Internos",
    "Periféricos",
    "Dispositivos de Red",
    "Partes de Carcasa",
    "Cables y Adaptadores",
    "Otro"
];

export function InventarioProductoForm({ onSubmit, isLoading = false, className }: InventarioProductoFormProps) {
    const form = useForm<InventarioProductoFormValues>({
        resolver: zodResolver(InventarioProductoFormSchema),
        defaultValues: {
            nombre: '',
            description: '',
            categoria: '',
            codigo: '',
            stock: 0,
            servitag: '',
            numeroActivo: '',
            condition: 'Reacondicionado', // Default condition for recovered parts
            imageUrls: [],
        },
    });

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "imageUrls"
      });
    
    const imageUrls = form.watch('imageUrls');
    
    const isUrlValid = (url: string | undefined | null): boolean => {
        if (!url) return false;
        try {
          new URL(url.trim());
          return true;
        } catch (_) {
          return false;
        }
    };


    return (
        <Form {...form}>
            <form id="product-form" onSubmit={form.handleSubmit(onSubmit)} className={cn("space-y-4", className)}>
                <FormField
                    control={form.control}
                    name="nombre"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Nombre del Producto</FormLabel>
                            <FormControl><Input placeholder="Ej: Memoria RAM 8GB DDR4" {...field} /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                 <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Descripción</FormLabel>
                        <FormControl><Textarea placeholder="Describe el producto, sus características, compatibilidad, etc." {...field} rows={3} /></FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                        control={form.control}
                        name="stock"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Stock (Unidades disponibles)</FormLabel>
                                <FormControl><Input type="number" placeholder="0" {...field} onChange={e => field.onChange(parseInt(e.target.value, 10) || 0)} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="codigo"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Código (Opcional)</FormLabel>
                                <FormControl><Input {...field} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <FormField
                        control={form.control}
                        name="categoria"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Categoría</FormLabel>
                                <FormControl><Input placeholder="Ej: Componentes, Periféricos" {...field} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                     <FormField
                        control={form.control}
                        name="condition"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Condición del Producto</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Selecciona una condición" />
                                </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                <SelectItem value="Nuevo">Nuevo</SelectItem>
                                <SelectItem value="Reacondicionado">Reacondicionado</SelectItem>
                                </SelectContent>
                            </Select>
                            <FormMessage />
                            </FormItem>
                        )}
                        />
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                        control={form.control}
                        name="servitag"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Servitag/Serie del Equipo Dañado</FormLabel>
                                <FormControl><Input {...field} placeholder="Ej: ABC123XYZ" /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="numeroActivo"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Nº de Activo del Equipo Dañado</FormLabel>
                                <FormControl><Input {...field} placeholder="Ej: 1002345" /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>
                
                 <div>
                    <FormLabel>URLs de Imágenes</FormLabel>
                    <div className="space-y-2 mt-2">
                        {fields.map((field, index) => (
                        <FormField
                            key={field.id}
                            control={form.control}
                            name={`imageUrls.${index}`}
                            render={({ field }) => (
                            <FormItem>
                                <div className="flex items-center gap-2">
                                <FormControl>
                                    <Input placeholder="https://ejemplo.com/imagen.png" {...field} />
                                </FormControl>
                                <Button type="button" variant="destructive" size="icon" onClick={() => remove(index)}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                                </div>
                                <FormMessage />
                            </FormItem>
                            )}
                        />
                        ))}
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="mt-2"
                            onClick={() => append("")}
                        >
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Agregar URL de Imagen
                        </Button>
                    </div>
                </div>

                 <div className="flex justify-end pt-4">
                    <Button type="submit" disabled={isLoading}>
                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                        Crear Producto
                    </Button>
                </div>
            </form>
        </Form>
    );
}
