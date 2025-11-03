
"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { getOrders, type OrderData } from '@/lib/actions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Eye, ShoppingCart } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn, formatCurrency } from '@/lib/utils';
import AdminOrdersLoading from './loading';
import { PageHeader } from '@/components/page-header';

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

export default function AdminOrdersPage() {
    const [orders, setOrders] = useState<(OrderData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            setLoading(true);
            const data = await getOrders();
            setOrders(data);
            setLoading(false);
        }
        fetchData();
    }, []);

    if (loading) {
        return <AdminOrdersLoading />;
    }

    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Historial de Pedidos"
                description="Visualiza y gestiona todos los pedidos realizados en la tienda e-lab."
            />
            <Card>
                <CardContent>
                    {orders.length === 0 ? (
                        <div className="text-center p-12">
                            <ShoppingCart className="mx-auto h-12 w-12 text-muted-foreground" />
                            <h3 className="mt-4 text-lg font-semibold">No hay pedidos todavía</h3>
                            <p className="mt-1 text-sm text-muted-foreground">Cuando los usuarios hagan pedidos, aparecerán aquí.</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Pedido</TableHead>
                                        <TableHead>Fecha</TableHead>
                                        <TableHead>Cliente</TableHead>
                                        <TableHead>Nº Caso Zonatic</TableHead>
                                        <TableHead>Total</TableHead>
                                        <TableHead>Estado</TableHead>
                                        <TableHead className="text-right">Acciones</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {orders.map(order => (
                                        <TableRow key={order.id}>
                                            <TableCell className="font-medium">{order.orderNumber}</TableCell>
                                            <TableCell>{format(new Date(order.createdAt!), "dd 'de' MMM, yyyy", { locale: es })}</TableCell>
                                            <TableCell>{order.userEmail}</TableCell>
                                            <TableCell>{order.zonaticCaseNumber}</TableCell>
                                            <TableCell>{formatCurrency(order.totalPrice)}</TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className={cn("text-xs", statusColors[order.status])}>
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
                                                                <Eye className="mr-2 h-4 w-4" /> Ver Detalles
                                                            </Link>
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
