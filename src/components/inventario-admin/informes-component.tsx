
"use client";

import { useInventory } from "@/contexts/inventory-context";
import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Boxes, Package, ArrowUpCircle, ArrowDownCircle, Loader2, AlertTriangle, DollarSign, Wrench } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { PieChart, Pie, Cell } from 'recharts';
import { formatCurrency } from "@/lib/utils";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/page-header";
import Link from "next/link";
import { useElabInventory } from "@/hooks/use-elab-inventory";


const LOW_STOCK_THRESHOLD = 5;

const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * (Math.PI / 180));
    const y = cy + radius * Math.sin(-midAngle * (Math.PI / 180));
    if (percent < 0.05) return null;
    return (
        <text x={x} y={y} fill="white" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" className="text-xs font-bold">
            {`(${(percent * 100).toFixed(0)}%)`}
        </text>
    );
};

export default function InventoryReportsComponent() {
  const { products, movements, loading } = useInventory();
  const { orders, loading: elabLoading } = useElabInventory();

  const stats = useMemo(() => {
    const totalProducts = products.length;
    const totalStockUnits = products.reduce((sum, p) => sum + (p.stock || 0), 0);
    const totalStockValue = products.reduce((sum, p) => sum + ((p.stock || 0) * (p.precioCompra || 0)), 0);
    const totalMovementsIn = movements.filter(m => m.type === 'in').length;
    const totalMovementsOut = movements.filter(m => m.type === 'out').length;

    return { totalProducts, totalStockUnits, totalStockValue, totalMovementsIn, totalMovementsOut };
  }, [products, movements]);

  const stockByCategory = useMemo(() => {
    const categoryMap: { [key: string]: number } = {};
    products.forEach(p => {
        const category = p.categoria || 'Sin Categoría';
        categoryMap[category] = (categoryMap[category] || 0) + (p.stock || 0);
    });
    return Object.entries(categoryMap).map(([name, value]) => ({ name, value }));
  }, [products]);
  
  const topStockProducts = useMemo(() => {
    return [...products]
        .sort((a,b) => (b.stock || 0) - (a.stock || 0))
        .slice(0, 5)
        .map(p => ({ name: p.nombre, value: p.stock || 0 }));
  }, [products]);

  const lowStockProducts = useMemo(() => {
    return products.filter(p => (p.stock || 0) <= LOW_STOCK_THRESHOLD && (p.stock || 0) > 0);
  }, [products]);
  
  const recentMovements = useMemo(() => {
      return [...movements]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 10)
        .map(mov => ({
            ...mov,
            productName: products.find(p => p.id === mov.productId)?.nombre || 'Desconocido'
        }));
  }, [movements, products]);

  const replacementList = useMemo(() => {
      return products.filter(p => p.estado === 'En Falla' || p.estado === 'Baja');
  }, [products]);

  if (loading || elabLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-16 w-16 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
        <PageHeader 
            title="Informes de Inventario"
            description="Análisis detallado del estado y movimientos de tu inventario de repuestos."
        />
        
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            <StatCard title="Productos Únicos" value={stats.totalProducts} icon={Package} />
            <StatCard title="Unidades Totales" value={stats.totalStockUnits} icon={Boxes} />
            <StatCard title="Valor del Inventario" value={formatCurrency(stats.totalStockValue)} icon={DollarSign} />
            <StatCard title="Total Entradas" value={stats.totalMovementsIn} icon={ArrowUpCircle} />
            <StatCard title="Total Salidas" value={stats.totalMovementsOut} icon={ArrowDownCircle} />
        </div>
        
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-red-600"><Wrench /> Equipos para Reposición</CardTitle>
                <CardDescription>Equipos marcados "En Falla" o "Baja" que necesitan ser reemplazados.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="table-responsive">
                    <Table>
                        <TableHeader><TableRow><TableHead>Equipo</TableHead><TableHead>Usuario Asignado</TableHead><TableHead>Ubicación</TableHead><TableHead className="text-right">Estado</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {replacementList.length > 0 ? replacementList.map(p => (
                                <TableRow key={p.id}>
                                    <TableCell className="font-medium">
                                        <Link href={`/inventario/${p.id}`} className="hover:underline">{p.nombreEquipo || p.nombre}</Link>
                                    </TableCell>
                                    <TableCell>{p.usuarioAsignado}</TableCell>
                                    <TableCell>{p.ubicacion}</TableCell>
                                    <TableCell className="text-right"><Badge variant="destructive">{p.estado}</Badge></TableCell>
                                </TableRow>
                            )) : <TableRow><TableCell colSpan={4} className="text-center h-24">No hay equipos que requieran reposición.</TableCell></TableRow>}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-1">
                <CardHeader><CardTitle className="text-base">Stock por Categoría</CardTitle></CardHeader>
                <CardContent>
                    {stockByCategory.length > 0 ? (
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie data={stockByCategory} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} labelLine={false} label={renderCustomizedLabel}>
                                    {stockByCategory.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    ) : <p className="text-center text-muted-foreground py-10">No hay datos de categorías.</p>}
                </CardContent>
            </Card>
            <Card className="lg:col-span-2">
                <CardHeader><CardTitle className="text-base">Top 5 Productos con más Stock</CardTitle></CardHeader>
                <CardContent>
                    {topStockProducts.length > 0 ? (
                         <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={topStockProducts} layout="vertical" margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                                <XAxis type="number" fontSize={11}/>
                                <YAxis dataKey="name" type="category" fontSize={11} width={80} tick={{ textAnchor: 'end' }}/>
                                <Tooltip />
                                <Bar dataKey="value" name="Unidades" barSize={25}>
                                     {topStockProducts.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    ) : <p className="text-center text-muted-foreground py-10">No hay productos en stock.</p>}
                </CardContent>
            </Card>
        </div>

         <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-yellow-600"><AlertTriangle />Productos con Bajo Stock</CardTitle>
                    <CardDescription>Productos con {LOW_STOCK_THRESHOLD} o menos unidades.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="table-responsive">
                        <Table>
                            <TableHeader><TableRow><TableHead>Producto</TableHead><TableHead className="text-right">Stock Actual</TableHead></TableRow></TableHeader>
                            <TableBody>
                                {lowStockProducts.length > 0 ? lowStockProducts.map(p => (
                                    <TableRow key={p.id}><TableCell className="font-medium">{p.nombre}</TableCell><TableCell className="text-right font-bold">{p.stock}</TableCell></TableRow>
                                )) : <TableRow><TableCell colSpan={2} className="text-center h-24">¡Todo bien! No hay productos con bajo stock.</TableCell></TableRow>}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
             <Card>
                <CardHeader><CardTitle>Últimos Movimientos</CardTitle><CardDescription>Las 10 transacciones más recientes.</CardDescription></CardHeader>
                <CardContent>
                   <div className="table-responsive">
                       <Table>
                            <TableHeader><TableRow><TableHead>Fecha</TableHead><TableHead>Producto</TableHead><TableHead className="text-right">Cantidad</TableHead></TableRow></TableHeader>
                            <TableBody>
                                {recentMovements.length > 0 ? recentMovements.map(mov => (
                                    <TableRow key={mov.id}>
                                        <TableCell className="text-xs">{format(new Date(mov.date), "dd/MM/yy HH:mm")}</TableCell>
                                        <TableCell className="font-medium">{mov.productName}</TableCell>
                                        <TableCell className="text-right">
                                            <Badge variant={mov.type === 'in' ? "secondary" : "destructive"} className={mov.type === 'in' ? "text-green-600 bg-green-100" : "text-red-600 bg-red-100"}>
                                                {mov.type === 'in' ? '+' : '-'}{mov.quantity}
                                            </Badge>
                                        </TableCell>
                                    </TableRow>
                                )) : <TableRow><TableCell colSpan={3} className="text-center h-24">No hay movimientos registrados.</TableCell></TableRow>}
                            </TableBody>
                        </Table>
                   </div>
                </CardContent>
            </Card>
        </div>
    </div>
  );
}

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
