
"use client";

import Image from 'next/image';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { ProductData } from '@/lib/schema';
import { ShoppingCart } from 'lucide-react';
import { useCart } from '@/context/cart-context';
import { Badge } from '@/components/ui/badge';

interface ProductCardProps {
  product: ProductData;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useCart();

  const handleAddToCart = () => {
    addToCart(product);
  };

  return (
    <Card className="flex flex-col overflow-hidden transition-shadow duration-200 hover:shadow-lg">
      <CardHeader className="p-0 border-b">
        <div className="relative aspect-video w-full overflow-hidden">
          <Image
            src={product.imageUrl || 'https://placehold.co/600x400.png'}
            alt={product.name}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            data-ai-hint="product image"
          />
        </div>
      </CardHeader>
      <CardContent className="p-4 flex-grow flex flex-col">
        <p className="text-xs text-muted-foreground uppercase">{product.category || 'General'}</p>
        <CardTitle className="text-lg mt-1">{product.name}</CardTitle>
        <CardDescription className="mt-2 text-sm line-clamp-3 flex-grow">{product.description}</CardDescription>
        <div className="flex justify-between items-end mt-3">
            <p className="text-2xl font-bold text-primary">${product.price.toFixed(2)}</p>
            <Badge variant={product.stock > 0 ? "outline" : "destructive"}>
                {product.stock > 0 ? `${product.stock} en stock` : 'Agotado'}
            </Badge>
        </div>
      </CardContent>
      <CardFooter className="p-4 pt-0">
        <Button className="w-full" onClick={handleAddToCart} disabled={product.stock === 0}>
          <ShoppingCart className="mr-2 h-4 w-4" />
          {product.stock === 0 ? 'Agotado' : 'Agregar al Carrito'}
        </Button>
      </CardFooter>
    </Card>
  );
}
