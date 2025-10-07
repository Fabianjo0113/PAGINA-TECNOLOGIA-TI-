
"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { getOrders, getProducts } from '@/lib/actions';
import type { OrderData, ProductData } from '@/lib/schema';
import ElabReportsLoading from './loading';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { AreaChart, BarChart, PieChart } from 'recharts';
import { DollarSign, ShoppingCart, Package, ListChecks, ArrowRight, TrendingUp } from 'lucide-react';
import { format, subDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { AreaChartReport } from '@/components/charts/area-chart';
import { BarChartReport } from '@/components/charts/bar-chart';
import { PieChartReport } from '@/components/charts/pie-chart';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/utils';

const StatCard = ({ title, value, icon: Icon, description }: { title: string, value: string | number, icon: React.ElementType, description: string }) => (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            <Icon className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
            <div className="text-2xl font-bold">{value}</div>
            <p className="text-xs text-muted-foreground">{description}</p>
        </CardContent>
    </Card>
);

const statusTranslations: Record<OrderData['status'], string> = {
  pending: 'Pendiente',
  processing: 'Procesando',
  shipped: 'Despachado',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
};

const statusColors: { [key: string]: string } = {
  pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  processing: 'bg-blue-100 text-blue-800 border-blue-200',
  shipped: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  delivered: 'bg-green-100 text-green-800 border-green-200',
  cancelled: 'bg-red-100 text-red-800 border-red-200',
};


export default function ElabReportsPage() {
    const [orders, setOrders] = useState<(OrderData & { id: string })[]>([]);
    const [products, setProducts] = useState<(ProductData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            setLoading(true);
            const [ordersData, productsData] = await Promise.all([getOrders(), getProducts()]);
            setOrders(ordersData);
            setProducts(productsData);
            setLoading(false);
        }
        fetchData();
    }, []);

    const stats = useMemo(() => {
        const totalRevenue = orders.reduce((acc, order) => acc + (order.status !== 'cancelled' ? order.totalPrice : 0), 0);
        const totalOrders = orders.length;
        const totalProductsSold = orders.reduce((acc, order) => acc + (order.status !== 'cancelled' ? order.items.reduce((itemAcc, item) => itemAcc + item.quantity, 0) : 0), 0);
        const pendingOrders = orders.filter(o => o.status === 'pending').length;

        return { totalRevenue, totalOrders, totalProductsSold, pendingOrders };
    }, [orders]);
    
    const salesOverTime = useMemo(() => {
        const dataMap = new Map<string, { date: string; Pedidos: number; Ingresos: number }>();
        for (let i = 29; i >= 0; i--) {
            const date = subDays(new Date(), i);
            const formattedDate = format(date, 'dd MMM', { locale: es });
            dataMap.set(formattedDate, { date: formattedDate, Pedidos: 0, Ingresos: 0 });
        }
        orders.forEach(order => {
            if (order.createdAt && order.status !== 'cancelled') {
                const formattedDate = format(new Date(order.createdAt), 'dd MMM', { locale: es });
                if (dataMap.has(formattedDate)) {
                    const entry = dataMap.get(formattedDate)!;
                    entry.Pedidos += 1;
                    entry.Ingresos += order.totalPrice;
                }
            }
        });
        return Array.from(dataMap.values());
    }, [orders]);
    
    const topProducts = useMemo(() => {
        const productSales = new Map<string, { name: string; quantity: number }>();
        orders.forEach(order => {
            if (order.status !== 'cancelled') {
                order.items.forEach(item => {
                    const existing = productSales.get(item.id);
                    if (existing) {
                        existing.quantity += item.quantity;
                    } else {
                        productSales.set(item.id, { name: item.name, quantity: item.quantity });
                    }
                });
            }
        });
        return Array.from(productSales.values())
            .sort((a, b) => b.quantity - a.quantity)
            .slice(0, 5);
    }, [orders]);

    const orderStatusDistribution = useMemo(() => {
        const statusCounts = orders.reduce((acc, order) => {
            acc[order.status] = (acc[order.status] || 0) + 1;
            return acc;
        }, {} as Record<OrderData['status'], number>);
        
        return Object.entries(statusCounts).map(([name, value]) => ({
            name: statusTranslations[name as OrderData['status']],
            value,
        }));
    }, [orders]);
    
    const recentOrders = useMemo(() => {
        return orders.slice(0, 5);
    }, [orders]);
    

    if (loading) {
        return <ElabReportsLoading />;
    }

    return (
        <div className="w-full space-y-6">
            <header className="space-y-1">
                <h1 className="text-3xl font-bold tracking-tight">Informes de la Tienda e-lab</h1>
                <p className="text-muted-foreground">Análisis de ventas, productos y rendimiento general.</p>
            </header>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard title="Ingresos Totales" value={formatCurrency(stats.totalRevenue)} icon={DollarSign} description="Ingresos de pedidos no cancelados" />
                <StatCard title="Pedidos Totales" value={stats.totalOrders} icon={ShoppingCart} description="Incluye todos los estados" />
                <StatCard title="Productos Vendidos" value={stats.totalProductsSold} icon={Package} description="Unidades totales vendidas" />
                <StatCard title="Pedidos Pendientes" value={stats.pendingOrders} icon={ListChecks} description="Pedidos esperando procesamiento" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                <Card className="lg:col-span-3">
                    <CardHeader>
                        <CardTitle>Ventas en los Últimos 30 Días</CardTitle>
                    </CardHeader>
                    <CardContent>
                       <AreaChartReport data={salesOverTime} xDataKey="date" yDataKey1="Ingresos" yDataKey2="Pedidos" />
                    </CardContent>
                </Card>
                 <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Distribución de Estados de Pedidos</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <PieChartReport data={orderStatusDistribution} />
                    </CardContent>
                </Card>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                 <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Top 5 Productos Más Vendidos</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <BarChartReport data={topProducts} yDataKey="name" xDataKey="quantity" />
                    </CardContent>
                </Card>
                <Card className="lg:col-span-3">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Pedidos Recientes</CardTitle>
                            <CardDescription>Los últimos 5 pedidos realizados.</CardDescription>
                        </div>
                        <Button variant="link" asChild><Link href="/admin/elab/orders">Ver todos <ArrowRight className="ml-1 h-4 w-4"/></Link></Button>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Nº Pedido</TableHead>
                                    <TableHead>Fecha</TableHead>
                                    <TableHead>Cliente</TableHead>
                                    <TableHead>Estado</TableHead>
                                    <TableHead className="text-right">Total</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {recentOrders.map(order => (
                                    <TableRow key={order.id}>
                                        <TableCell className="font-medium">{order.orderNumber}</TableCell>
                                        <TableCell>{format(new Date(order.createdAt!), 'dd MMM, yyyy', {locale: es})}</TableCell>
                                        <TableCell>{order.userEmail}</TableCell>
                                        <TableCell><Badge variant="outline" className={statusColors[order.status]}>{statusTranslations[order.status]}</Badge></TableCell>
                                        <TableCell className="text-right font-medium">{formatCurrency(order.totalPrice)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
