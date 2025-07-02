import { getProducts } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Eye, PlusCircle, Pencil, ShoppingCart } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { DeleteProductButton } from '@/components/delete-product-button';

export default async function AdminProductsPage() {
  const products = await getProducts();

  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Gestionar Productos de e-lab</h1>
        <Button asChild>
          <Link href="/admin/elab/products/new">
            <PlusCircle className="mr-2 h-4 w-4" /> Nuevo Producto
          </Link>
        </Button>
      </div>

      {products.length === 0 ? (
        <Card>
            <CardContent className="pt-6 text-center text-muted-foreground">
                <ShoppingCart className="mx-auto h-12 w-12" />
                <h3 className="mt-4 text-lg font-semibold">No hay productos</h3>
                <p className="mt-2 text-sm">Empieza a construir tu tienda añadiendo el primer producto.</p>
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
                        src={product.imageUrl || 'https://placehold.co/100x100.png'}
                        alt={product.name}
                        width={40}
                        height={40}
                        className="rounded-md object-cover border"
                        />
                    </TableCell>
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell>{product.category || 'N/A'}</TableCell>
                    <TableCell>${product.price.toFixed(2)}</TableCell>
                    <TableCell>{product.stock}</TableCell>
                    <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                        <Button variant="outline" size="sm" asChild>
                            <Link href={`/elab`}>
                                <Eye className="mr-2 h-4 w-4" /> Ver
                            </Link>
                        </Button>
                        <Button variant="outline" size="sm" asChild>
                            <Link href={`/admin/elab/products/${product.id}/edit`}>
                                <Pencil className="mr-2 h-4 w-4" /> Editar
                            </Link>
                        </Button>
                        <DeleteProductButton productId={product.id!} productName={product.name} />
                        </div>
                    </TableCell>
                    </TableRow>
                ))}
                </TableBody>
            </Table>
            </CardContent>
        </Card>
      )}
    </div>
  );
}
