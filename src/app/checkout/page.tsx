"use client";

import { CheckoutForm } from '@/components/checkout-form';
import { OrderSummary } from '@/components/order-summary';
import { useCart } from '@/context/cart-context';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { ArrowLeft, Lock } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ElabHeader } from '@/components/elab-header';

export default function CheckoutPage() {
  const { cartItems, totalPrice } = useCart();
  const router = useRouter();

  useEffect(() => {
    if (cartItems.length === 0) {
      router.replace('/cart');
    }
  }, [cartItems, router]);

  if (cartItems.length === 0) {
    return null; // or a loading state
  }

  return (
    <div className="w-full">
        <ElabHeader />
        <div className="container mx-auto px-4">
            <div className="mb-6">
                <Button variant="outline" asChild>
                    <Link href="/cart">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Volver al carrito
                    </Link>
                </Button>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-start">
                <div className="lg:order-2">
                    <h2 className="text-2xl font-bold mb-4">Resumen del Pedido</h2>
                    <OrderSummary items={cartItems} total={totalPrice} />
                    <div className="mt-6 flex items-center justify-center text-sm text-muted-foreground">
                        <Lock className="mr-2 h-4 w-4"/>
                        <span>Transacción segura y encriptada</span>
                    </div>
                </div>
                <div className="lg:order-1">
                    <h2 className="text-2xl font-bold mb-4">Información de Envío y Pago</h2>
                    <CheckoutForm />
                </div>
            </div>
        </div>
    </div>
  );
}
