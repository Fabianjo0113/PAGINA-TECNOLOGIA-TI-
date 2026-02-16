
"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { getOrders } from '@/lib/actions/elab-orders';
import { getProducts } from '@/lib/actions/elab-products';
import type { OrderData, ProductData } from '@/lib/schema';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from 'recharts';
import { format, subDays, startOfDay, endOfDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { formatCurrency } from '@/lib/utils';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import type { DateRange } from 'react-day-picker';
import { DollarSign, ShoppingCart, Users, Package, Download, Search, Loader2 } from 'lucide-react';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import Papa from 'papaparse';
import { useToast } from '@/hooks/use-toast';
import { AppShell } from '@/components/app-shell';

const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * (Math.PI / 180));
  const y = cy + radius * Math.sin(-midAngle * (Math.PI / 180));

  if (percent < 0.05) return null;

  return (
    <text x={x} y={y} fill="white" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" className="text-[10px] font-bold">
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};


function SalesReportsLoading() {
    return (
        <div className="space-y-6">
             <div className="flex justify-between items-center">
                <Skeleton className="h-20 w-1/3" />
                <Skeleton className="h-10 w-64" />
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Skeleton className="h-28" />
                <Skeleton className="h-28" />
                <Skeleton className="h-28" />
                <Skeleton className="h-28" />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
                <Skeleton className="h-80" />
                <Skeleton className="h-80" />
            </div>
            <Skeleton className="h-96" />
        </div>
    )
}

function ElabReportsPageComponent() {
    const [orders, setOrders] = useState<(OrderData & { id: string })[]>([]);
    const [products, setProducts] = useState<(ProductData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [dateRange, setDateRange] = useState<DateRange | undefined>({
        from: subDays(new Date(), 29),
        to: new Date(),
    });
    const [statusFilter, setStatusFilter] = useState('all');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');
    const { toast } = useToast();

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
    
    const productCategories = useMemo(() => {
        const categories = new Set(products.map(p => p.category).filter(Boolean));
        return ['all', ...Array.from(categories)];
    }, [products]);

    const filteredOrders = useMemo(() => {
        return orders.filter(order => {
            const orderDate = new Date(order.createdAt!);
            const from = dateRange?.from ? startOfDay(dateRange.from) : null;
            const to = dateRange?.to ? endOfDay(dateRange.to) : from ? endOfDay(from) : null;

            const inDateRange = from && to ? orderDate >= from && orderDate <= to : true;
            const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
            const matchesSearch = searchTerm === '' || order.userEmail.toLowerCase().includes(searchTerm.toLowerCase());
            
            const matchesCategory = categoryFilter === 'all' || order.items.some(item => {
                const product = products.find(p => p.id === item.id);
                return product?.category === categoryFilter;
            });
            
            return inDateRange && matchesStatus && matchesSearch && matchesCategory;
        });
    }, [orders, products, dateRange, statusFilter, categoryFilter, searchTerm]);


    const { totalRevenue, totalOrders, avgOrderValue, totalProductsSold } = useMemo(() => {
        const stats = filteredOrders.reduce((acc, order) => {
            if (order.status !== 'cancelled') {
                acc.totalRevenue += order.totalPrice;
                acc.totalOrders += 1;
                acc.totalProductsSold += order.items.reduce((sum, item) => sum + item.quantity, 0);
            }
            return acc;
        }, { totalRevenue: 0, totalOrders: 0, totalProductsSold: 0 });

        return { ...stats, avgOrderValue: stats.totalOrders > 0 ? stats.totalRevenue / stats.totalOrders : 0 };
    }, [filteredOrders]);

     const salesOverTime = useMemo(() => {
        const salesMap = new Map<string, number>();
        filteredOrders.forEach(order => {
            if (order.status !== 'cancelled') {
                const date = format(new Date(order.createdAt!), 'yyyy-MM-dd');
                salesMap.set(date, (salesMap.get(date) || 0) + order.totalPrice);
            }
        });
        return Array.from(salesMap.entries()).map(([date, total]) => ({ date, total })).sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }, [filteredOrders]);
    
    const topProducts = useMemo(() => {
        const productMap = new Map<string, { name: string; quantity: number }>();
        filteredOrders.forEach(order => {
            if (order.status !== 'cancelled') {
                order.items.forEach(item => {
                    const existing = productMap.get(item.id);
                    if (existing) {
                        existing.quantity += item.quantity;
                    } else {
                        productMap.set(item.id, { name: item.name, quantity: item.quantity });
                    }
                });
            }
        });
        return Array.from(productMap.values()).sort((a, b) => b.quantity - a.quantity).slice(0, 5);
    }, [filteredOrders]);

     const salesByCategory = useMemo(() => {
        const categoryMap = new Map<string, number>();
        filteredOrders.forEach(order => {
           if (order.status !== 'cancelled' && Array.isArray(order.items)) {
                order.items.forEach(item => {
                    const product = products.find(p => p.id === item.id);
                    const category = product?.category || 'General';
                    categoryMap.set(category, (categoryMap.get(category) || 0) + (item.price * item.quantity));
                });
            }
        });
        return Array.from(categoryMap.entries()).map(([name, value]) => ({ name, value }));
    }, [filteredOrders, products]);
    
    const handleExport = () => {
        if(filteredOrders.length === 0){
            toast({ title: "Sin Datos", description: "No hay datos para exportar con los filtros actuales.", variant: "default" });
            return;
        }

        const dataToExport = filteredOrders.map(order => ({
            "N° Pedido": order.orderNumber,
            "Cliente": order.userEmail,
            "Documento": order.shippingAddress.cedula,
            "Fecha": format(new Date(order.createdAt!), 'yyyy-MM-dd HH:mm'),
            "Total": order.totalPrice,
            "Estado": order.status,
            "Items": order.items.map(i => `${i.quantity}x ${i.name}`).join(' | '),
            "Dirección": `${order.shippingAddress.address}, ${order.shippingAddress.city}, ${order.shippingAddress.department}`,
        }));

        const csv = Papa.unparse(dataToExport);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute("href", url);
            link.setAttribute("download", `informe_ventas_${format(new Date(), 'yyyy-MM-dd')}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };


    if (loading) {
        return <SalesReportsLoading />;
    }

    return (
    <div className="w-full space-y-6">
        <header className="relative">
            <PageHeader 
                title="Informes de Ventas"
                description="Analiza el rendimiento y las tendencias de la tienda e-lab."
            />
            <div className="absolute top-1/2 right-6 -translate-y-1/2">
                <Button onClick={handleExport} variant="outline">
                    <Download className="mr-2 h-4 w-4" /> Exportar a CSV
                </Button>
            </div>
        </header>
        <Card>
            <CardHeader>
                <div className="flex flex-wrap items-center gap-4">
                    <DateRangePicker date={dateRange} setDate={setDateRange} />
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="w-[180px]"><SelectValue placeholder="Filtrar por estado..." /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Todos los Estados</SelectItem>
                            <SelectItem value="pending">Pendiente</SelectItem>
                            <SelectItem value="processing">Procesando</SelectItem>
                            <SelectItem value="shipped">Enviado</SelectItem>
                            <SelectItem value="delivered">Entregado</SelectItem>
                            <SelectItem value="cancelled">Cancelado</SelectItem>
                        </SelectContent>
                    </Select>
                     <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                        <SelectTrigger className="w-[180px]"><SelectValue placeholder="Filtrar por categoría..." /></SelectTrigger>
                        <SelectContent>
                            {productCategories.map(cat => (
                                <SelectItem key={cat} value={cat}>{cat === 'all' ? 'Todas las Categorías' : cat}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                     <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input 
                            placeholder="Buscar por cliente..."
                            className="pl-8 w-full sm:w-[200px]"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>
            </CardHeader>
        </Card>
        
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Ingresos Totales</CardTitle><DollarSign className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{formatCurrency(totalRevenue)}</div></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Total de Pedidos</CardTitle><ShoppingCart className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{totalOrders}</div></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Valor Promedio</CardTitle><Users className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{formatCurrency(avgOrderValue)}</div></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Productos Vendidos</CardTitle><Package className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{totalProductsSold}</div></CardContent></Card>
        </div>

        <Card>
            <CardHeader><CardTitle>Ventas a lo largo del tiempo</CardTitle></CardHeader>
            <CardContent className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={salesOverTime} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                        <defs><linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/><stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/></linearGradient></defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false}/>
                        <XAxis dataKey="date" tickFormatter={(str) => format(new Date(str), "dd MMM", {locale: es})} style={{fontSize: 12}} />
                        <YAxis tickFormatter={(val) => `$${(val/1000).toLocaleString()}k`} style={{fontSize: 12}} />
                        <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }} formatter={(value: number) => formatCurrency(value)} />
                        <Area type="monotone" dataKey="total" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorTotal)" name="Ingresos"/>
                    </AreaChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
            <Card className="lg:col-span-4">
                <CardHeader><CardTitle>Productos Más Vendidos</CardTitle></CardHeader>
                <CardContent className="h-[300px]">
                     <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={topProducts} layout="vertical" margin={{ left: 10, right: 10 }}>
                             <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                             <XAxis type="number" hide />
                             <YAxis dataKey="name" type="category" width={150} style={{fontSize: 12}} stroke="hsl(var(--muted-foreground))" />
                             <Tooltip cursor={{fill: 'hsl(var(--muted))'}} contentStyle={{ backgroundColor: 'hsl(var(--background))' }} formatter={(value: number) => [value, 'Cantidad']} />
                             <Bar dataKey="quantity" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} name="Unidades"/>
                        </BarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
            <Card className="lg:col-span-3">
                 <CardHeader><CardTitle>Ventas por Categoría</CardTitle></CardHeader>
                <CardContent className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                           <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--background))' }} formatter={(value: number) => formatCurrency(value)} />
                           <Pie data={salesByCategory} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} labelLine={false} label={renderCustomizedLabel}>
                                {salesByCategory.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                            </Pie>
                        </PieChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
        </div>
        
    </div>
  );
}


export default function ElabReportsPage() {
    return (
        <AppShell>
            <ElabReportsPageComponent />
        </AppShell>
    );
}

    