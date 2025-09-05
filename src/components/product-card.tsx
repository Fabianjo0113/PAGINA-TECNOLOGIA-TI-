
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
    <Link href={`/elab/${product.id}`} className="group block h-full">
      <Card className="flex flex-col h-full overflow-hidden transition-all duration-300 hover:shadow-lg border-transparent hover:border-primary">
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
        <CardContent className="p-3 flex-grow flex flex-col">
          <p className="text-xs text-muted-foreground uppercase">{product.category || 'General'}</p>
          <CardTitle className="text-sm mt-1 group-hover:text-primary transition-colors leading-tight flex-grow">{product.name}</CardTitle>
          <div className="mt-2">
            <p className="text-lg font-semibold text-foreground">${product.price.toFixed(2)}</p>
             <Badge variant={product.stock > 0 ? "outline" : "destructive"} className="mt-1">
              {product.stock > 0 ? `Quedan ${product.stock}` : 'Agotado'}
          </Badge>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
