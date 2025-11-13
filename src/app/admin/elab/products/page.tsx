
"use client";

import { useEffect, useState, useRef } from 'react';
import { getProducts, deleteProduct, type ProductData, importProducts } from '@/lib/actions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Eye, ShoppingCart, FilePlus, Edit, Trash2, Loader2, FileUp, FileDown } from 'lucide-react';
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
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import Papa from 'papaparse';
import { saveAs } from 'file-saver';

export default function AdminProductsPage() {
    const [products, setProducts] = useState<(ProductData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const { toast } = useToast();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isImporting, setIsImporting] = useState(false);
    const [importProgress, setImportProgress] = useState(0);
    const [importFileName, setImportFileName] = useState("");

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

     const handleExport = () => {
        const dataToExport = products.map(p => ({
            'codigo': p.codigo || '',
            'nombre': p.name,
            'descripcion': p.description,
            'precio': p.price,
            'stock': p.stock,
            'categoria': p.category,
            'condicion': p.condition,
            'origen': p.origen,
            'servitag_equipo_origen': p.servitag,
            'activo_equipo_origen': p.numeroActivo,
            'imagen_url_1': p.imageUrls?.[0] || '',
            'imagen_url_2': p.imageUrls?.[1] || '',
        }));

        const csv = Papa.unparse(dataToExport);
        const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
        saveAs(blob, 'catalogo_productos_elab.csv');
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setImportFileName(file.name);
        setIsImporting(true);
        setImportProgress(0);

        Papa.parse<any>(file, {
            header: true,
            skipEmptyLines: true,
            complete: async (results) => {
                if (results.errors.length) {
                    toast({ title: "Error de Importación", description: `Error al leer CSV: ${results.errors[0].message}`, variant: "destructive" });
                    setIsImporting(false);
                    return;
                }

                try {
                    const dataToImport: ProductData[] = results.data.map(row => ({
                        codigo: row.codigo,
                        name: row.nombre,
                        description: row.descripcion,
                        price: parseFloat(row.precio) || 0,
                        stock: parseInt(row.stock, 10) || 0,
                        category: row.categoria,
                        condition: row.condicion === 'Reacondicionado' ? 'Reacondicionado' : 'Nuevo',
                        origen: row.origen === 'Laboratorio' ? 'Laboratorio' : 'Compra',
                        servitag: row.servitag_equipo_origen,
                        numeroActivo: row.activo_equipo_origen,
                        imageUrls: [row.imagen_url_1, row.imagen_url_2].filter(Boolean),
                    }));

                    const result = await importProducts(dataToImport);
                    
                     if (result.success) {
                        let description = 'Proceso de importación finalizado.';
                        if ((result.createdCount || 0) > 0 && (result.updatedCount || 0) > 0) {
                            description = `Se crearon ${result.createdCount} nuevos productos y se actualizaron ${result.updatedCount}.`;
                        } else if ((result.createdCount || 0) > 0) {
                            description = `${result.createdCount} nuevos productos fueron importados.`;
                        } else if ((result.updatedCount || 0) > 0) {
                            description = `${result.updatedCount} productos existentes fueron actualizados.`;
                        } else {
                            description = 'No se realizaron cambios. Los datos pueden estar ya actualizados.';
                        }
                         toast({ title: "Importación Completa", description });
                         await fetchProducts();
                    } else {
                         toast({ title: "Error de Importación", description: result.error || "No se pudo procesar el archivo.", variant: "destructive" });
                    }

                } catch (error: any) {
                    toast({ title: "Error de Importación", description: error.message || "No se pudo procesar el archivo.", variant: "destructive" });
                } finally {
                    setImportProgress(100);
                    setTimeout(() => setIsImporting(false), 1500);
                }
            },
            error: (error: Error) => {
                toast({ title: "Error al leer archivo", description: error.message, variant: "destructive" });
                setIsImporting(false);
            }
        });

        if (event.target) event.target.value = '';
    };

    if (loading) {
        return <AdminProductsLoading />;
    }

    return (
        <div className="w-full space-y-6">
            <PageHeader
                title="Gestión de Productos"
                description="Añade, edita o elimina productos del catálogo de la tienda."
            />
            <div className="flex justify-end gap-2">
                 <Button asChild>
                    <Link href="/admin/elab/products/new">
                        <FilePlus className="mr-2 h-4 w-4" /> Nuevo Producto
                    </Link>
                </Button>
                <Button variant="outline" onClick={handleImportClick}>
                    <FileUp className="mr-2 h-4 w-4"/> Importar
                </Button>
                <Button variant="outline" onClick={handleExport}>
                    <FileDown className="mr-2 h-4 w-4"/> Exportar
                </Button>
                <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".csv" />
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

             <Dialog open={isImporting}>
              <DialogContent onInteractOutside={(e) => e.preventDefault()} hideCloseButton>
                <DialogHeader>
                  <DialogTitle>Importando Productos</DialogTitle>
                  <DialogDescription>
                    Procesando <span className="font-semibold text-primary">{importFileName}</span>... por favor espere.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-2 py-4">
                  <Progress value={importProgress} className="w-full" />
                  <p className="text-sm text-muted-foreground text-center">{Math.round(importProgress)}%</p>
                </div>
              </DialogContent>
            </Dialog>
        </div>
    );
}
