

import { getOrder } from '@/lib/actions/elab-orders';
import { notFound } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import Image from 'next/image';
import { OrderStatusActions } from '@/components/order-status-actions';
import type { OrderData } from '@/lib/schema';
import { AlertTriangle, Mail, ArrowLeft, Link as LinkIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { formatCurrency } from '@/lib/utils';
import { AppShell } from '@/components/app-shell';

const statusColors: { [key: string]: string } = {
  pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  processing: 'bg-blue-100 text-blue-800 border-blue-200',
  shipped: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  delivered: 'bg-green-100 text-green-800 border-green-200',
  cancelled: 'bg-red-100 text-red-800 border-red-200',
};

const statusTranslations: Record<OrderData['status'], string> = {
  pending: 'Pendiente',
  processing: 'Procesando',
  shipped: 'Despachado',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
};

interface OrderDetailPageProps {
  params: {
    id: string;
  };
}

async function OrderDetailPageContent({ params }: OrderDetailPageProps) {
  const order = await getOrder(params.id);

  if (!order) {
    notFound();
  }
  
  const subject = `Actualización de tu pedido #${order.orderNumber}`;
  const body = `Hola,\n\nHemos actualizado el estado de tu pedido de e-lab con el número ${order.orderNumber}.\n\nNuevo estado: ${statusTranslations[order.status]}.\n\nPuedes ver los detalles de tu pedido en el historial de la tienda.\n\nGracias por tu compra,\nEl equipo de e-lab`;
  const mailtoLink = `mailto:${order.userEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <div className="space-y-6">
       <div className="mb-4">
          <Button asChild variant="outline">
            <Link href="/admin/elab/orders">
              <ArrowLeft className="mr-2 h-4 w-4" /> Volver al listado
            </Link>
          </Button>
       </div>
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
            <div>
              <CardTitle>Pedido #{order.orderNumber}</CardTitle>
              <CardDescription>
                Realizado el {format(new Date(order.createdAt!), "dd 'de' MMMM 'de' yyyy, h:mm a", { locale: es })}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Estado:</span>
                <Badge variant="outline" className={cn("text-base", statusColors[order.status])}>
                    {statusTranslations[order.status]}
                </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
           <OrderStatusActions orderId={order.id} currentStatus={order.status} />
            <Button variant="outline" asChild>
              <a href={mailtoLink} target="_blank" rel="noopener noreferrer">
                <Mail className="mr-2 h-4 w-4" />
                Notificar al Cliente
              </a>
            </Button>
        </CardContent>
      </Card>

      {order.sourceTaskId && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><LinkIcon className="h-5 w-5" />Contexto del Pedido</CardTitle>
          </CardHeader>
          <CardContent>
             <p className="text-sm text-muted-foreground">Este pedido fue generado desde una tarea de soporte.</p>
             <Button asChild variant="link" className="p-0 h-auto mt-2">
                <Link href={`/operaciones/planeador?taskId=${order.sourceTaskId}`}>Ver Tarea Original</Link>
             </Button>
          </CardContent>
        </Card>
      )}
      
      {order.status === 'cancelled' && order.cancellationReason && (
        <Card className="border-destructive bg-red-50/50">
          <CardHeader>
            <CardTitle className="text-destructive flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                Motivo de Cancelación
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-destructive">{order.cancellationReason}</p>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Resumen del Pedido</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="divide-y">
                {order.items.map(item => (
                  <li key={item.id} className="flex items-center gap-4 py-3">
                    <div className="relative h-16 w-16 rounded-md overflow-hidden border">
                      <Image
                        src={item.imageUrl || 'https://placehold.co/100x100.png'}
                        alt={item.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium">{item.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {item.quantity} x {formatCurrency(item.price)}
                      </p>
                    </div>
                    <p className="font-semibold">
                      {formatCurrency(item.price * item.quantity)}
                    </p>
                  </li>
                ))}
              </ul>
              <Separator className="my-4" />
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatCurrency(order.totalPrice)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Envío</span>
                  <span className="text-green-600">Gratis</span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold text-lg">
                  <span>Total</span>
                  <span>{formatCurrency(order.totalPrice)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Cliente y Pago</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                 <p><strong>Email:</strong> {order.userEmail}</p>
                 <p><strong>Nº Caso Zonatic:</strong> {order.zonaticCaseNumber}</p>
              </CardContent>
            </Card>
            <Card>
            <CardHeader>
              <CardTitle>Dirección de Envío</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <p>{order.shippingAddress.fullName}</p>
              <p><strong>C.C:</strong> {order.shippingAddress.cedula}</p>
              <p>{order.shippingAddress.address}</p>
              <p>{order.shippingAddress.city}, {order.shippingAddress.department}</p>
              <p>{order.shippingAddress.zipCode}</p>
              <p>Tel: {order.shippingAddress.phone}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function OrderDetailPage({ params }: OrderDetailPageProps) {
  return (
    <AppShell>
      <OrderDetailPageContent params={params} />
    </AppShell>
  )
}

    