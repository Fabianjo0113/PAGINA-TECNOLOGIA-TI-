
"use client";

import { useEffect, useMemo, useState } from 'react';
import { useInventory } from '@/contexts/inventory-context';
import type { InventarioEquipoData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { PageHeader } from '@/components/page-header';
import { Package, Boxes, AlertTriangle, DollarSign, Search } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { useElabInventory } from '@/hooks/use-elab-inventory';
import { Input } from '@/components/ui/input';

const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))"];
const LOW_STOCK_THRESHOLD = 5;

const StatCard = ({ title, value, icon: Icon, description }: { title: string; value: string | number; icon: React.ElementType; description: string; }) => (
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

export default function InventarioDashboardPage() {
    const { products: inventoryProducts, loading: inventoryLoading } = useInventory();
    const { products: elabProducts, orders, loading: elabLoading } = useElabInventory();
    const [searchTerm, setSearchTerm] = useState('');

    const filteredInventory = useMemo(() => {
        if (!searchTerm) return inventoryProducts;
        const lowercasedTerm = searchTerm.toLowerCase();
        return inventoryProducts.filter(p =>
            Object.values(p).some(val =>
                String(val).toLowerCase().includes(lowercasedTerm)
            )
        );
    }, [inventoryProducts, searchTerm]);

    const stats = useMemo(() => {
        const totalStockValue = filteredInventory.reduce((sum, p) => sum + ((p.stock || 0) * (p.precioCompra || 0)), 0);
        const lowStockCount = filteredInventory.filter(p => (p.stock || 0) > 0 && (p.stock || 0) <= LOW_STOCK_THRESHOLD).length;
        const totalElabOrders = orders.length;
        const pendingElabOrders = orders.filter(o => o.status === 'pending').length;
        return { totalStockValue, lowStockCount, totalElabOrders, pendingElabOrders, totalActivos: filteredInventory.length };
    }, [filteredInventory, orders]);

    const stockByBrand = useMemo(() => {
        const brandMap: { [key: string]: number } = {};
        filteredInventory.forEach(p => {
            const brand = p.marca || 'Sin Marca';
            brandMap[brand] = (brandMap[brand] || 0) + 1;
        });
        return Object.entries(brandMap).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value).slice(0, 5);
    }, [filteredInventory]);
    
    const stockByArea = useMemo(() => {
        const areaMap: { [key: string]: number } = {};
        filteredInventory.forEach(p => {
            const area = p.area || 'Sin Área';
            areaMap[area] = (areaMap[area] || 0) + 1;
        });
        return Object.entries(areaMap).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value).slice(0, 10);
    }, [filteredInventory]);

    const topSoldProducts = useMemo(() => {
        const productCount: { [key: string]: number } = {};
        orders.forEach(order => {
            order.items.forEach(item => {
                productCount[item.name] = (productCount[item.name] || 0) + item.quantity;
            });
        });
        return Object.entries(productCount)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 5);
    }, [orders]);
    
    if (inventoryLoading || elabLoading) {
        return (
            <div className="space-y-6">
                <Skeleton className="h-10 w-1/3" />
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
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <PageHeader title="Dashboard de Inventario" description="Resumen del estado del inventario de repuestos y la tienda e-lab." />
            
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                    placeholder="Filtrar dashboard por palabra clave..."
                    className="pl-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard title="Total Activos Filtrados" value={stats.totalActivos} icon={Package} description={`${inventoryProducts.length} activos en total.`} />
                <StatCard title="Productos con Bajo Stock" value={stats.lowStockCount} icon={AlertTriangle} description={`Con ${LOW_STOCK_THRESHOLD} o menos unidades.`} />
                <StatCard title="Total Pedidos e-lab" value={stats.totalElabOrders} icon={Package} description="Pedidos realizados en la tienda." />
                <StatCard title="Pedidos e-lab Pendientes" value={stats.pendingElabOrders} icon={Boxes} description="Pedidos que requieren procesamiento." />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                 <Card className="lg:col-span-1">
                    <CardHeader>
                        <CardTitle>Equipos por Marca</CardTitle>
                    </CardHeader>
                    <CardContent className="h-[300px]">
                         <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={stockByBrand} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                                    {stockByBrand.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(value) => `${value} equipos`} />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
                <Card className="lg:col-span-1">
                    <CardHeader>
                        <CardTitle>Equipos por Área</CardTitle>
                    </CardHeader>
                    <CardContent className="h-[300px]">
                         <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={stockByArea} layout="vertical" margin={{ left: 100 }}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis type="number" fontSize={12} />
                                <YAxis type="category" dataKey="name" fontSize={10} width={100} />
                                <Tooltip />
                                <Bar dataKey="value" name="Equipos" fill="hsl(var(--chart-2))" />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
                 <Card className="lg:col-span-1">
                    <CardHeader>
                        <CardTitle>Top 5 Productos Vendidos (e-lab)</CardTitle>
                    </CardHeader>
                    <CardContent className="h-[300px]">
                         <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={topSoldProducts} layout="vertical" margin={{ left: 100 }}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis type="number" fontSize={12} />
                                <YAxis type="category" dataKey="name" fontSize={10} width={100} />
                                <Tooltip />
                                <Bar dataKey="value" name="Unidades Vendidas" fill="hsl(var(--chart-3))" />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
