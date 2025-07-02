
import { getOrders } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Eye, ClipboardList } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { OrderData } from '@/lib/schema';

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


export default async function AdminOrdersPage() {
  const orders = await getOrders();

  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Historial de Pedidos de e-lab</h1>
      </div>

      {orders.length === 0 ? (
        <Card>
            <CardContent className="pt-6 text-center text-muted-foreground">
                <ClipboardList className="mx-auto h-12 w-12" />
                <h3 className="mt-4 text-lg font-semibold">No hay pedidos</h3>
                <p className="mt-2 text-sm">Aún no se ha realizado ninguna compra en la tienda.</p>
                 <Button asChild className="mt-4">
                    <Link href="/elab">
                        Ir a la Tienda
                    </Link>
                </Button>
            </CardContent>
        </Card>
      ) : (
        <Card>
            <CardContent className="p-0">
            <Table>
                <TableHeader>
                <TableRow>
                    <TableHead>Nº Pedido</TableHead>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                {orders.map((order) => (
                    <TableRow key={order.id}>
                        <TableCell className="font-medium">{order.orderNumber || 'N/A'}</TableCell>
                        <TableCell>
                            {order.createdAt ? format(new Date(order.createdAt), "dd 'de' MMM, yyyy", { locale: es }) : 'N/A'}
                        </TableCell>
                        <TableCell>{order.userEmail}</TableCell>
                        <TableCell>${order.totalPrice.toFixed(2)}</TableCell>
                        <TableCell>
                            <Badge variant="outline" className={cn(statusColors[order.status] || 'bg-gray-100 text-gray-800 border-gray-200')}>
                                {statusTranslations[order.status]}
                            </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                            <Button variant="outline" size="sm" asChild>
                                <Link href={`/admin/elab/orders/${order.id}`}>
                                    <Eye className="mr-2 h-4 w-4" /> Ver
                                </Link>
                            </Button>
                        </TableCell>
                    </TableRow>
                ))}
                </TableBody>
            </Table>
            </CardContent>
        </Card>
      )}
    </div>
  );
}
