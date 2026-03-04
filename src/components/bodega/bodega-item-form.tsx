"use client";

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { BodegaItemSchema, type BodegaItemData } from '@/lib/schema';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Save } from 'lucide-react';
import { DialogFooter } from '@/components/ui/dialog';

interface BodegaItemFormProps {
    initialData?: Partial<BodegaItemData>;
    onSubmit: (data: BodegaItemData) => void;
    isLoading: boolean;
    onCancel: () => void;
}

export function BodegaItemForm({ initialData, onSubmit, isLoading, onCancel }: BodegaItemFormProps) {
    const form = useForm<BodegaItemData>({
        resolver: zodResolver(BodegaItemSchema),
        defaultValues: initialData || {
            nombre: '',
            categoria: 'Papelería',
            stock: 0,
            unidadMedida: 'Unidad',
        },
    });
    
    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                    control={form.control}
                    name="nombre"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Nombre del Artículo</FormLabel>
                            <FormControl><Input placeholder="Ej: Resma de Papel" {...field} /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <div className="grid grid-cols-2 gap-4">
                    <FormField
                        control={form.control}
                        name="categoria"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Categoría</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl>
                                    <SelectContent>
                                        <SelectItem value="Papelería">Papelería</SelectItem>
                                        <SelectItem value="Aseo">Aseo</SelectItem>
                                        <SelectItem value="Cafetería">Cafetería</SelectItem>
                                        <SelectItem value="Otros">Otros</SelectItem>
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                     <FormField
                        control={form.control}
                        name="unidadMedida"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Unidad de Medida</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl>
                                    <SelectContent>
                                        <SelectItem value="Unidad">Unidad</SelectItem>
                                        <SelectItem value="Caja">Caja</SelectItem>
                                        <SelectItem value="Paquete">Paquete</SelectItem>
                                        <SelectItem value="Rollo">Rollo</SelectItem>
                                        <SelectItem value="Litro">Litro</SelectItem>
                                    </SelectContent>
                                </Select>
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
                            <FormLabel>Stock Actual</FormLabel>
                            <FormControl><Input type="number" {...field} /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                 <DialogFooter className="pt-4">
                    <Button type="button" variant="ghost" onClick={onCancel}>Cancelar</Button>
                    <Button type="submit" disabled={isLoading}>
                        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Guardar Artículo
                    </Button>
                </DialogFooter>
            </form>
        </Form>
    );
}
