
"use client";

import { getProducts, deleteProduct } from '@/lib/actions'; // Use unified actions
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Eye, PlusCircle, Pencil, ShoppingCart, Upload, Download, Tag, Info, Package, Recycle, MoreHorizontal, Loader2 } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { DeleteProductButton } from '@/components/delete-product-button';
import { useEffect, useState, useMemo, useRef } from 'react';
import type { InventarioProductoData, ProductData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";
import { saveAs } from 'file-saver';
import Papa from 'papaparse';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import { Badge } from '@/components/ui/badge';
import { formatCurrency } from '@/lib/utils';
import { saveProduct } from '@/lib/actions';


export default function AdminProductsPage() {
  const [products, setProducts] = useState<(ProductData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  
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

  const handleExport = () => {
    const headers = ["name", "description", "price", "stock", "category", "condition", "imageUrls", "origen"];
    const csvRows = products.map(product => {
      return headers.map(header => {
        let value = (product as any)[header];
        if (header === 'imageUrls' && Array.isArray(value)) {
          value = value.join(';');
        }
        if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      }).join(',');
    });

    const bom = '\uFEFF';
    const csvString = bom + [headers.join(','), ...csvRows].join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, "productos_inventario.csv");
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
          console.error("CSV parsing errors:", results.errors);
          toast({
            title: "Error de Importación",
            description: `Error al leer el archivo CSV: ${results.errors[0].message}`,
            variant: "destructive",
          });
          setIsImporting(false);
          return;
        }

        try {
          setImportProgress(25);
          for (const row of results.data) {
            const productToImport: ProductData = {
              name: row.name || '',
              description: row.description || '',
              price: parseFloat(row.price) || 0,
              stock: parseInt(row.stock, 10) || 0,
              category: row.category || '',
              condition: row.condition === 'Reacondicionado' ? 'Reacondicionado' : 'Nuevo',
              imageUrls: row.imageUrls ? row.imageUrls.split(';') : [],
              origen: row.origen === 'Laboratorio' ? 'Laboratorio' : 'Compra',
            };
            await saveProduct(productToImport);
          }
          setImportProgress(100);

          toast({
            title: "Importación Completa",
            description: `${results.data.length} productos han sido procesados.`,
          });
          await fetchProducts();

        } catch (error: any) {
          toast({
            title: "Error de Importación",
            description: error.message || "No se pudo procesar el archivo.",
            variant: "destructive",
          });
        } finally {
          setTimeout(() => setIsImporting(false), 1000);
        }
      },
      error: (error: Error) => {
        console.error("PapaParse error:", error);
        toast({ title: "Error al leer el archivo", description: error.message, variant: "destructive" });
        setIsImporting(false);
      }
    });

    if (event.target) event.target.value = '';
  };


  return (
    <div className="w-full space-y-6">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight">Gestión de Inventario e-lab</h1>
                <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                            <Info className="h-5 w-5 text-muted-foreground" />
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Gestión de Inventario</DialogTitle>
                            <DialogDescription>
                                Añade, edita o elimina productos del catálogo de la tienda e-lab.
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <DialogClose asChild>
                                <Button type="button">Cerrar</Button>
                            </DialogClose>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
            <div className="flex items-center gap-2">
                <Button asChild>
                    <Link href="/admin/elab/products/new">
                        <PlusCircle className="mr-2 h-4 w-4" /> Nuevo Producto
                    </Link>
                </Button>
                <Button variant="outline" onClick={handleImportClick}>
                    <Upload className="mr-2 h-4 w-4" /> Importar
                </Button>
                <Button variant="outline" onClick={handleExport}>
                    <Download className="mr-2 h-4 w-4" /> Exportar
                </Button>
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                    accept=".csv"
                />
            </div>
        </header>

       {loading ? (
        <div className="text-center p-8">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground mt-2">Cargando productos...</p>
        </div>
      ) : products.length === 0 ? (
        <Card>
            <CardContent className="pt-6 text-center text-muted-foreground">
                <ShoppingCart className="mx-auto h-12 w-12" />
                <h3 className="mt-4 text-lg font-semibold">No hay productos en el catálogo</h3>
                <p className="mt-2 text-sm">Empieza a construir tu catálogo de e-lab añadiendo el primer producto.</p>
                 <Button asChild className="mt-4">
                    <Link href="/admin/elab/products/new">
                        <PlusCircle className="mr-2 h-4 w-4" /> Crear Producto
                    </Link>
                </Button>
            </CardContent>
        </Card>
      ) : (
        <Card>
            <CardContent className="p-0">
            <Table>
                <TableHeader>
                <TableRow>
                    <TableHead>Imagen</TableHead>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Categoría</TableHead>
                    <TableHead>Condición</TableHead>
                    <TableHead>Origen</TableHead>
                    <TableHead>Precio</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                {products.map((product) => (
                    <TableRow key={product.id}>
                    <TableCell>
                        <Image
                        src={product.imageUrls?.[0] || 'https://placehold.co/100x100.png'}
                        alt={product.name}
                        width={40}
                        height={40}
                        className="rounded-md object-cover border"
                        />
                    </TableCell>
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell>{product.category || 'N/A'}</TableCell>
                     <TableCell>
                      <Badge variant={product.condition === 'Nuevo' ? 'secondary' : 'outline'}>
                        <Tag className="mr-1 h-3 w-3" />
                        {product.condition || 'N/A'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={product.origen === 'Compra' ? 'default' : 'outline'} className={product.origen === 'Laboratorio' ? 'bg-amber-100 text-amber-800' : ''}>
                        {product.origen === 'Compra' ? <ShoppingCart className="mr-1 h-3 w-3" /> : <Recycle className="mr-1 h-3 w-3" />}
                        {product.origen || 'N/A'}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatCurrency(product.price || 0)}</TableCell>
                    <TableCell>{product.stock}</TableCell>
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
                            <Link href={`/elab/${product.id}`}>
                              <Eye className="mr-2 h-4 w-4" /> Ver
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                             <Link href={`/admin/elab/products/${product.id}/edit`}>
                              <Pencil className="mr-2 h-4 w-4" /> Editar
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <DeleteProductButton productId={product.id!} productName={product.name} />
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                    </TableRow>
                ))}
                </TableBody>
            </Table>
            </CardContent>
        </Card>
      )}
      <Dialog open={isImporting} onOpenChange={setIsImporting}>
        <DialogContent onInteractOutside={(e) => e.preventDefault()} hideCloseButton={true}>
            <DialogHeader>
                <DialogTitle>Importando Productos</DialogTitle>
                <DialogDescription>
                    Cargando <span className="font-semibold text-primary">{importFileName}</span>... por favor espere.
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
