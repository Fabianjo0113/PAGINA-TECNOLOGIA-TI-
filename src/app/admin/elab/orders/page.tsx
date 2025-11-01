
"use client";

import { getOrders } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Eye, ClipboardList, Loader2, Info, MoreHorizontal } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { OrderData } from '@/lib/schema';
import { useEffect, useState, useMemo } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { getUserProfile } from '@/lib/actions';
import { formatCurrency } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  DialogTrigger,
} from "@/components/ui/dialog";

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

const ADMIN_EMAIL = 'soporteti.mutualser@gmail.com';

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<(OrderData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(auth.currentUser);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      const userIsAdmin = currentUser?.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
      setIsAdmin(userIsAdmin);
      
      setLoading(true);
      if (currentUser) {
        // Admins see all orders, other users only see their own.
        const fetchedOrders = await getOrders(userIsAdmin ? undefined : currentUser.uid);
        setOrders(fetchedOrders);
      } else {
        // Handle case where user is not logged in, though they shouldn't reach this page
        setOrders([]);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
      return (
          <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
          </div>
      );
  }

  return (
    <div className="w-full space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight">Historial de Pedidos</h1>
            <Dialog>
                <DialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                        <Info className="h-5 w-5 text-muted-foreground" />
                    </Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Historial de Pedidos</DialogTitle>
                        <DialogDescription>
                            Consulta todos los pedidos realizados en la tienda e-lab.
                        </DialogDescription>
                    </DialogHeader>
                     <DialogFooter>
                        <DialogClose asChild>
                            <Button type="button">Cerrar</Button>
                        </DialogClose>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
      </header>

      {orders.length === 0 ? (
        <Card>
            <CardContent className="pt-6 text-center text-muted-foreground">
                <ClipboardList className="mx-auto h-12 w-12" />
                <h3 className="mt-4 text-lg font-semibold">No hay pedidos</h3>
                <p className="mt-2 text-sm">Aún no has realizado ninguna compra en la tienda.</p>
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
                    {isAdmin && <TableHead>Cliente</TableHead>}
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
                        {isAdmin && <TableCell>{order.userEmail}</TableCell>}
                        <TableCell>{formatCurrency(order.totalPrice)}</TableCell>
                        <TableCell>
                            <Badge variant="outline" className={cn(statusColors[order.status] || 'bg-gray-100 text-gray-800 border-gray-200')}>
                                {statusTranslations[order.status]}
                            </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0">
                                <span className="sr-only">Abrir menú</span>
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem asChild>
                                <Link href={`/admin/elab/orders/${order.id}`}>
                                  <Eye className="mr-2 h-4 w-4" /> Ver
                                </Link>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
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
