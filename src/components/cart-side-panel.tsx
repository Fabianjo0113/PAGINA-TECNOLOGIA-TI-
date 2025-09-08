
"use client";

import { useCart } from '@/context/cart-context';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { CheckCircle, Truck } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export function CartSidePanel() {
  const { isCartSidePanelOpen, closeCartSidePanel, lastAddedItem } = useCart();
  
  // Aca se podria agregar logica para traer productos relacionados
  const relatedProducts = [
    { id: '1', name: 'Pocillo Taza Vaso Oreja 80ml Doble Pared Vidrio...', price: 19950, imageUrl: 'https://i.ibb.co/wJgSzVf/image.png' },
    { id: '2', name: 'Arte Latte Lapiz Barista Cafe Espresso Acero Inoxidable', price: 23751, imageUrl: 'https://i.ibb.co/N1X4bV9/image.png' }
  ];

  if (!lastAddedItem) return null;

  return (
    <Sheet open={isCartSidePanelOpen} onOpenChange={closeCartSidePanel}>
      <SheetContent className="w-full sm:max-w-sm p-0 flex flex-col">
        <SheetHeader className="p-4 border-b">
          <SheetTitle className="flex items-center gap-2">
            <CheckCircle className="h-6 w-6 text-green-500" />
            <span>Agregaste a tu carrito</span>
          </SheetTitle>
        </SheetHeader>
        <ScrollArea className="flex-grow">
            <div className="p-4">
                <div className="flex items-center gap-4">
                    <div className="relative w-16 h-16 rounded border">
                        <Image src={lastAddedItem.imageUrls?.[0] || 'https://placehold.co/100x100.png'} alt={lastAddedItem.name} fill className="object-cover" />
                    </div>
                    <div className="flex-1">
                        <p className="text-sm font-semibold">{lastAddedItem.name}</p>
                        <p className="text-xs text-muted-foreground">{lastAddedItem.quantity} unidad</p>
                    </div>
                </div>
            </div>
            <div className="p-4 bg-green-50 border-y">
                <p className="text-sm font-semibold text-green-700 flex items-center gap-2">
                   <Truck className="h-4 w-4" />
                   ¡Tienes envío gratis!
                </p>
                <p className="text-xs text-green-600">Aprovéchalo sumando más productos.</p>
            </div>
             <div className="p-4">
                <h3 className="text-base font-semibold mb-2">Productos relacionados</h3>
                <div className="space-y-4">
                    {relatedProducts.map(product => (
                         <div key={product.id} className="flex items-center gap-3">
                            <div className="relative w-12 h-12 rounded border">
                                <Image src={product.imageUrl} alt={product.name} fill className="object-cover" />
                            </div>
                            <div className="flex-1">
                                <p className="text-xs line-clamp-2">{product.name}</p>
                                <p className="text-sm font-bold">${new Intl.NumberFormat('es-CO').format(product.price)}</p>
                            </div>
                         </div>
                    ))}
                </div>
            </div>
        </ScrollArea>
        <SheetFooter className="p-4 border-t bg-background flex-col sm:flex-col gap-2">
          <Button asChild className="w-full" size="lg">
            <Link href="/cart">Ir al carrito</Link>
          </Button>
          <Button asChild variant="outline" className="w-full" onClick={closeCartSidePanel}>
            <Link href="/elab">Ver más productos</Link>
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

