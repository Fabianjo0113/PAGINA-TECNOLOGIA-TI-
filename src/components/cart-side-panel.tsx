"use client";

import { useCart } from '@/context/cart-context';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { CheckCircle, ShoppingCart } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { Separator } from './ui/separator';
import { formatCurrency } from '@/lib/utils';
import { CartProvider } from '@/context/cart-context'; // Import CartProvider

function CartSidePanelContent() {
  const { isCartSidePanelOpen, closeCartSidePanel, cartItems, totalPrice, cartCount } = useCart();

  return (
    <Sheet open={isCartSidePanelOpen} onOpenChange={closeCartSidePanel}>
      <SheetContent className="w-full sm:max-w-md p-0 flex flex-col">
        <SheetHeader className="p-4 border-b">
          <SheetTitle className="flex items-center gap-2">
            <CheckCircle className="h-6 w-6 text-green-500" />
            <span>Agregado al carrito</span>
          </SheetTitle>
        </SheetHeader>
        <ScrollArea className="flex-grow">
            <div className="p-4">
                {cartItems.length > 0 ? (
                    <div className="space-y-4">
                        {cartItems.map(item => (
                            <div key={item.id} className="flex items-center gap-4">
                                <div className="relative w-16 h-16 rounded border">
                                    <Image src={item.imageUrls?.[0] || 'https://placehold.co/100x100.png'} alt={item.name} fill className="object-cover" />
                                </div>
                                <div className="flex-1">
                                    <p className="text-sm font-semibold line-clamp-2">{item.name}</p>
                                    <p className="text-xs text-muted-foreground">{item.quantity} {item.quantity > 1 ? 'unidades' : 'unidad'}</p>
                                </div>
                                <p className="text-sm font-semibold">{formatCurrency(item.price * item.quantity)}</p>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-10 text-muted-foreground">
                        <ShoppingCart className="h-10 w-10 mx-auto mb-2"/>
                        <p>Tu carrito está vacío.</p>
                    </div>
                )}
            </div>
        </ScrollArea>
        <SheetFooter className="p-4 border-t bg-background flex-col sm:flex-col gap-2">
            {cartItems.length > 0 && (
                <>
                    <Separator className="my-2"/>
                    <div className="flex justify-between font-bold text-lg">
                        <span>Total:</span>
                        <span>{formatCurrency(totalPrice)}</span>
                    </div>
                    <Button asChild className="w-full mt-2" size="lg">
                        <Link href="/checkout">Finalizar Compra</Link>
                    </Button>
                </>
            )}
          <Button asChild variant="outline" className="w-full">
            <Link href="/cart">Ir al carrito ({cartCount})</Link>
          </Button>
          <Button asChild variant="ghost" className="w-full" onClick={closeCartSidePanel}>
            <Link href="/elab">Seguir comprando</Link>
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

export function CartSidePanel() {
    // This component now only provides the context for the panel.
    return (
        <CartProvider>
            <CartSidePanelContent />
        </CartProvider>
    );
}
