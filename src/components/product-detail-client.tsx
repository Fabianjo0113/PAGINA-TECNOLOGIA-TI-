
"use client";

import React, { useState } from 'react';
import type { ProductData } from '@/lib/schema';
import { useCart } from '@/context/cart-context';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ShoppingCart, Check, Heart, ShieldCheck, ChevronLeft, ChevronRight, Store, Reply, ChevronRightIcon, Tag } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Badge } from './ui/badge';
import { formatCurrency } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';


interface ProductDetailClientProps {
  product: ProductData & { id: string };
  categoryPath: string[];
}

export function ProductDetailClient({ product, categoryPath }: ProductDetailClientProps) {
  const { addToCart } = useCart();
  const router = useRouter();
  const { userProfile } = useAuth();
  
  const [mainImage, setMainImage] = useState<string | null>(product.imageUrls?.[0] || 'https://placehold.co/600x600.png');
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const canOrder = userProfile?.role === 'admin' || userProfile?.role === 'tecnico' || userProfile?.role === 'gestor_inventario';

  const handleThumbnailClick = (url: string, index: number) => {
    setMainImage(url);
    setCurrentImageIndex(index);
  }

  const handleNextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newIndex = (currentImageIndex + 1) % (product?.imageUrls?.length || 1);
    setCurrentImageIndex(newIndex);
    setMainImage(product?.imageUrls?.[newIndex] || 'https://placehold.co/600x600.png');
  };

  const handlePrevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newIndex = (currentImageIndex - 1 + (product?.imageUrls?.length || 1)) % (product?.imageUrls?.length || 1);
    setCurrentImageIndex(newIndex);
    setMainImage(product?.imageUrls?.[newIndex] || 'https://placehold.co/600x600.png');
  };

  const handleBuyNow = () => {
    addToCart(product);
    router.push('/checkout');
  };
  
  const images = product.imageUrls || [];

  return (
    <div className="container mx-auto py-8">
      <div className="text-sm breadcrumbs mb-4">
         <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Button variant="ghost" onClick={() => router.back()} className="px-0 hover:bg-transparent h-auto p-0">
            Volver
          </Button>
          <span className="text-gray-300">|</span>
          <Link href="/elab" className="hover:text-primary">Tienda</Link>
          {categoryPath.map((segment, index) => (
            <React.Fragment key={index}>
                <ChevronRightIcon className="h-4 w-4" />
                <span className={cn(index === categoryPath.length - 1 ? "text-foreground font-semibold" : "hover:text-primary", "capitalize")}>
                    {segment.toLowerCase()}
                </span>
            </React.Fragment>
          ))}
        </div>
      </div>

      <Card>
        <CardContent className="p-6">
           <div className="grid grid-cols-1 lg:grid-cols-10 gap-8">
              <div className="lg:col-span-7 flex flex-col-reverse md:flex-row gap-4">
                  <div className="flex md:flex-col gap-2 overflow-x-auto md:overflow-x-visible">
                    {images.map((url, index) => (
                      <div
                        key={index}
                        className={cn(
                          "w-16 h-16 border-2 rounded-md overflow-hidden cursor-pointer relative flex-shrink-0",
                          mainImage === url ? 'border-primary' : 'border-transparent'
                        )}
                        onClick={() => handleThumbnailClick(url, index)}
                        onMouseEnter={() => handleThumbnailClick(url, index)}
                      >
                        <Image src={url} alt={`${product.name} thumbnail ${index + 1}`} fill className="object-cover" />
                      </div>
                    ))}
                  </div>
                  
                  <Dialog>
                    <DialogTrigger asChild>
                      <div className="flex-1 border rounded-lg overflow-hidden aspect-square relative cursor-pointer">
                          <Image
                          src={mainImage || 'https://placehold.co/600x600.png'}
                          alt={product.name}
                          fill
                          className="object-contain transition-transform duration-300 hover:scale-105"
                          />
                      </div>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl h-[90vh] bg-transparent border-none shadow-none">
                        <DialogHeader><DialogTitle className="sr-only">{product.name}</DialogTitle></DialogHeader>
                        <div className="relative w-full h-full">
                          <Image src={images[currentImageIndex] || 'https://placehold.co/1200x1200.png'} alt={product.name} fill className="object-contain"/>
                          {images.length > 1 && (<>
                              <Button variant="ghost" size="icon" className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 text-white hover:bg-black/70 hover:text-white" onClick={handlePrevImage}><ChevronLeft className="h-6 w-6" /></Button>
                              <Button variant="ghost" size="icon" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 text-white hover:bg-black/70 hover:text-white" onClick={handleNextImage}><ChevronRight className="h-6 w-6" /></Button>
                          </>)}
                        </div>
                    </DialogContent>
                  </Dialog>
              </div>
              
              <div className="lg:col-span-3 space-y-6 border p-6 rounded-lg shadow-sm">
                <div>
                  <div className="flex justify-between items-center text-xs text-muted-foreground">
                    <span>Nuevo | +{Math.floor(Math.random() * 100)} vendidos</span>
                    <Heart className="h-5 w-5 text-primary/70 hover:fill-primary/70 cursor-pointer" />
                  </div>
                  <h1 className="text-2xl font-semibold mt-1">{product.name}</h1>
                </div>
                
                <div>
                  <p className="text-4xl font-light text-foreground">{formatCurrency(product.price)}</p>
                  <Badge variant={product.condition === 'Nuevo' ? 'default' : 'secondary'} className="mt-2">
                    <Tag className="mr-1 h-3 w-3"/>
                    {product.condition}
                  </Badge>
                </div>

                <div className="space-y-3">
                   <p className="font-semibold"><Check className="inline-block h-4 w-4 text-green-500 mr-1"/> Stock disponible</p>
                   <p className="text-sm text-muted-foreground pl-5">Cantidad: 1 unidad ({product.stock} disponibles)</p>
                </div>
                
                {canOrder && (
                  <div className="space-y-3">
                    <Button size="lg" className="w-full bg-blue-500 hover:bg-blue-600" onClick={handleBuyNow} disabled={product.stock === 0}>Comprar ahora</Button>
                    <Button size="lg" variant="outline" className="w-full bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 border-blue-200" onClick={() => addToCart(product)} disabled={product.stock === 0}><ShoppingCart className="mr-2 h-5 w-5" />Agregar al carrito</Button>
                  </div>
                )}
              </div>
           </div>
           
           <Separator className="my-8" />

            <div>
              <h3 className="font-bold text-xl mb-4">Lo que tienes que saber de este producto</h3>
              <p className="text-muted-foreground whitespace-pre-wrap">{product.description}</p>
            </div>
        </CardContent>
      </Card>
    </div>
  );
}
