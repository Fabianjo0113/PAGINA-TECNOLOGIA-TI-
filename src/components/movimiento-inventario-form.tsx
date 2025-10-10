
"use client";

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, ArrowRight, ArrowLeft } from 'lucide-react';
import { DatePicker } from './ui/date-picker';

// Placeholder data for products
const initialProducts = [
    { id: '1', nombre: 'Resma de Papel Carta' },
    { id: '2', nombre: 'Caja de Lapiceros' },
    { id: '3', nombre: 'Limpiador Multiusos' },
];

const movimientoSchema = z.object({
  producto: z.string().min(1, 'Debe seleccionar un producto.'),
  cantidad: z.coerce.number().min(1, 'La cantidad debe ser al menos 1.'),
  fecha: z.date({ required_error: "La fecha es requerida." }),
  observaciones: z.string().optional(),
});

type MovimientoFormValues = z.infer<typeof movimientoSchema>;

interface MovimientoInventarioFormProps {
    tipoMovimiento: 'Entrada' | 'Salida';
    onSubmit: (data: MovimientoFormValues) => Promise<void>;
}

export function MovimientoInventarioForm({ tipoMovimiento, onSubmit }: MovimientoInventarioFormProps) {
    const [products, setProducts] = useState(initialProducts);
    const [isFechaOpen, setIsFechaOpen] = useState(false);

    const form = useForm<MovimientoFormValues>({
        resolver: zodResolver(movimientoSchema),
        defaultValues: {
            producto: '',
            cantidad: 1,
            fecha: new Date(),
            observaciones: '',
        },
    });

    const Icon = tipoMovimiento === 'Entrada' ? ArrowRight : ArrowLeft;

    return (
        <div className="w-full space-y-6">
            <header className="space-y-1">
                <h1 className="text-3xl font-bold tracking-tight">Registro de {tipoMovimiento} de Inventario</h1>
                <p className="text-muted-foreground">Registra un nuevo movimiento en la bodega.</p>
            </header>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Icon className={tipoMovimiento === 'Entrada' ? 'text-green-500' : 'text-red-500'} />
                        Registrar {tipoMovimiento}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormField
                                    control={form.control}
                                    name="producto"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Producto</FormLabel>
                                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <FormControl><SelectTrigger><SelectValue placeholder="Selecciona un producto..." /></SelectTrigger></FormControl>
                                                <SelectContent>
                                                    {products.map(p => (
                                                        <SelectItem key={p.id} value={p.nombre}>{p.nombre}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="cantidad"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Cantidad</FormLabel>
                                            <FormControl><Input type="number" min="1" {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                 <FormField
                                    control={form.control}
                                    name="fecha"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Fecha del Movimiento</FormLabel>
                                            <DatePicker date={field.value} setDate={field.onChange} isOpen={isFechaOpen} setIsOpen={setIsFechaOpen} />
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                            <FormField
                                control={form.control}
                                name="observaciones"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Observaciones (Opcional)</FormLabel>
                                        <FormControl><Textarea rows={3} {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <div className="flex justify-end pt-4">
                                <Button type="submit" disabled={form.formState.isSubmitting}>
                                    {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Registrar Movimiento
                                </Button>
                            </div>
                        </form>
                    </Form>
                </CardContent>
            </Card>
        </div>
    );
}
