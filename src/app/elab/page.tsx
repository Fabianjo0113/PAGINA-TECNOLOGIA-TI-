
"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { getProducts } from '@/app/actions';
import { ProductCard } from '@/components/product-card';
import { ShoppingCart, ArrowRight } from 'lucide-react';
import type { ProductData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import ElabStoreLoading from './loading';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";
import Link from 'next/link';
import { ElabHeader } from '@/components/elab-header';
import { useSearchParams } from 'next/navigation';

const promoImages = [
    { src: 'https://i.ibb.co/Z6S5BpKJ/descarga-6.png', alt: 'Promo Banner 2' },
    { src: 'https://i.ibb.co/VY36T80X/dell-banner-4.png', alt: 'Promo Banner 3' },
];

function ElabStorePageContent() {
  const [products, setProducts] = useState<(ProductData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const searchParams = useSearchParams();
  const initialSearchTerm = searchParams.get('search') || '';
  const [searchTerm, setSearchTerm] = useState(initialSearchTerm);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      const fetchedProducts = await getProducts();
      setProducts(fetchedProducts);
      setLoading(false);
    }
    fetchData();
  }, []);

  useEffect(() => {
    setSearchTerm(initialSearchTerm);
  }, [initialSearchTerm]);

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

  const recommendedProducts = useMemo(() => {
    return products.slice(0, 10);
  }, [products]);

  if (loading) {
    return <ElabStoreLoading />;
  }

  return (
    <div className="w-full space-y-8">
      <ElabHeader />

      <div className="bg-background">
          <div className="container mx-auto px-4 -mt-8">
            <Carousel
                opts={{ loop: true }}
                plugins={[Autoplay({ delay: 5000 })]}
             >
                <CarouselContent>
                    {promoImages.map((img, index) => (
                        <CarouselItem key={index}>
                            <div className="aspect-[16/5] relative w-full overflow-hidden rounded-lg">
                                <img
                                    src={img.src}
                                    alt={img.alt}
                                    className="object-cover w-full h-full"
                                />
                            </div>
                        </CarouselItem>
                    ))}
                </CarouselContent>
            </Carousel>
         </div>
      </div>
      
      <div className="container mx-auto px-4 space-y-12">
       <section>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold">Recomendados</h2>
            <Button variant="link" asChild>
                <Link href="#">Ver historial <ArrowRight className="ml-1 h-4 w-4"/></Link>
            </Button>
          </div>
          <Carousel opts={{ align: "start" }} className="w-full">
            <CarouselContent className="-ml-4">
                {recommendedProducts.map((product, index) => (
                    <CarouselItem key={index} className="pl-4 basis-1/2 md:basis-1/3 lg:basis-1/5">
                        <ProductCard product={product} />
                    </CarouselItem>
                ))}
            </CarouselContent>
            <CarouselPrevious className="absolute left-0 top-1/2 -translate-y-1/2" />
            <CarouselNext className="absolute right-0 top-1/2 -translate-y-1/2" />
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
    </div>
  );
}

export default function ElabStorePage() {
    return (
        <React.Suspense fallback={<ElabStoreLoading />}>
            <ElabStorePageContent />
        </React.Suspense>
    );
}
