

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
import { saveOrder } from '@/lib/actions/elab-orders';
import { getUserProfile } from '@/lib/actions/users';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

export function CheckoutForm() {
  const { toast } = useToast();
  const { cartItems, totalPrice, clearCart, sourceInfo } = useCart();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const currentUser = auth.currentUser;

  const form = useForm<OrderData>({
    resolver: zodResolver(OrderSchema),
    defaultValues: {
      userEmail: currentUser?.email || '',
      shippingAddress: {
        fullName: currentUser?.displayName || '',
        cedula: '',
        address: '',
        city: '',
        department: '',
        zipCode: '',
        phone: '',
        mainEquipmentSerial: '',
      },
      items: [],
      totalPrice: 0,
      zonaticCaseNumber: '',
      sourceTaskId: sourceInfo.taskId,
      sourceAssetId: sourceInfo.assetId,
    },
  });

  useEffect(() => {
    async function fetchProfileData() {
        if (currentUser) {
            const profile = await getUserProfile(currentUser.uid);
            if (profile) {
                form.setValue('shippingAddress.fullName', profile.displayName || currentUser.displayName || '');
                form.setValue('shippingAddress.cedula', profile.documentoIdentidad || '');
                
                const location = profile.location || '';
                form.setValue('shippingAddress.address', location);
                form.setValue('shippingAddress.city', location);
                form.setValue('shippingAddress.department', profile.regional || '');
                
                form.setValue('shippingAddress.phone', profile.phoneNumber || '');
            }
        }
    }
    fetchProfileData();
  }, [currentUser, form]);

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
            imageUrl: item.imageUrls?.[0] || ''
        })),
        totalPrice: totalPrice,
        sourceTaskId: sourceInfo.taskId,
        sourceAssetId: sourceInfo.assetId,
    };
    
    const result = await saveOrder(orderData);
    
    if (result.id && result.orderNumber) {
        toast({ title: "Pedido Realizado", description: `Tu pedido ${'' + result.orderNumber} ha sido procesado con éxito.` });
        clearCart();
        router.push(`/checkout/success?orderId=${'' + result.orderNumber}`);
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
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="shippingAddress.fullName" render={({ field }) => (
                        <FormItem><FormLabel>Nombre Completo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="shippingAddress.cedula" render={({ field }) => (
                        <FormItem><FormLabel>Cédula</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                    <FormField control={form.control} name="shippingAddress.address" render={({ field }) => (
                        <FormItem className="md:col-span-2"><FormLabel>Dirección</FormLabel><FormControl><Input placeholder="Calle, número, apartamento" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="shippingAddress.city" render={({ field }) => (
                        <FormItem><FormLabel>Ciudad</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="shippingAddress.department" render={({ field }) => (
                        <FormItem className="md:col-span-2"><FormLabel>Departamento</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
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
                 <FormField control={form.control} name="shippingAddress.mainEquipmentSerial" render={({ field }) => (
                    <FormItem><FormLabel>Serial Equipo Principal (Opcional)</FormLabel><FormControl><Input placeholder="Para asociar el repuesto a un equipo" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
            </CardContent>
        </Card>
        
        <Card>
            <CardHeader>
                <CardTitle>Información de Pago</CardTitle>
                <CardDescription>El pedido se procesará utilizando un número de caso de Zonatic.</CardDescription>
            </CardHeader>
            <CardContent>
                <FormField
                    control={form.control}
                    name="zonaticCaseNumber"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Número de Caso Zonatic</FormLabel>
                            <FormControl><Input placeholder="Ej: ZT-12345" {...field} /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
            </CardContent>
        </Card>

        <Button type="submit" className="w-full" size="lg" disabled={isLoading || cartItems.length === 0}>
          {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Procesando...</> : `Confirmar Pedido por ${formatCurrency(totalPrice)}`}
        </Button>
      </form>
    </Form>
  )
}
