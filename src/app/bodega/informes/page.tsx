
"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { getBodegaMovements, getBodegaItems } from '@/lib/actions/bodega';
import type { StockMovementData, BodegaItemData } from '@/lib/schema';
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { format, subDays, startOfDay, endOfDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { formatCurrency } from '@/lib/utils';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import type { DateRange } from 'react-day-picker';
import { DollarSign, ArrowUp, ArrowDown, Package, Loader2 } from 'lucide-react';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';

const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

const StatCard = ({ title, value, icon: Icon }: { title: string; value: string | number; icon: React.ElementType }) => (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            <Icon className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
            <div className="text-2xl font-bold">{value}</div>
        </CardContent>
    </Card>
);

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

function BodegaReportsPageComponent() {
    const [movements, setMovements] = useState<(StockMovementData & { id: string })[]>([]);
    const [items, setItems] = useState<(BodegaItemData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [dateRange, setDateRange] = useState<DateRange | undefined>({
        from: subDays(new Date(), 29),
        to: new Date(),
    });

    useEffect(() => {
        async function fetchData() {
            setLoading(true);
            const [movementsData, itemsData] = await Promise.all([
                getBodegaMovements(),
                getBodegaItems({ isAdmin: true })
            ]);
            setMovements(movementsData);
            setItems(itemsData);
            setLoading(false);
        }
        fetchData();
    }, []);

    const filteredMovements = useMemo(() => {
        return movements.filter(mov => {
            const movDate = new Date(mov.date);
            const from = dateRange?.from ? startOfDay(dateRange.from) : null;
            const to = dateRange?.to ? endOfDay(dateRange.to) : from ? endOfDay(from) : null;
            return from && to ? movDate >= from && movDate <= to : true;
        });
    }, [movements, dateRange]);

    const stats = useMemo(() => {
        const salidas = filteredMovements.filter(m => m.type === 'out');
        const totalValorSalidas = salidas.reduce((acc, mov) => acc + (mov.valorTotal || 0), 0);
        const totalItemsSalida = salidas.reduce((acc, mov) => acc + mov.quantity, 0);
        
        const entradas = filteredMovements.filter(m => m.type === 'in');
        const totalValorEntradas = entradas.reduce((acc, mov) => acc + ((mov.precioCompra || 0) * mov.quantity), 0);
        const totalItemsEntrada = entradas.reduce((acc, mov) => acc + mov.quantity, 0);

        return { totalValorSalidas, totalItemsSalida, totalValorEntradas, totalItemsEntrada };
    }, [filteredMovements]);
    
    const valorPorCategoria = useMemo(() => {
        const categoryMap = new Map<string, number>();
        filteredMovements.forEach(mov => {
            if (mov.type === 'out') {
                const item = items.find(i => i.id === mov.productId);
                if (item) {
                    const category = item.categoria || 'Sin Categoría';
                    categoryMap.set(category, (categoryMap.get(category) || 0) + (mov.valorTotal || 0));
                }
            }
        });
        return Array.from(categoryMap.entries()).map(([name, value]) => ({ name, value }));
    }, [filteredMovements, items]);

    const valorPorBodega = useMemo(() => {
        const bodegaMap = new Map<string, number>();
        filteredMovements.forEach(mov => {
            if (mov.type === 'out' && mov.bodegaId) {
                bodegaMap.set(mov.bodegaId, (bodegaMap.get(mov.bodegaId) || 0) + (mov.valorTotal || 0));
            }
        });
        return Array.from(bodegaMap.entries())
            .map(([name, value]) => ({ name, value }))
            .sort((a,b) => b.value - a.value);
    }, [filteredMovements]);

    if (loading) {
        return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    return (
        <div className="w-full space-y-6">
            <PageHeader title="Informes de Bodega Administrativa" description="Analiza las entradas, salidas y costos asociados al inventario." />
            
            <Card>
                <CardHeader>
                    <DateRangePicker date={dateRange} setDate={setDateRange} />
                </CardHeader>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="Valor Total Salidas" value={formatCurrency(stats.totalValorSalidas)} icon={DollarSign} />
                <StatCard title="Items Despachados" value={stats.totalItemsSalida} icon={ArrowDown} />
                <StatCard title="Valor Total Entradas" value={formatCurrency(stats.totalValorEntradas)} icon={DollarSign} />
                <StatCard title="Items Recibidos" value={stats.totalItemsEntrada} icon={ArrowUp} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                    <CardHeader><CardTitle>Costo por Categoría (Salidas)</CardTitle></CardHeader>
                    <CardContent className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={valorPorCategoria} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} labelLine={false} label={renderCustomizedLabel}>
                                    {valorPorCategoria.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                                </Pie>
                                <Tooltip formatter={(value: number) => formatCurrency(value)} />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader><CardTitle>Costo por Bodega/Regional (Salidas)</CardTitle></CardHeader>
                    <CardContent className="h-[300px]">
                         <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={valorPorBodega} layout="vertical" margin={{ left: 20, right: 20 }}>
                                <CartesianGrid strokeDasharray="3 3" horizontal={false}/>
                                <XAxis type="number" tickFormatter={(value) => `${formatCurrency(Number(value) / 1000)}k`} fontSize={10}/>
                                <YAxis dataKey="name" type="category" width={80} fontSize={10} />
                                <Tooltip formatter={(value: number) => formatCurrency(value)} />
                                <Bar dataKey="value" name="Valor Salidas" fill="hsl(var(--chart-2))" radius={[0, 4, 4, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

export default function BodegaReportsPage() {
    return (
        <AppShell>
            <BodegaReportsPageComponent />
        </AppShell>
    );
}
