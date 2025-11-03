
"use client";

import Image from 'next/image';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import type { ProductData } from '@/lib/schema';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Button } from './ui/button';
import { ShoppingCart, Tag } from 'lucide-react';
import { useCart } from '@/context/cart-context';
import { formatCurrency } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';

interface ProductCardProps {
  product: ProductData & { id: string };
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useCart();
  const { userProfile } = useAuth();
  const canOrder = userProfile?.role === 'admin' || userProfile?.role === 'tecnico' || userProfile?.role === 'gestor_inventario';

  const handleAddToCart = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product);
  };

  return (
    <Card className="flex flex-col h-full overflow-hidden transition-all duration-300 hover:shadow-lg border-transparent hover:border-primary group">
      <Link href={`/elab/${product.id}`} className="block h-full flex flex-col">
        <CardHeader className="p-0 border-b">
          <div className="relative aspect-square w-full overflow-hidden">
            <Image
              src={product.imageUrls?.[0] || 'https://placehold.co/600x400.png'}
              alt={product.name}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              data-ai-hint="product image"
              onError={(e) => { e.currentTarget.src = 'https://placehold.co/600x400.png'; }}
            />
             <Badge variant={product.condition === 'Nuevo' ? 'default' : 'secondary'} className="absolute top-2 left-2">
                <Tag className="mr-1 h-3 w-3"/>
                {product.condition}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="p-3 flex-grow flex flex-col">
          <p className="text-xs text-muted-foreground uppercase">{product.category || 'General'}</p>
          <CardTitle className="text-sm mt-1 group-hover:text-primary transition-colors leading-tight flex-grow font-semibold">{product.name}</CardTitle>
          <div className="mt-2">
            <p className="text-lg font-semibold text-foreground">{formatCurrency(product.price)}</p>
             <Badge variant={product.stock > 0 ? "outline" : "destructive"} className="mt-1">
              {product.stock > 0 ? `Quedan ${product.stock}` : 'Agotado'}
            </Badge>
          </div>
        </CardContent>
      </Link>
      {canOrder && (
        <CardFooter className="p-2 pt-0">
          <Button 
              className="w-full h-9" 
              size="sm" 
              onClick={handleAddToCart} 
              disabled={product.stock === 0}
          >
            <ShoppingCart className="mr-2 h-4 w-4" />
            Agregar
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
