
"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { getOrders, getProducts } from '@/lib/actions';
import type { OrderData, ProductData } from '@/lib/schema';
import ElabReportsLoading from './loading';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { DollarSign, ShoppingCart, Package, ListChecks, Users, TrendingUp } from 'lucide-react';
import { format, subDays, startOfMonth, endOfMonth, startOfYesterday, startOfToday, addDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { AreaChartReport } from '@/components/charts/area-chart';
import { PieChartReport } from '@/components/charts/pie-chart';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/utils';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import type { DateRange } from 'react-day-picker';

const StatCard = ({ title, value, icon: Icon, description }: { title: string, value: string | number, icon: React.ElementType, description?: string }) => (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            <Icon className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
            <div className="text-2xl font-bold">{value}</div>
            {description && <p className="text-xs text-muted-foreground">{description}</p>}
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

export default function ElabReportsPage() {
    const [allOrders, setAllOrders] = useState<(OrderData & { id: string })[]>([]);
    const [allProducts, setAllProducts] = useState<(ProductData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    
    const [dateRange, setDateRange] = useState<DateRange | undefined>({
        from: subDays(new Date(), 29),
        to: new Date(),
    });

    useEffect(() => {
        async function fetchData() {
            setLoading(true);
            const [ordersData, productsData] = await Promise.all([getOrders(), getProducts()]);
            setAllOrders(ordersData);
            setAllProducts(productsData);
            setLoading(false);
        }
        fetchData();
    }, []);
    
    const filteredOrders = useMemo(() => {
        if (!dateRange?.from) return allOrders;
        const fromDate = startOfToday(); // Default to today if 'from' is not set
        const toDate = dateRange.to ? endOfMonth(dateRange.to) : endOfMonth(new Date());

        return allOrders.filter(order => {
            const orderDate = new Date(order.createdAt!);
            return orderDate >= (dateRange.from || fromDate) && orderDate <= toDate;
        });
    }, [allOrders, dateRange]);


    const stats = useMemo(() => {
        const validOrders = filteredOrders.filter(o => o.status !== 'cancelled');
        const totalRevenue = validOrders.reduce((acc, order) => acc + order.totalPrice, 0);
        const totalOrders = filteredOrders.length;
        const totalProductsSold = validOrders.reduce((acc, order) => acc + order.items.reduce((itemAcc, item) => itemAcc + item.quantity, 0), 0);
        const uniqueCustomers = new Set(validOrders.map(o => o.userEmail)).size;
        const avgOrderValue = totalOrders > 0 ? totalRevenue / validOrders.length : 0;
        const inventoryValue = allProducts.reduce((acc, p) => acc + (p.price * p.stock), 0);

        return { totalRevenue, totalOrders, totalProductsSold, uniqueCustomers, avgOrderValue, inventoryValue };
    }, [filteredOrders, allProducts]);
    
    const salesOverTime = useMemo(() => {
        if (!dateRange?.from) return [];
        const dataMap = new Map<string, { date: string; Pedidos: number; Ingresos: number }>();
        
        let currentDate = dateRange.from;
        while (currentDate <= (dateRange.to || dateRange.from)) {
            const formattedDate = format(currentDate, 'dd MMM', { locale: es });
            dataMap.set(formattedDate, { date: formattedDate, Pedidos: 0, Ingresos: 0 });
            currentDate = addDays(currentDate, 1);
        }

        filteredOrders.forEach(order => {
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
    }, [filteredOrders, dateRange]);
    
    const topProducts = useMemo(() => {
        const productSales = new Map<string, { name: string; unitsSold: number; orders: number; revenue: number }>();
        filteredOrders.forEach(order => {
            if (order.status !== 'cancelled') {
                order.items.forEach(item => {
                    const existing = productSales.get(item.id);
                    if (existing) {
                        existing.unitsSold += item.quantity;
                        existing.revenue += item.price * item.quantity;
                        existing.orders += 1;
                    } else {
                        productSales.set(item.id, { name: item.name, unitsSold: item.quantity, revenue: item.price * item.quantity, orders: 1 });
                    }
                });
            }
        });
        return Array.from(productSales.values())
            .sort((a, b) => b.unitsSold - a.unitsSold)
            .slice(0, 10);
    }, [filteredOrders]);

    const topCustomers = useMemo(() => {
        const customerData = new Map<string, { email: string; orders: number; totalSpent: number }>();
        filteredOrders.forEach(order => {
            if (order.status !== 'cancelled') {
                const existing = customerData.get(order.userEmail);
                if (existing) {
                    existing.orders += 1;
                    existing.totalSpent += order.totalPrice;
                } else {
                    customerData.set(order.userEmail, { email: order.userEmail, orders: 1, totalSpent: order.totalPrice });
                }
            }
        });
        return Array.from(customerData.values())
            .sort((a,b) => b.totalSpent - a.totalSpent)
            .slice(0, 10);
    }, [filteredOrders]);
    

    if (loading) {
        return <ElabReportsLoading />;
    }

    return (
        <div className="w-full space-y-6">
            <header className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <div className="space-y-1">
                    <h1 className="text-3xl font-bold tracking-tight">Informes de la Tienda e-lab</h1>
                    <p className="text-muted-foreground">Análisis de ventas, productos y rendimiento general.</p>
                </div>
                <DateRangePicker date={dateRange} setDate={setDateRange} />
            </header>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard title="Ingresos Totales" value={formatCurrency(stats.totalRevenue)} icon={DollarSign} />
                <StatCard title="Pedidos Totales" value={stats.totalOrders} icon={ShoppingCart} />
                <StatCard title="Clientes Únicos" value={stats.uniqueCustomers} icon={Users} />
                <StatCard title="Valor Promedio (AOV)" value={formatCurrency(stats.avgOrderValue)} icon={TrendingUp} />
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Ventas en el Periodo Seleccionado</CardTitle>
                </CardHeader>
                <CardContent>
                    <AreaChartReport data={salesOverTime} xDataKey="date" yDataKey1="Ingresos" yDataKey2="Pedidos" />
                </CardContent>
            </Card>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                 <Card>
                    <CardHeader>
                        <CardTitle>Top 10 Productos Más Vendidos</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader><TableRow><TableHead>Producto</TableHead><TableHead className="text-center">Unidades</TableHead><TableHead className="text-center">Pedidos</TableHead><TableHead className="text-right">Ingresos</TableHead></TableRow></TableHeader>
                            <TableBody>
                                {topProducts.map(p => (
                                    <TableRow key={p.name}>
                                        <TableCell className="font-medium">{p.name}</TableCell>
                                        <TableCell className="text-center">{p.unitsSold}</TableCell>
                                        <TableCell className="text-center">{p.orders}</TableCell>
                                        <TableCell className="text-right">{formatCurrency(p.revenue)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Top 10 Clientes</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader><TableRow><TableHead>Cliente</TableHead><TableHead className="text-center">Pedidos</TableHead><TableHead className="text-right">Gasto Total</TableHead></TableRow></TableHeader>
                            <TableBody>
                                {topCustomers.map(c => (
                                    <TableRow key={c.email}>
                                        <TableCell className="font-medium truncate">{c.email}</TableCell>
                                        <TableCell className="text-center">{c.orders}</TableCell>
                                        <TableCell className="text-right">{formatCurrency(c.totalSpent)}</TableCell>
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
