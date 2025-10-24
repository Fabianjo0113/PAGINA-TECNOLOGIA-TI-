
"use client";

import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { InventarioProductoSchema, type InventarioProductoData } from '@/lib/schema';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Save } from 'lucide-react';
import { cn } from '@/lib/utils';

interface InventarioProductoFormProps {
    onSubmit: (data: InventarioProductoData) => Promise<void>;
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
    const form = useForm<InventarioProductoData>({
        resolver: zodResolver(InventarioProductoSchema),
        defaultValues: {
            nombre: '',
            categoria: '',
            codigo: '',
            stock: 0,
            servitag: '',
            numeroActivo: '',
        },
    });

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className={cn("space-y-4", className)}>
                <FormField
                    control={form.control}
                    name="nombre"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Nombre del Producto</FormLabel>
                            <FormControl><Input {...field} className="bg-[#333] border-none text-white" /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                        control={form.control}
                        name="categoria"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Categoría</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl><SelectTrigger className="bg-[#333] border-none text-white"><SelectValue placeholder="Selecciona..." /></SelectTrigger></FormControl>
                                    <SelectContent>
                                        {categories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                                    </SelectContent>
                                </Select>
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
                                <FormControl><Input {...field} className="bg-[#333] border-none text-white"/></FormControl>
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
                                <FormControl><Input {...field} placeholder="Ej: ABC123XYZ" className="bg-[#333] border-none text-white"/></FormControl>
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
                                <FormControl><Input {...field} placeholder="Ej: 1002345" className="bg-[#333] border-none text-white"/></FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>
                <FormField
                    control={form.control}
                    name="stock"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Stock Inicial</FormLabel>
                            <FormControl><Input type="number" min="0" {...field} onChange={e => field.onChange(parseInt(e.target.value, 10) || 0)} className="bg-[#333] border-none text-white" /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <div className="flex justify-end pt-4">
                    <Button type="submit" disabled={isLoading} className="bg-[#00aaaa] hover:bg-[#008888] text-black">
                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                        Guardar Producto
                    </Button>
                </div>
            </form>
        </Form>
    );
}
