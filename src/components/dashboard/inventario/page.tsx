
"use client";

import { useEffect, useMemo, useState } from 'react';
import { useInventoryStore } from '@/store/inventory-store';
import type { InventarioEquipoData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { PageHeader } from '@/components/page-header';
import { Package, Boxes, AlertTriangle, DollarSign, Search, Map } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { useElabInventory } from '@/hooks/use-elab-inventory';
import { Input } from '@/components/ui/input';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { InventoryProvider } from '@/contexts/inventory-context';

// Fix for default icon issue with webpack
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';

if (typeof window !== 'undefined') {
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
        iconRetinaUrl: iconRetinaUrl.src,
        iconUrl: iconUrl.src,
        shadowUrl: shadowUrl.src,
    });
}


const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))"];
const LOW_STOCK_THRESHOLD = 5;

// Approximate coordinates for main offices
const sedeCoordinates: { [key: string]: [number, number] } = {
  "MAGANGUE": [9.242, -74.754],
  "HATILLO DE LOBA": [8.948, -74.079],
  "REGIDOR": [8.658, -73.824],
  "CARTAGENA": [10.3910, -75.4794],
  "BARRANQUILLA": [10.9639, -74.7964],
  "SANTA MARTA": [11.2408, -74.1990],
  "EL CARMEN DE BOLIVAR": [9.7167, -75.1167],
  "SINCELEJO": [9.3047, -75.3978],
  "MONTERIA": [8.7479, -75.8814],
};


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

export default function InventarioDashboardPageComponent() {
    const { products: inventoryProducts, loading: inventoryLoading } = useInventoryStore();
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

    const equipmentByLocation = useMemo(() => {
        const locationMap: { [key: string]: { count: number; coords?: [number, number] } } = {};
        filteredInventory.forEach(p => {
            const location = p.ubicacion || 'Sin Ubicación';
            if (!locationMap[location]) {
                locationMap[location] = { count: 0, coords: sedeCoordinates[location.toUpperCase()] };
            }
            locationMap[location].count++;
        });
        return Object.entries(locationMap)
            .map(([name, data]) => ({ name, count: data.count, position: data.coords }))
            .filter(item => item.position); // Only include locations with coordinates
    }, [filteredInventory]);
    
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

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Map className="text-primary"/> Distribución Geográfica de Activos</CardTitle>
                </CardHeader>
                <CardContent className="h-[400px] w-full p-0">
                    <MapContainer center={[9.7, -74.8]} zoom={8} style={{ height: '100%', width: '100%', borderRadius: 'var(--radius)' }}>
                        <TileLayer
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            attribution='&copy; OpenStreetMap contributors'
                        />
                        {equipmentByLocation.map(loc => (
                            <Marker key={loc.name} position={loc.position!}>
                                <Popup>
                                    <b>{loc.name}</b><br />
                                    Equipos: {loc.count}
                                </Popup>
                            </Marker>
                        ))}
                    </MapContainer>
                </CardContent>
            </Card>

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
