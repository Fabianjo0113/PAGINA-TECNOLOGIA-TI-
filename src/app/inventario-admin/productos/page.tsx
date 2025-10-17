
"use client";

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { InventarioProductoSchema, type InventarioProductoData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, PackagePlus, Package } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { saveInventarioProducto, getInventarioProductos } from '@/lib/actions';

type ProductFormValues = InventarioProductoData;

export default function ProductosPage() {
    const [products, setProducts] = useState<(InventarioProductoData & { id: string })[]>([]);
    const { toast } = useToast();
    const [loadingProducts, setLoadingProducts] = useState(true);
    const [showOtherCategoryInput, setShowOtherCategoryInput] = useState(false);


    const form = useForm<ProductFormValues>({
        resolver: zodResolver(InventarioProductoSchema),
        defaultValues: {
            nombre: '',
            categoria: '',
            unidad: '',
            codigo: '',
            stock: 0,
        },
    });

    const fetchProducts = async () => {
        setLoadingProducts(true);
        const fetchedProducts = await getInventarioProductos();
        setProducts(fetchedProducts);
        setLoadingProducts(false);
    };

    useEffect(() => {
        fetchProducts();
    }, []);

    const handleCategoryChange = (value: string) => {
        if (value === 'otra') {
            setShowOtherCategoryInput(true);
            form.setValue('categoria', ''); 
        } else {
            setShowOtherCategoryInput(false);
            form.setValue('categoria', value);
        }
    };

    const onSubmit = async (data: ProductFormValues) => {
        const result = await saveInventarioProducto(data);
        if (result.id) {
            toast({ title: "Producto Registrado", description: `${data.nombre} ha sido añadido al inventario.` });
            form.reset();
            setShowOtherCategoryInput(false);
            await fetchProducts(); // Refresh the list
        } else {
            toast({ title: "Error", description: result.error || "No se pudo registrar el producto", variant: "destructive" });
        }
    };

    return (
        <div className="w-full space-y-6">
            <Card className="bg-[#2a2a2a] border-none text-white">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-[#00cccc]">
                        <PackagePlus /> Registro de Producto
                    </CardTitle>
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
                                            <FormControl><Input {...field} className="bg-[#333] border-none" /></FormControl>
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
                                            <Select onValueChange={handleCategoryChange} defaultValue={field.value}>
                                                <FormControl><SelectTrigger className="bg-[#333] border-none"><SelectValue placeholder="Selecciona..." /></SelectTrigger></FormControl>
                                                <SelectContent>
                                                    <SelectItem value="Componentes Internos">Componentes Internos (RAM, HDD, etc.)</SelectItem>
                                                    <SelectItem value="Perifericos">Periféricos (Teclado, Mouse, etc.)</SelectItem>
                                                    <SelectItem value="Dispositivos de Red">Dispositivos de Red (Router, Switch, etc.)</SelectItem>
                                                    <SelectItem value="Partes de Carcasa">Partes de Carcasa y Estructura</SelectItem>
                                                    <SelectItem value="Cables y Adaptadores">Cables y Adaptadores</SelectItem>
                                                    <SelectItem value="otra">Otra...</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                {showOtherCategoryInput && (
                                    <FormField
                                        control={form.control}
                                        name="categoria"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Nueva Categoría</FormLabel>
                                                <FormControl><Input {...field} placeholder="Escribe la nueva categoría" className="bg-[#333] border-none" /></FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                )}
                                <FormField
                                    control={form.control}
                                    name="unidad"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Unidad de Medida</FormLabel>
                                            <FormControl><Input placeholder="Ej: Caja, Litro, Unidad" {...field} className="bg-[#333] border-none" /></FormControl>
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
                                            <FormControl><Input {...field} className="bg-[#333] border-none"/></FormControl>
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
                                            <FormControl><Input type="number" min="0" {...field} onChange={e => field.onChange(parseInt(e.target.value, 10) || 0)} className="bg-[#333] border-none" /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                             <div className="flex justify-end pt-4">
                                <Button type="submit" disabled={form.formState.isSubmitting} className="bg-[#00aaaa] hover:bg-[#008888]">
                                    {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Registrar Producto
                                </Button>
                            </div>
                        </form>
                    </Form>
                </CardContent>
            </Card>

            <Card className="bg-[#2a2a2a] border-none text-white">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-[#00cccc]"><Package /> Listado de Productos</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow className="border-b border-gray-600 hover:bg-transparent">
                                <TableHead className="text-white">Nombre</TableHead>
                                <TableHead className="text-white">Categoría</TableHead>
                                <TableHead className="text-white">Unidad</TableHead>
                                <TableHead className="text-white">Código</TableHead>
                                <TableHead className="text-right text-white">Stock</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loadingProducts ? (
                                <TableRow><TableCell colSpan={5} className="text-center p-8"><Loader2 className="h-6 w-6 animate-spin mx-auto"/></TableCell></TableRow>
                            ) : products.map(product => (
                                <TableRow key={product.id} className="border-b border-gray-700 hover:bg-transparent">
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
