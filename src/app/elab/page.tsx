
"use client";

import { getProducts } from '@/app/actions';
import { ProductCard } from '@/components/product-card';
import { Input } from '@/components/ui/input';
import { ShoppingCart, Search, ArrowRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { ProductData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import ElabStoreLoading from './loading';
import { Card, CardContent } from '@/components/ui/card';
import Image from 'next/image';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";
import Link from 'next/link';

const promoImages = [
    { src: 'https://i.ibb.co/bJC2S9K/promo-banner-1.png', alt: 'Promo Banner 1' },
    { src: 'https://i.ibb.co/c8Bhzmg/promo-banner-2.png', alt: 'Promo Banner 2' },
    { src: 'https://i.ibb.co/WvYgLTwJ/dell-banner-4.png', alt: 'Promo Banner 3' },
    { src: 'https://i.ibb.co/62Qvcs9/descarga-6.png', alt: 'Promo Banner 4' },
    { src: 'https://i.ibb.co/cSq4yYyV/descarga-5.png', alt: 'Promo Banner 5' },
];

export default function ElabStorePage() {
  const [products, setProducts] = useState<(ProductData & { id: string })[]>([]);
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

  const recommendedProducts = useMemo(() => {
    // Simple recommendation logic: take first 10 products
    return products.slice(0, 10);
  }, [products]);

  if (loading) {
    return <ElabStoreLoading />;
  }

  return (
    <div className="w-full space-y-8">
      <header className="relative w-full">
         <div className="relative">
             <Carousel
                opts={{ loop: true }}
                plugins={[Autoplay({ delay: 5000 })]}
             >
                <CarouselContent>
                    {promoImages.map((img, index) => (
                        <CarouselItem key={index}>
                            <div className="aspect-[16/6] relative w-full overflow-hidden rounded-lg">
                                <Image
                                    src={img.src}
                                    alt={img.alt}
                                    fill
                                    className="object-cover"
                                />
                            </div>
                        </CarouselItem>
                    ))}
                </CarouselContent>
            </Carousel>
         </div>
         <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl px-4">
             <div className="bg-background/80 backdrop-blur-sm p-6 rounded-lg shadow-xl text-center">
                 <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">e-lab Tienda Tecnológica</h1>
                 <p className="mt-2 text-md sm:text-lg text-muted-foreground">Tu fuente de partes y componentes.</p>
                 <div className="mt-4 max-w-md mx-auto relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input 
                    placeholder="Buscar productos..." 
                    className="pl-10 h-12"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
             </div>
         </div>
      </header>
      
       <section>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold">Recomendados</h2>
            <Button variant="link" asChild>
                <Link href="#">Ver historial <ArrowRight className="ml-1 h-4 w-4"/></Link>
            </Button>
          </div>
          <Carousel opts={{ align: "start", loop: true }} className="w-full">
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
  );
}
