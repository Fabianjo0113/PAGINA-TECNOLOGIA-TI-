
"use client";

import Image from 'next/image';
import Link from 'next/link';
import { useCart } from '@/context/cart-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Trash2, ShoppingBag, Plus, Minus } from 'lucide-react';
import { ElabHeader } from '@/components/elab-header';

export default function CartPage() {
  const { cartItems, removeFromCart, updateQuantity, clearCart, cartCount, totalPrice } = useCart();

  return (
    <div className="w-full">
      <ElabHeader />
      <div className="container mx-auto px-4">
        <h1 className="text-3xl font-bold mb-6">Tu Carrito de Compras</h1>
        {cartItems.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent className="flex flex-col items-center gap-4">
              <ShoppingBag className="h-16 w-16 text-muted-foreground" />
              <h2 className="text-2xl font-semibold">Tu carrito está vacío</h2>
              <p className="text-muted-foreground">Parece que no has añadido nada a tu carrito todavía.</p>
              <Button asChild>
                <Link href="/elab">Explorar productos</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            <div className="lg:col-span-2">
              <Card>
                <CardContent className="p-0">
                  <ul className="divide-y">
                    {cartItems.map(item => (
                      <li key={item.id} className="flex flex-col sm:flex-row items-center gap-4 p-4">
                        <Image
                          src={item.imageUrls?.[0] || 'https://placehold.co/100x100.png'}
                          alt={item.name}
                          width={80}
                          height={80}
                          className="rounded-md object-cover border aspect-square"
                        />
                        <div className="flex-1">
                          <h3 className="font-semibold">{item.name}</h3>
                          <p className="text-sm text-muted-foreground">{item.category}</p>
                          <p className="text-sm font-medium">${item.price.toFixed(2)}</p>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="flex items-center border rounded-md">
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => updateQuantity(item.id!, item.quantity - 1)} disabled={item.quantity <= 1}>
                              <Minus className="h-4 w-4" />
                            </Button>
                            <span className="w-8 text-center text-sm">{item.quantity}</span>
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => updateQuantity(item.id!, item.quantity + 1)} disabled={item.quantity >= item.stock}>
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                          <p className="font-semibold w-20 text-right">
                            ${(item.price * item.quantity).toFixed(2)}
                          </p>
                          <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" onClick={() => removeFromCart(item.id!)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
              <div className="mt-4 flex justify-end">
                  <Button variant="outline" onClick={clearCart}>
                      <Trash2 className="mr-2 h-4 w-4" />
                      Vaciar Carrito
                  </Button>
              </div>
            </div>

            <div className="lg:col-span-1">
              <Card>
                <CardHeader>
                  <CardTitle>Resumen del Pedido</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between">
                    <span>Subtotal ({cartCount} {cartCount === 1 ? 'item' : 'items'})</span>
                    <span>${totalPrice.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Envío</span>
                    <span className="text-green-600">Gratis</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between font-bold text-lg">
                    <span>Total</span>
                    <span>${totalPrice.toFixed(2)}</span>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button asChild className="w-full" size="lg">
                    <Link href="/checkout">Proceder al Pago</Link>
                  </Button>
                </CardFooter>
              </Card>
              <Button variant="link" asChild className="mt-4 w-full">
                  <Link href="/elab">Seguir comprando</Link>
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
