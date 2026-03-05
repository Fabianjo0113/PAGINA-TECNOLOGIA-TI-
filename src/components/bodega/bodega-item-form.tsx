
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
import { regionalData } from '@/lib/nomenclatura-data';
import { useMemo } from 'react';
import { useAuth } from '@/hooks/use-auth';

interface BodegaItemFormProps {
    initialData?: Partial<BodegaItemData>;
    onSubmit: (data: BodegaItemData) => void;
    isLoading: boolean;
    onCancel: () => void;
}

export function BodegaItemForm({ initialData, onSubmit, isLoading, onCancel }: BodegaItemFormProps) {
    const { userProfile } = useAuth();
    const isAdmin = userProfile?.role?.includes('admin');
    
    const form = useForm<BodegaItemData>({
        resolver: zodResolver(BodegaItemSchema),
        defaultValues: {
            nombre: '',
            categoria: 'Papelería',
            stock: 0,
            unidadMedida: 'Unidad',
            bodegaId: userProfile?.regional || '',
            precioUnitario: 0,
            ...initialData,
        },
    });

     const regionales = useMemo(() => {
        return [...new Set(regionalData.map(item => item.departamento))].sort();
    }, []);
    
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
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                        control={form.control}
                        name="stock"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Stock Actual</FormLabel>
                                <FormControl><Input type="number" {...field} onChange={e => field.onChange(Number(e.target.value))}/></FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                     <FormField
                        control={form.control}
                        name="precioUnitario"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Precio Unitario</FormLabel>
                                <FormControl><Input type="number" step="0.01" {...field} onChange={e => field.onChange(Number(e.target.value))} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>
                <FormField
                    control={form.control}
                    name="bodegaId"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Bodega (Regional)</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value} disabled={!isAdmin}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar Bodega..." /></SelectTrigger></FormControl>
                                <SelectContent>
                                    {regionales.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                                </SelectContent>
                            </Select>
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
