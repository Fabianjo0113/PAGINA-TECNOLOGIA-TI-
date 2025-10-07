

"use client";

import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import type { CartItem } from '@/context/cart-context';
import { formatCurrency } from '@/lib/utils';

interface OrderSummaryProps {
  items: CartItem[];
  total: number;
}

export function OrderSummary({ items, total }: OrderSummaryProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Tu Pedido</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {items.map(item => (
            <li key={item.id} className="flex items-center gap-4 py-3">
              <div className="relative h-16 w-16 rounded-md overflow-hidden border">
                <Image
                  src={item.imageUrls?.[0] || 'https://placehold.co/100x100.png'}
                  alt={item.name}
                  fill
                  className="object-cover"
                />
                 <span className="absolute -top-2 -right-2 bg-primary text-primary-foreground text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                    {item.quantity}
                 </span>
              </div>
              <div className="flex-1">
                <h3 className="font-medium text-sm">{item.name}</h3>
                <p className="text-sm text-muted-foreground">{formatCurrency(item.price)}</p>
              </div>
              <p className="font-semibold text-sm">
                {formatCurrency(item.price * item.quantity)}
              </p>
            </li>
          ))}
        </ul>
        <Separator className="my-4" />
        <div className="space-y-2 text-sm">
            <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatCurrency(total)}</span>
            </div>
            <div className="flex justify-between">
                <span>Envío</span>
                <span className="text-green-600">Gratis</span>
            </div>
            <Separator />
            <div className="flex justify-between font-bold text-base">
                <span>Total</span>
                <span>{formatCurrency(total)}</span>
            </div>
        </div>
      </CardContent>
    </Card>
  );
}
