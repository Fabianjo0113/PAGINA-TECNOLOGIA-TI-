
"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter, notFound } from 'next/navigation';
import { getProduct, getProducts } from '@/app/actions';
import { useCart } from '@/context/cart-context';
import type { ProductData } from '@/lib/schema';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ShoppingCart, Check, Heart, ShieldCheck, ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import ProductDetailLoading from './loading';
import { ProductCard } from '@/components/product-card';
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle } from '@/components/ui/dialog';


export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const { addToCart } = useCart();
  
  const [product, setProduct] = useState<(ProductData & { id: string }) | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<ProductData[]>([]);
  const [loading, setLoading] = useState(true);
  const [mainImage, setMainImage] = useState<string | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  
  useEffect(() => {
    async function fetchData() {
      if (!id) return;
      setLoading(true);
      
      const productData = await getProduct(id);
      if (!productData) {
        notFound();
        return;
      }
      setProduct(productData);
      setMainImage(productData.imageUrls?.[0] || 'https://placehold.co/600x600.png');

      const allProducts = await getProducts();
      const related = allProducts
        .filter(p => p.category === productData.category && p.id !== productData.id)
        .slice(0, 4); // Show up to 4 related products
      setRelatedProducts(related);
      
      setLoading(false);
    }
    fetchData();
  }, [id]);

  const handleThumbnailClick = (url: string, index: number) => {
    setMainImage(url);
    setCurrentImageIndex(index);
  }

  const handleNextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newIndex = (currentImageIndex + 1) % (product?.imageUrls?.length || 1);
    setCurrentImageIndex(newIndex);
  };

  const handlePrevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newIndex = (currentImageIndex - 1 + (product?.imageUrls?.length || 1)) % (product?.imageUrls?.length || 1);
    setCurrentImageIndex(newIndex);
  };

  if (loading) {
    return <ProductDetailLoading />;
  }

  if (!product) {
    return null; // or a not found component
  }

  const handleBuyNow = () => {
    addToCart(product);
    router.push('/checkout');
  };
  
  const images = product.imageUrls || [];

  return (
    <div className="container mx-auto py-8">
      <Button variant="ghost" onClick={() => router.back()} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Volver
      </Button>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Image Gallery */}
        <div className="lg:col-span-8 flex gap-4">
            <div className="flex flex-col gap-2">
              {images.map((url, index) => (
                <div
                  key={index}
                  className={cn(
                    "w-16 h-16 border-2 rounded-md overflow-hidden cursor-pointer relative",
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
                   <DialogHeader>
                      <DialogTitle className="sr-only">{product.name}</DialogTitle>
                    </DialogHeader>
                  <div className="relative w-full h-full">
                    <Image
                        src={images[currentImageIndex] || 'https://placehold.co/1200x1200.png'}
                        alt={product.name}
                        fill
                        className="object-contain"
                    />
                     {images.length > 1 && (
                        <>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 text-white hover:bg-black/70 hover:text-white"
                                onClick={handlePrevImage}
                            >
                                <ChevronLeft className="h-6 w-6" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 text-white hover:bg-black/70 hover:text-white"
                                onClick={handleNextImage}
                            >
                                <ChevronRight className="h-6 w-6" />
                            </Button>
                        </>
                    )}
                  </div>
              </DialogContent>
            </Dialog>
        </div>
        
        {/* Product Info */}
        <div className="lg:col-span-4 space-y-6">
          <div>
            <span className="text-sm text-muted-foreground uppercase">{product.category}</span>
            <h1 className="text-3xl font-bold">{product.name}</h1>
          </div>
          
          <div>
            <p className="text-4xl font-bold text-primary">${product.price.toFixed(2)}</p>
            <p className="text-green-600 font-semibold">
              <Check className="inline-block h-4 w-4 mr-1"/>
              Stock disponible: {product.stock}
            </p>
          </div>

          <Separator/>
          
          <div className="space-y-4">
            <Button size="lg" className="w-full" onClick={handleBuyNow} disabled={product.stock === 0}>
                Comprar ahora
            </Button>
            <Button size="lg" variant="outline" className="w-full" onClick={() => addToCart(product)} disabled={product.stock === 0}>
              <ShoppingCart className="mr-2 h-5 w-5" />
              Agregar al carrito
            </Button>
            <Button size="lg" variant="ghost" className="w-full text-primary">
              <Heart className="mr-2 h-5 w-5" />
              Agregar a la lista de deseos
            </Button>
          </div>

          <Card>
            <CardContent className="p-4 space-y-3 text-sm">
                <div className="flex items-center gap-3">
                    <ShieldCheck className="h-6 w-6 text-green-600" />
                    <div>
                        <p className="font-semibold">Compra Protegida</p>
                        <p className="text-xs text-muted-foreground">Recibe el producto que esperabas o te devolvemos tu dinero.</p>
                    </div>
                </div>
            </CardContent>
          </Card>
          
           <div>
            <h3 className="font-bold text-lg mb-2">Lo que tienes que saber de este producto</h3>
            <p className="text-muted-foreground whitespace-pre-wrap">{product.description}</p>
          </div>
        </div>
      </div>
      
      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="mt-16">
          <h2 className="text-2xl font-bold mb-6">Productos relacionados</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map(p => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
