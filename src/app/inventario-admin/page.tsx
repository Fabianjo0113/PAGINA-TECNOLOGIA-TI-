
"use client";

import { useMemo } from "react";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis } from "recharts"
import { Boxes, Package, ArrowUpCircle, ArrowDownCircle, Loader2 } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import { useInventory, InventoryProvider } from "@/contexts/inventory-context"
import { AppShell } from "@/components/app-shell";

function DashboardContent() {
  const { products, movements, loading } = useInventory();

  const totalProducts = products.length;
  const totalStock = useMemo(() => products.reduce((sum, p) => sum + (p.stock || 0), 0), [products]);
  
  const totalIn = useMemo(() => movements.filter(m => m.type === 'in').reduce((sum, m) => sum + m.quantity, 0), [movements]);
  const totalOut = useMemo(() => movements.filter(m => m.type === 'out').reduce((sum, m) => sum + m.quantity, 0), [movements]);

  const chartData = useMemo(() => {
    return products
      .filter(p => (p.stock || 0) > 0)
      .sort((a, b) => (b.stock || 0) - (a.stock || 0))
      .slice(0, 5) // Take the top 5
      .map(p => ({
        name: p.nombre,
        quantity: p.stock
      }));
  }, [products]);

  const chartConfig = {
    quantity: {
      label: "Stock",
      color: "hsl(var(--chart-1))",
    },
  }

  if (loading) {
    return (
       <div className="flex items-center justify-center h-full">
         <Loader2 className="h-16 w-16 animate-spin" />
       </div>
    )
  }

  return (
    <div className="grid gap-4 md:gap-8">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Productos</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalProducts}</div>
            <p className="text-xs text-muted-foreground">
              Número total de productos únicos.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Stock Total</CardTitle>
            <Boxes className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalStock}</div>
            <p className="text-xs text-muted-foreground">
              Suma de todas las unidades en inventario.
            </p>
          </CardContent>
        </Card>
         <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Entradas</CardTitle>
            <ArrowUpCircle className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalIn}</div>
            <p className="text-xs text-muted-foreground">
              Total de unidades ingresadas.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Salidas</CardTitle>
            <ArrowDownCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalOut}</div>
            <p className="text-xs text-muted-foreground">
              Total de unidades retiradas.
            </p>
          </CardContent>
        </Card>
      </div>
      {chartData.length > 0 && (
        <Card>
        <CardHeader>
          <CardTitle>Top 5 Productos en Stock</CardTitle>
          <CardDescription>
            Los 5 productos con mayor cantidad en inventario.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={chartData} layout="vertical" margin={{ top: 20, right: 30, bottom: 5, left: 30 }}>
                <XAxis
                  type="number"
                  stroke="#888888"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => `${value}`}
                />
                <YAxis
                  dataKey="name"
                  type="category"
                  stroke="#888888"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  width={100}
                  tick={{ textAnchor: 'end' }}
                />
                 <ChartTooltip
                    cursor={{fill: 'hsl(var(--muted))'}}
                    content={<ChartTooltipContent indicator="dot" />}
                  />
                <Bar dataKey="quantity" layout="vertical" fill="var(--color-quantity)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </CardContent>
      </Card>
      )}
    </div>
  )
}


export default function DashboardPage() {
    return (
        <AppShell>
            <InventoryProvider>
                <DashboardContent />
            </InventoryProvider>
        </AppShell>
    )
}
