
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, PackagePlus, Package } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

// Placeholder data - in a real app, this would come from a database.
const initialProducts = [
    { id: '1', nombre: 'Resma de Papel Carta', categoria: 'Oficina', unidad: 'Unidad', codigo: 'PAP-001', stock: 100 },
    { id: '2', nombre: 'Caja de Lapiceros', categoria: 'Oficina', unidad: 'Caja x12', codigo: 'OFI-012', stock: 50 },
    { id: '3', nombre: 'Limpiador Multiusos', categoria: 'Limpieza', unidad: 'Litro', codigo: 'LMP-001', stock: 75 },
];

const productSchema = z.object({
  nombre: z.string().min(1, 'El nombre es requerido.'),
  categoria: z.string().min(1, 'La categoría es requerida.'),
  unidad: z.string().min(1, 'La unidad es requerida.'),
  codigo: z.string().optional(),
  stock: z.coerce.number().min(0, 'El stock no puede ser negativo.'),
});

type ProductFormValues = z.infer<typeof productSchema>;

export default function ProductosPage() {
    const [products, setProducts] = useState(initialProducts);
    const { toast } = useToast();
    const form = useForm<ProductFormValues>({
        resolver: zodResolver(productSchema),
        defaultValues: {
            nombre: '',
            categoria: '',
            unidad: '',
            codigo: '',
            stock: 0,
        },
    });

    const onSubmit = (data: ProductFormValues) => {
        // Simulate saving data
        const newProduct = { ...data, id: String(products.length + 1) };
        setProducts(prev => [...prev, newProduct]);
        toast({ title: "Producto Registrado", description: `${data.nombre} ha sido añadido al inventario.` });
        form.reset();
    };

    return (
        <div className="w-full space-y-6">
            <header className="space-y-1">
                <h1 className="text-3xl font-bold tracking-tight">Gestión de Productos de Bodega</h1>
                <p className="text-muted-foreground">Añade nuevos productos al inventario y consulta los existentes.</p>
            </header>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><PackagePlus /> Registro de Producto</CardTitle>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                <FormField
                                    control={form.control}
                                    name="nombre"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Nombre del Producto</FormLabel>
                                            <FormControl><Input {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="categoria"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Categoría</FormLabel>
                                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <FormControl><SelectTrigger><SelectValue placeholder="Selecciona..." /></SelectTrigger></FormControl>
                                                <SelectContent>
                                                    <SelectItem value="Oficina">Oficina</SelectItem>
                                                    <SelectItem value="Limpieza">Limpieza</SelectItem>
                                                    <SelectItem value="Alimentos">Alimentos</SelectItem>
                                                    <SelectItem value="Tecnologia">Tecnología</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="unidad"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Unidad de Medida</FormLabel>
                                            <FormControl><Input placeholder="Ej. Caja, Litro, Unidad" {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="codigo"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Código Interno (Opcional)</FormLabel>
                                            <FormControl><Input {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="stock"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Stock Inicial</FormLabel>
                                            <FormControl><Input type="number" min="0" {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                             <div className="flex justify-end pt-4">
                                <Button type="submit" disabled={form.formState.isSubmitting}>
                                    {form.formState.isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                    Registrar Producto
                                </Button>
                            </div>
                        </form>
                    </Form>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Package /> Listado de Productos</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Nombre</TableHead>
                                <TableHead>Categoría</TableHead>
                                <TableHead>Unidad</TableHead>
                                <TableHead>Código</TableHead>
                                <TableHead className="text-right">Stock</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {products.map(product => (
                                <TableRow key={product.id}>
                                    <TableCell className="font-medium">{product.nombre}</TableCell>
                                    <TableCell>{product.categoria}</TableCell>
                                    <TableCell>{product.unidad}</TableCell>
                                    <TableCell>{product.codigo}</TableCell>
                                    <TableCell className="text-right">{product.stock}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
