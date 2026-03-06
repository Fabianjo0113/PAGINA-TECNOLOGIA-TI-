

"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { getProducts } from '@/lib/actions/elab-products';
import { ProductCard } from '@/components/product-card';
import { ShoppingCart, ArrowRight } from 'lucide-react';
import type { ProductData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import ElabStoreLoading from './loading';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { PageHeader } from '@/components/page-header';
import { AppShell } from '@/components/app-shell';
import { useCart } from '@/context/cart-context';
import { useToast } from '@/hooks/use-toast';

function ElabStorePageContent() {
  const [products, setProducts] = useState<(ProductData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const searchParams = useSearchParams();
  const initialSearchTerm = searchParams.get('search') || '';
  const [searchTerm, setSearchTerm] = useState(initialSearchTerm);
  const [selectedCategory, setSelectedCategory] = useState<string | null>('Todos');
  const { setSourceInfo } = useCart();
  const { toast } = useToast();

  useEffect(() => {
    async function fetchData() {
      const fetchedProducts = await getProducts();
      setProducts(fetchedProducts || []);
      setLoading(false);
    }
    fetchData();
  }, []);

  useEffect(() => {
    setSearchTerm(initialSearchTerm);
  }, [initialSearchTerm]);

  useEffect(() => {
    const taskId = searchParams.get('source_task_id');
    const assetId = searchParams.get('source_asset_id');
    if (taskId || assetId) {
        setSourceInfo({ taskId: taskId || undefined, assetId: assetId || undefined });
        toast({
            title: "Modo de Solicitud de Repuestos",
            description: "Tu pedido se asociará a una tarea de mantenimiento.",
        });
    }
  }, [searchParams, setSourceInfo, toast]);

  const categories = useMemo(() => {
    const allCategories = new Set((products || []).map(p => p.category || 'General'));
    return ['Todos', ...Array.from(allCategories)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (!products) return [];
    return products.filter(product => {
      const matchesCategory = !selectedCategory || selectedCategory === 'Todos' || (product.category || 'General') === selectedCategory;
      const matchesSearch = !searchTerm || product.name.toLowerCase().includes(searchTerm.toLowerCase()) || (product.description || '').toLowerCase().includes(searchTerm.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [products, searchTerm, selectedCategory]);

  const recommendedProducts = useMemo(() => {
    if (!products) return [];
    return products.slice(0, 10);
  }, [products]);

  if (loading) {
    return <ElabStoreLoading />;
  }

  return (
    <div className="w-full space-y-6">
        <PageHeader 
            title="Tienda Virtual e-lab"
            description="Tu centro de recursos de TI y periféricos."
        />
      
       <section>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold">Recomendados</h2>
            <Button variant="link" asChild>
                <Link href="/admin/elab/orders">Ver historial <ArrowRight className="ml-1 h-4 w-4"/></Link>
            </Button>
          </div>
          <Carousel opts={{ align: "start", loop: true }} plugins={[Autoplay({ delay: 5000, stopOnInteraction: false })]} className="w-full">
            <CarouselContent className="-ml-4">
                {recommendedProducts.map((product, index) => (
                    <CarouselItem key={index} className="pl-4 basis-full sm:basis-1/2 md:basis-1/3 lg:basis-1/4">
                        <ProductCard product={product} />
                    </CarouselItem>
                ))}
            </CarouselContent>
            <CarouselPrevious className="absolute left-0 top-1/2 -translate-y-1/2 hidden sm:flex" />
            <CarouselNext className="absolute right-0 top-1/2 -translate-y-1/2 hidden sm:flex" />
          </Carousel>
      </section>

      <section>
          <h2 className="text-2xl font-bold mb-4">Categorías</h2>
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
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
      </section>
    </div>
  );
}

function ElabStorePageWrapper() {
    return (
        <React.Suspense fallback={<ElabStoreLoading />}>
            <AppShell>
                <ElabStorePageContent />
            </AppShell>
        </React.Suspense>
    );
}

export default function ElabStorePage() {
    return (
        <ElabStorePageWrapper />
    );
}

    