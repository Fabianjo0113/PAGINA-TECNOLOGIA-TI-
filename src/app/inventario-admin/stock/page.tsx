
"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Package, BarChart } from 'lucide-react';
import { getInventarioEquipos } from '@/lib/actions';
import type { InventarioProductoData } from '@/lib/schema';

export default function StockFinalPage() {
    const [products, setProducts] = useState<(InventarioProductoData & { id: string })[]>([]);
    const [loadingProducts, setLoadingProducts] = useState(true);

    useEffect(() => {
        async function fetchProducts() {
            setLoadingProducts(true);
            const fetchedProducts = await getInventarioEquipos();
            setProducts(fetchedProducts);
            setLoadingProducts(false);
        }
        fetchProducts();
    }, []);

    return (
        <div className="w-full space-y-6">
            <Card className="bg-[#2a2a2a] border-none text-white">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-[#00cccc]">
                        <BarChart /> Stock Final de Productos
                    </CardTitle>
                    <CardDescription className="text-gray-400">
                        Aquí se muestra un resumen de todos los productos registrados en el inventario y su stock actual.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                     {loadingProducts ? (
                        <div className="flex justify-center items-center h-48">
                            <Loader2 className="h-8 w-8 animate-spin text-[#00cccc]" />
                        </div>
                     ) : products.length === 0 ? (
                        <div className="text-center text-gray-400 py-10">
                            <Package className="h-12 w-12 mx-auto mb-4"/>
                            <p>No hay productos registrados en el inventario.</p>
                        </div>
                     ) : (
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
                                {products.map(product => (
                                    <TableRow key={product.id} className="border-b border-gray-700 hover:bg-transparent">
                                        <TableCell className="font-medium">{product.nombre}</TableCell>
                                        <TableCell>{product.categoria}</TableCell>
                                        <TableCell>{product.unidad}</TableCell>
                                        <TableCell>{product.codigo || 'N/A'}</TableCell>
                                        <TableCell className="text-right font-bold">{product.stock}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                     )}
                </CardContent>
            </Card>
        </div>
    );
}
