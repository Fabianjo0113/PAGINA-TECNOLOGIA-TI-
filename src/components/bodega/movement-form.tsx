
"use client";

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { StockMovementSchema, type StockMovementData, type BodegaItemData } from '@/lib/schema';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2 } from 'lucide-react';
import { DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '../ui/textarea';
import { useState, useMemo, useEffect } from 'react';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';

interface MovementFormProps {
    items: (BodegaItemData & { id: string })[];
    type: 'in' | 'out';
    suppliers: { label: string; value: string }[];
    onSubmit: (data: Omit<StockMovementData, 'id' | 'date'>) => void;
    isLoading: boolean;
    onCancel: () => void;
}

const formSchema = StockMovementSchema.omit({ id: true, date: true, valorTotal: true });

export function MovementForm({ items, type, suppliers, onSubmit, isLoading, onCancel }: MovementFormProps) {
    const [origen, setOrigen] = useState<'Compra' | 'Donación' | 'Otro'>(type === 'in' ? 'Compra' : 'Otro');

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            productId: '',
            type: type,
            quantity: 1,
            observaciones: '',
            precioCompra: 0,
            supplier: '',
            numeroFactura: '',
        },
    });

    const { control, watch, setValue } = form;
    const selectedProductId = watch('productId');

    const selectedItem = useMemo(() => items.find(item => item.id === selectedProductId), [items, selectedProductId]);
    
    // Set a default observation based on the selected origin for 'in' movements
    useEffect(() => {
        if (type === 'in') {
            setValue('observaciones', `Entrada por ${origen}`);
        }
    }, [origen, type, setValue]);

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                 <FormField
                    control={control}
                    name="productId"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Producto</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar producto..." /></SelectTrigger></FormControl>
                                <SelectContent>
                                    {items.map(item => <SelectItem key={item.id} value={item.id}>{item.nombre} (Stock: {item.stock})</SelectItem>)}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                
                {type === 'in' && (
                <FormField
                    name="origen"
                    render={() => (
                        <FormItem>
                            <FormLabel>Origen de la Entrada</FormLabel>
                            <FormControl>
                                <RadioGroup
                                    onValueChange={(value) => setOrigen(value as any)}
                                    defaultValue={origen}
                                    className="flex space-x-4"
                                >
                                    <FormItem className="flex items-center space-x-2">
                                        <FormControl><RadioGroupItem value="Compra" /></FormControl>
                                        <FormLabel className="font-normal">Compra</FormLabel>
                                    </FormItem>
                                    <FormItem className="flex items-center space-x-2">
                                        <FormControl><RadioGroupItem value="Donación" /></FormControl>
                                        <FormLabel className="font-normal">Donación</FormLabel>
                                    </FormItem>
                                    <FormItem className="flex items-center space-x-2">
                                        <FormControl><RadioGroupItem value="Otro" /></FormControl>
                                        <FormLabel className="font-normal">Otro</FormLabel>
                                    </FormItem>
                                </RadioGroup>
                            </FormControl>
                        </FormItem>
                    )}
                />
                )}
                
                {type === 'in' && origen === 'Compra' && (
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <FormField
                            control={control}
                            name="supplier"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Proveedor</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl>
                                        <SelectContent>
                                            {suppliers.map(s => <SelectItem key={s.value} value={s.label}>{s.label}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                         <FormField
                            control={control}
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
                        control={control}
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
                            control={control}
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
                    control={control}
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

