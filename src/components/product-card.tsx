
"use client";

import Image from 'next/image';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import type { ProductData } from '@/lib/schema';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';

interface ProductCardProps {
  product: ProductData & { id: string };
}

export function ProductCard({ product }: ProductCardProps) {

  return (
    <Link href={`/elab/${product.id}`} className="group block">
      <Card className="flex flex-col h-full overflow-hidden transition-shadow duration-200 hover:shadow-xl">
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
          </div>
        </CardHeader>
        <CardContent className="p-4 flex-grow flex flex-col">
          <p className="text-xs text-muted-foreground uppercase">{product.category || 'General'}</p>
          <CardTitle className="text-base mt-1 group-hover:text-primary transition-colors leading-tight">{product.name}</CardTitle>
          <div className="flex-grow mt-2">
            <p className="text-2xl font-bold text-primary">${product.price.toFixed(2)}</p>
          </div>
        </CardContent>
        <CardFooter className="p-4 pt-0">
           <Badge variant={product.stock > 0 ? "outline" : "destructive"}>
              {product.stock > 0 ? `Quedan ${product.stock}` : 'Agotado'}
          </Badge>
        </CardFooter>
      </Card>
    </Link>
  );
}
