"use client";

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { OrderSchema, type OrderData } from '@/lib/schema';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useToast } from "@/hooks/use-toast";
import { useCart } from '@/context/cart-context';
import { auth } from '@/lib/firebase';
import { saveOrder } from '@/app/actions';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Loader2 } from 'lucide-react';

export function CheckoutForm() {
  const { toast } = useToast();
  const { cartItems, totalPrice, clearCart } = useCart();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const currentUser = auth.currentUser;

  const form = useForm<OrderData>({
    resolver: zodResolver(OrderSchema),
    defaultValues: {
      userEmail: currentUser?.email || '',
      shippingAddress: {
        fullName: currentUser?.displayName || '',
        address: '',
        city: '',
        department: '',
        zipCode: '',
        phone: '',
      },
      items: [],
      totalPrice: 0,
    },
  });

  const onSubmit = async (data: OrderData) => {
    setIsLoading(true);
    if (!currentUser) {
        toast({ title: "Error de Autenticación", description: "Debes iniciar sesión para realizar un pedido.", variant: "destructive" });
        setIsLoading(false);
        return;
    }

    const orderData: OrderData = {
        ...data,
        userId: currentUser.uid,
        items: cartItems.map(item => ({
            id: item.id!,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            imageUrl: item.imageUrl
        })),
        totalPrice: totalPrice,
    };
    
    const result = await saveOrder(orderData);
    
    if (result.id && result.orderNumber) {
        toast({ title: "Pedido Realizado", description: `Tu pedido ${result.orderNumber} ha sido procesado con éxito.` });
        clearCart();
        router.push(`/checkout/success?orderId=${result.orderNumber}`);
    } else {
        toast({ title: "Error al Procesar el Pedido", description: result.error || "No se pudo completar el pedido.", variant: "destructive"});
    }

    setIsLoading(false);
  };
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Card>
            <CardHeader>
                <CardTitle>Dirección de Envío</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <FormField control={form.control} name="shippingAddress.fullName" render={({ field }) => (
                    <FormItem><FormLabel>Nombre Completo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="shippingAddress.address" render={({ field }) => (
                    <FormItem><FormLabel>Dirección</FormLabel><FormControl><Input {...field} placeholder="Calle, número, apartamento" /></FormControl><FormMessage /></FormItem>
                )} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="shippingAddress.city" render={({ field }) => (
                        <FormItem><FormLabel>Ciudad</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="shippingAddress.department" render={({ field }) => (
                        <FormItem><FormLabel>Departamento</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <FormField control={form.control} name="shippingAddress.zipCode" render={({ field }) => (
                        <FormItem><FormLabel>Código Postal (Opcional)</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="shippingAddress.phone" render={({ field }) => (
                        <FormItem><FormLabel>Teléfono</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
            </CardContent>
        </Card>
        
        <Card>
            <CardHeader>
                <CardTitle>Información de Pago</CardTitle>
                <CardDescription>Esta es una demostración. No ingrese datos reales.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                 <FormItem>
                    <FormLabel>Número de Tarjeta</FormLabel>
                    <FormControl><Input placeholder="**** **** **** 1234" /></FormControl>
                </FormItem>
                <div className="grid grid-cols-2 gap-4">
                    <FormItem>
                        <FormLabel>Fecha de Vencimiento</FormLabel>
                        <FormControl><Input placeholder="MM/AA" /></FormControl>
                    </FormItem>
                     <FormItem>
                        <FormLabel>CVC</FormLabel>
                        <FormControl><Input placeholder="123" /></FormControl>
                    </FormItem>
                </div>
            </CardContent>
        </Card>

        <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
          {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Procesando...</> : `Pagar $${totalPrice.toFixed(2)}`}
        </Button>
      </form>
    </Form>
  )
}
