import { getProducts } from '@/app/actions';
import { ProductCard } from '@/components/product-card';
import { Input } from '@/components/ui/input';
import { ShoppingCart } from 'lucide-react';

export default async function ElabStorePage() {
  const products = await getProducts();

  return (
    <div className="w-full">
      <header className="mb-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-primary">e-lab Tienda</h1>
        <p className="mt-2 text-lg text-muted-foreground">Tu fuente de partes y componentes tecnológicos.</p>
        <div className="mt-4 max-w-md mx-auto">
          <Input placeholder="Buscar productos..." />
        </div>
      </header>

      {products.length === 0 ? (
        <div className="text-center py-24 border-2 border-dashed rounded-lg">
           <ShoppingCart className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-4 text-sm font-semibold text-foreground">No hay productos disponibles</h3>
          <p className="mt-1 text-sm text-muted-foreground">Vuelve a consultar más tarde o añade nuevos productos desde el panel de administración.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
