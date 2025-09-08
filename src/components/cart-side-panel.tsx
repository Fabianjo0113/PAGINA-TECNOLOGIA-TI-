
"use client";

import { useCart } from '@/context/cart-context';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { CheckCircle } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getProducts } from '@/lib/actions';
import type { ProductData } from '@/lib/schema';

export function CartSidePanel() {
  const { isCartSidePanelOpen, closeCartSidePanel, lastAddedItem } = useCart();
  const [relatedProducts, setRelatedProducts] = useState<(ProductData & { id: string })[]>([]);

  useEffect(() => {
    const fetchRelatedProducts = async () => {
      if (lastAddedItem) {
        const allProducts = await getProducts();
        const related = allProducts
          .filter(p => p.category === lastAddedItem.category && p.id !== lastAddedItem.id)
          .slice(0, 4); // Show up to 4 related products
        setRelatedProducts(related);
      }
    };

    if (isCartSidePanelOpen) {
      fetchRelatedProducts();
    }
  }, [isCartSidePanelOpen, lastAddedItem]);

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
             <div className="p-4">
                <h3 className="text-base font-semibold mb-2">Productos relacionados</h3>
                <div className="space-y-4">
                    {relatedProducts.map(product => (
                         <div key={product.id} className="flex items-center gap-3">
                            <div className="relative w-12 h-12 rounded border">
                                <Image src={product.imageUrls?.[0] || 'https://placehold.co/100x100.png'} alt={product.name} fill className="object-cover" />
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
