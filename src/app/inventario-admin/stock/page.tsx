
"use client";

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { InventarioProductoSchema, type InventarioProductoData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, PackagePlus, Package, Settings, Edit, Trash2 } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { saveInventarioProducto, getInventarioProductos } from '@/lib/actions';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose, DialogTrigger } from '@/components/ui/dialog';
import { initialCategories, setCategories } from '@/lib/inventory-categories';
import { useInventory } from '@/contexts/inventory-context';

type ProductFormValues = InventarioProductoData;

function CategoryManager({ categories, onSave, onClose }: { categories: string[], onSave: (newCategories: string[]) => void, onClose: () => void }) {
    const [localCategories, setLocalCategories] = useState(categories.map(c => ({ id: c, value: c })));
    const [isSaving, setIsSaving] = useState(false);

    const handleCategoryChange = (index: number, value: string) => {
        const updated = [...localCategories];
        updated[index].value = value;
        setLocalCategories(updated);
    };
    
    const handleRemoveCategory = (index: number) => {
        const updated = localCategories.filter((_, i) => i !== index);
        setLocalCategories(updated);
    };

    const handleSaveChanges = () => {
        setIsSaving(true);
        const newCategoryList = localCategories.map(c => c.value).filter(Boolean);
        onSave(newCategoryList);
        setTimeout(() => {
            setIsSaving(false);
            onClose();
        }, 500);
    };

    return (
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Administrar Categorías</DialogTitle>
                <DialogDescription>Edita, elimina o reorganiza tus categorías de productos.</DialogDescription>
            </DialogHeader>
            <div className="space-y-3 max-h-80 overflow-y-auto p-1">
                {localCategories.map((cat, index) => (
                    <div key={cat.id} className="flex items-center gap-2">
                        <Input
                            value={cat.value}
                            onChange={(e) => handleCategoryChange(index, e.target.value)}
                        />
                        <Button variant="destructive" size="icon" onClick={() => handleRemoveCategory(index)}>
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>
                ))}
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={onClose}>Cancelar</Button>
                <Button onClick={handleSaveChanges} disabled={isSaving}>
                    {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Guardar Cambios
                </Button>
            </DialogFooter>
        </DialogContent>
    );
}

export default function StockFinalPage() {
    const { productsWithQuantity: products, loading: loadingProducts, refreshProducts } = useInventory();
    const [categories, setCategories] = useState<string[]>(initialCategories);
    const { toast } = useToast();
    const [showOtherCategoryInput, setShowOtherCategoryInput] = useState(false);
    const [isCategoryManagerOpen, setIsCategoryManagerOpen] = useState(false);

    const form = useForm<ProductFormValues>({
        resolver: zodResolver(InventarioProductoSchema),
        defaultValues: {
            nombre: '',
            categoria: '',
            codigo: '',
            stock: 0,
        },
    });

    const handleCategoryChange = (value: string) => {
        if (value === 'otra') {
            setShowOtherCategoryInput(true);
            form.setValue('categoria', ''); 
        } else {
            setShowOtherCategoryInput(false);
            form.setValue('categoria', value);
        }
    };
    
    const handleSaveCategories = (newCategories: string[]) => {
        setCategories(newCategories);
        setCategories(newCategories); // This is a mock save
        toast({ title: "Categorías Actualizadas", description: "La lista de categorías ha sido guardada." });
    };

    const onSubmit = async (data: ProductFormValues) => {
        const result = await saveInventarioProducto(data);
        if (result.id) {
            toast({ title: "Producto Registrado", description: `${data.nombre} ha sido añadido al inventario.` });
            form.reset();
            setShowOtherCategoryInput(false);
            if (showOtherCategoryInput && !categories.includes(data.categoria)) {
                const newCategories = [...categories, data.categoria].sort();
                setCategories(newCategories);
                setCategories(newCategories); // Mock save
            }
            refreshProducts(); // Refresh the list from context
        } else {
            toast({ title: "Error", description: result.error || "No se pudo registrar el producto", variant: "destructive" });
        }
    };

    return (
        <div className="w-full space-y-6">
            <Card className="bg-[#2a2a2a] border-none text-white">
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle className="flex items-center gap-2 text-[#00cccc]">
                            <PackagePlus /> Registro de Producto
                        </CardTitle>
                        <Dialog open={isCategoryManagerOpen} onOpenChange={setIsCategoryManagerOpen}>
                            <DialogTrigger asChild>
                                <Button variant="outline" size="sm" className="text-black">
                                    <Settings className="mr-2 h-4 w-4" /> Administrar Categorías
                                </Button>
                            </DialogTrigger>
                             <CategoryManager 
                                categories={categories} 
                                onSave={handleSaveCategories} 
                                onClose={() => setIsCategoryManagerOpen(false)}
                            />
                        </Dialog>
                    </div>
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
                                            <FormControl><Input {...field} className="bg-[#333] border-none text-white" /></FormControl>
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
                                            <Select onValueChange={handleCategoryChange}>
                                                <FormControl><SelectTrigger className="bg-[#333] border-none text-white"><SelectValue placeholder="Selecciona..." /></SelectTrigger></FormControl>
                                                <SelectContent>
                                                    {categories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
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
                                                <FormLabel>Especifique la categoría</FormLabel>
                                                <FormControl><Input {...field} placeholder="Escribe la nueva categoría" className="bg-[#333] border-none text-white" autoFocus /></FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                )}
                                
                                <FormField
                                    control={form.control}
                                    name="codigo"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Código Interno (Opcional)</FormLabel>
                                            <FormControl><Input {...field} className="bg-[#333] border-none text-white"/></FormControl>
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
                                            <FormControl><Input type="number" min="0" {...field} onChange={e => field.onChange(parseInt(e.target.value, 10) || 0)} className="bg-[#333] border-none text-white" /></FormControl>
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
                    <CardTitle className="flex items-center gap-2 text-[#00cccc]"><Package /> Stock Final de Productos</CardTitle>
                     <CardDescription className="text-gray-400">
                        Aquí se muestra un resumen de todos los productos registrados en el inventario y su stock actual.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow className="border-b border-gray-600 hover:bg-transparent">
                                <TableHead className="text-white">Nombre</TableHead>
                                <TableHead className="text-white">Categoría</TableHead>
                                <TableHead className="text-white">Código</TableHead>
                                <TableHead className="text-right text-white">Stock</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loadingProducts ? (
                                <TableRow><TableCell colSpan={4} className="text-center p-8"><Loader2 className="h-6 w-6 animate-spin mx-auto"/></TableCell></TableRow>
                            ) : products.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center text-gray-400 py-10">
                                        <Package className="h-12 w-12 mx-auto mb-4"/>
                                        <p>No hay productos registrados en el inventario.</p>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                products.map(product => (
                                    <TableRow key={product.id} className="border-b border-gray-700 hover:bg-transparent">
                                        <TableCell className="font-medium">{product.nombre}</TableCell>
                                        <TableCell>{product.categoria}</TableCell>
                                        <TableCell>{product.codigo}</TableCell>
                                        <TableCell className="text-right font-bold">{product.quantity}</TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
