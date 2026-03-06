"use client";

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { StockMovementSchema, type StockMovementData, type BodegaItemData } from '@/lib/schema';
import { z } from 'zod';
import { useMemo } from 'react';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Save } from 'lucide-react';
import { DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '../ui/textarea';

interface MovementFormProps {
    items: (BodegaItemData & { id: string })[];
    type: 'in' | 'out';
    suppliers: { label: string; value: string; }[];
    onSubmit: (data: Omit<StockMovementData, 'id' | 'date'>) => void;
    isLoading: boolean;
    onCancel: () => void;
}

const baseFormSchema = z.object({
  productId: z.string().min(1, "Debe seleccionar un producto."),
  quantity: z.coerce.number().min(1, 'La cantidad debe ser al menos 1.'),
  observaciones: z.string().optional(),
  precioCompra: z.coerce.number().optional(),
  supplier: z.string().optional(),
  numeroFactura: z.string().optional(),
});

type FormValues = z.infer<typeof baseFormSchema>;

export function MovementForm({ items, type, suppliers, onSubmit, isLoading, onCancel }: MovementFormProps) {
    const formSchema = useMemo(() => {
        if (type === 'in') {
            return baseFormSchema.superRefine((data, ctx) => {
                if (data.supplier !== 'Laboratorio (Recuperado)') {
                    if (!data.supplier?.trim()) {
                        ctx.addIssue({
                            code: z.ZodIssueCode.custom,
                            message: "El proveedor es requerido para las entradas.",
                            path: ["supplier"],
                        });
                    }
                    if (!data.numeroFactura?.trim()) {
                        ctx.addIssue({
                            code: z.ZodIssueCode.custom,
                            message: "El número de factura es requerido para las entradas.",
                            path: ["numeroFactura"],
                        });
                    }
                }
            });
        }
        return baseFormSchema;
    }, [type]);

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            productId: '',
            quantity: 1,
            observaciones: '',
            precioCompra: 0,
            supplier: '',
            numeroFactura: '',
        },
    });

    const selectedProductId = form.watch('productId');
    const selectedItem = items.find(item => item.id === selectedProductId);

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(data => onSubmit({ ...data, type }))} className="space-y-4">
                <FormField
                    control={form.control}
                    name="productId"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Artículo</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar un artículo..." /></SelectTrigger></FormControl>
                                <SelectContent>
                                    {items.map(item => (
                                        <SelectItem key={item.id} value={item.id}>{item.nombre} (Stock: {item.stock})</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                
                {type === 'in' && (
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <FormField
                            control={form.control}
                            name="supplier"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Proveedor</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl>
                                        <SelectContent>
                                            {suppliers.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                         <FormField
                            control={form.control}
                            name="numeroFactura"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Nº Factura</FormLabel>
                                    <FormControl><Input {...field} /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                     </div>
                )}
                
                <div className="grid grid-cols-2 gap-4">
                    <FormField
                        control={form.control}
                        name="quantity"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Cantidad</FormLabel>
                                <FormControl><Input type="number" min="1" max={type === 'out' ? selectedItem?.stock : undefined} {...field} onChange={e => field.onChange(parseInt(e.target.value, 10))} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    {type === 'in' && (
                        <FormField
                            control={form.control}
                            name="precioCompra"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Precio de Compra (Unitario)</FormLabel>
                                    <FormControl><Input type="number" min="0" {...field} onChange={e => field.onChange(parseFloat(e.target.value))} /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    )}
                </div>
                 <FormField
                    control={form.control}
                    name="observaciones"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Observaciones / Destino</FormLabel>
                            <FormControl><Textarea placeholder={type === 'in' ? 'Ej: Compra a proveedor X' : 'Ej: Entregado a Contabilidad'} {...field} /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                 <DialogFooter className="pt-4">
                    <Button type="button" variant="ghost" onClick={onCancel}>Cancelar</Button>
                    <Button type="submit" disabled={isLoading}>
                        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Registrar {type === 'in' ? 'Entrada' : 'Salida'}
                    </Button>
                </DialogFooter>
            </form>
        </Form>
    );
}