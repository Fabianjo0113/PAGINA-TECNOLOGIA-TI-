
"use client";

import { CheckoutForm } from '@/components/checkout-form';
import { OrderSummary } from '@/components/order-summary';
import { useCart } from '@/context/cart-context';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { ArrowLeft, Lock, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { AppShell } from '@/components/app-shell';

function CheckoutPageComponent() {
  const { cartItems, totalPrice } = useCart();
  const router = useRouter();
  const { userProfile, loading } = useAuth();
  
  useEffect(() => {
    if (!loading) {
      const canAccess = userProfile?.role === 'admin' || userProfile?.role === 'tecnico' || userProfile?.role === 'gestor_inventario';
      if (!canAccess || cartItems.length === 0) {
        router.replace('/elab');
      }
    }
  }, [cartItems, userProfile, loading, router]);

  if (loading || cartItems.length === 0) {
    return <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  return (
    <div className="w-full">
        
        <div className="container mx-auto px-4">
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

export default function CheckoutPage() {
    return (
        <AppShell>
            <CheckoutPageComponent />
        </AppShell>
    );
}
