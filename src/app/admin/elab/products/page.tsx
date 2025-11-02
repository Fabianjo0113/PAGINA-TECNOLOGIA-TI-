
"use client";

import { useEffect, useState } from 'react';
import { getProducts, deleteProduct, type ProductData } from '@/lib/actions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Eye, ShoppingCart, FilePlus, Edit, Trash2, Loader2 } from 'lucide-react';
import Link from 'next/link';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn, formatCurrency } from '@/lib/utils';
import { PageHeader } from '@/components/page-header';
import AdminProductsLoading from './loading';
import Image from 'next/image';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function AdminProductsPage() {
    const [products, setProducts] = useState<(ProductData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const { toast } = useToast();

    const fetchProducts = async () => {
        setLoading(true);
        const data = await getProducts();
        setProducts(data);
        setLoading(false);
    };

    useEffect(() => {
        fetchProducts();
    }, []);

    const handleDelete = async () => {
        if (!deletingId) return;

        const productName = products.find(p => p.id === deletingId)?.name || 'el producto';
        const result = await deleteProduct(deletingId);

        if (result.success) {
            toast({
                title: "Producto Eliminado",
                description: `El producto "${productName}" ha sido eliminado exitosamente.`,
            });
            await fetchProducts(); // Refresh the list
        } else {
            toast({
                title: "Error al Eliminar",
                description: result.error || "No se pudo eliminar el producto.",
                variant: "destructive",
            });
        }
        setDeletingId(null);
    };

    if (loading) {
        return <AdminProductsLoading />;
    }

    return (
        <div className="w-full">
            <PageHeader
                title="Gestión de Productos"
                description="Añade, edita o elimina productos del catálogo de la tienda."
                className="flex-1"
            />
            <div className="flex justify-end mb-6">
                 <Button asChild>
                    <Link href="/admin/elab/products/new">
                        <FilePlus className="mr-2 h-4 w-4" /> Nuevo Producto
                    </Link>
                </Button>
            </div>
            
            <Card>
                <CardContent className="p-0">
                    {products.length === 0 ? (
                        <div className="text-center p-12">
                            <ShoppingCart className="mx-auto h-12 w-12 text-muted-foreground" />
                            <h3 className="mt-4 text-lg font-semibold">No hay productos en la tienda</h3>
                            <p className="mt-1 text-sm text-muted-foreground">Empieza añadiendo tu primer producto.</p>
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-20"></TableHead>
                                    <TableHead>Nombre</TableHead>
                                    <TableHead>Categoría</TableHead>
                                    <TableHead>Precio</TableHead>
                                    <TableHead>Stock</TableHead>
                                    <TableHead className="text-right">Acciones</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {products.map(product => (
                                    <TableRow key={product.id}>
                                        <TableCell>
                                            <div className="relative h-12 w-12 rounded-md overflow-hidden border">
                                                <Image 
                                                    src={product.imageUrls?.[0] || 'https://placehold.co/100x100.png'} 
                                                    alt={product.name} 
                                                    fill 
                                                    className="object-cover" 
                                                />
                                            </div>
                                        </TableCell>
                                        <TableCell className="font-medium">{product.name}</TableCell>
                                        <TableCell><Badge variant="secondary">{product.category || 'General'}</Badge></TableCell>
                                        <TableCell>{formatCurrency(product.price)}</TableCell>
                                        <TableCell>
                                            <Badge variant={product.stock > 0 ? "outline" : "destructive"}>
                                                {product.stock > 0 ? `Disponible (${product.stock})` : 'Agotado'}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                                        <span className="sr-only">Abrir menú</span>
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem asChild>
                                                        <Link href={`/admin/elab/products/${product.id}/edit`}>
                                                            <Edit className="mr-2 h-4 w-4" /> Editar
                                                        </Link>
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDeletingId(product.id)}>
                                                        <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            <AlertDialog open={!!deletingId} onOpenChange={(open) => !open && setDeletingId(null)}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Estás seguro de que quieres eliminar?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta acción no se puede deshacer. Se eliminará permanentemente el producto del catálogo.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
                    Confirmar Eliminación
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
