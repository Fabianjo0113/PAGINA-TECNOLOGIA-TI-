

"use client";

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { StockMovementSchema, type StockMovementData, type BodegaItemData } from '@/lib/schema';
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
    onSubmit: (data: Omit<StockMovementData, 'id' | 'date'>) => void;
    isLoading: boolean;
    onCancel: () => void;
}

const formSchema = StockMovementSchema.omit({ id: true, date: true, type: true, supplier: true, numeroFactura: true, bodega: true, responsable: true, assetId: true });


export function MovementForm({ items, type, onSubmit, isLoading, onCancel }: MovementFormProps) {
    const form = useForm<Omit<StockMovementData, 'id' | 'date'>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            productId: '',
            quantity: 1,
            observaciones: '',
            precioCompra: 0,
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
