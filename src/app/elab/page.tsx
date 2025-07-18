
"use client";

import { getProducts, getUserProfile } from '@/app/actions';
import { ProductCard } from '@/components/product-card';
import { Input } from '@/components/ui/input';
import { ShoppingCart, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { ProductData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import ElabStoreLoading from './loading';

export default function ElabStorePage() {
  const [products, setProducts] = useState<ProductData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      const fetchedProducts = await getProducts();
      setProducts(fetchedProducts);
      setLoading(false);
    }
    fetchData();
  }, []);

  const categories = useMemo(() => {
    const allCategories = new Set(products.map(p => p.category || 'General'));
    return ['Todos', ...Array.from(allCategories)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter(product => {
      const matchesCategory = !selectedCategory || selectedCategory === 'Todos' || (product.category || 'General') === selectedCategory;
      const matchesSearch = !searchTerm || product.name.toLowerCase().includes(searchTerm.toLowerCase()) || product.description.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [products, searchTerm, selectedCategory]);

  if (loading) {
    return <ElabStoreLoading />;
  }

  return (
    <div className="w-full">
      <header className="mb-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-primary">e-lab Tienda</h1>
        <p className="mt-2 text-lg text-muted-foreground">Tu fuente de partes y componentes tecnológicos.</p>
        <div className="mt-4 max-w-md mx-auto relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input 
            placeholder="Buscar productos..." 
            className="pl-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </header>
      
      <div className="mb-6 flex flex-wrap justify-center gap-2">
        {categories.map(category => (
            <Button
                key={category}
                variant={selectedCategory === category || (selectedCategory === null && category === 'Todos') ? "default" : "outline"}
                onClick={() => setSelectedCategory(category)}
                className="rounded-full"
            >
                {category}
            </Button>
        ))}
      </div>


      {filteredProducts.length === 0 ? (
        <div className="text-center py-24 border-2 border-dashed rounded-lg">
           <ShoppingCart className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-4 text-sm font-semibold text-foreground">No hay productos que coincidan</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {searchTerm ? 'Intenta con otra búsqueda o cambia la categoría.' : 'Vuelve a consultar más tarde o añade nuevos productos desde el panel de administración.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
