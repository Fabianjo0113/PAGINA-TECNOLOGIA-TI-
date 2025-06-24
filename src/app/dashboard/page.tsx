
"use client";

import { getActas, getEntregaRetiroActas } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, FileText, Package } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { ActaData, EntregaRetiroActaData } from '@/lib/schema';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { PieChart, Pie, Cell } from 'recharts';
import DashboardLoading from './loading';

export default function DashboardPage() {
  const [maintenanceActas, setMaintenanceActas] = useState<(ActaData & { id: string })[]>([]);
  const [deliveryActas, setDeliveryActas] = useState<(EntregaRetiroActaData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const [maintenanceData, deliveryData] = await Promise.all([
        getActas(),
        getEntregaRetiroActas()
      ]);
      setMaintenanceActas(maintenanceData);
      setDeliveryActas(deliveryData);
      setLoading(false);
    }
    fetchData();
  }, []);

  if (loading) {
    return <DashboardLoading />;
  }

  const totalMaintenance = maintenanceActas.length;
  const totalDelivery = deliveryActas.length;
  const totalActas = totalMaintenance + totalDelivery;

  const chartData = [
    { name: 'Mantenimiento', value: totalMaintenance, fill: 'hsl(var(--chart-1))' },
    { name: 'Entrega/Retiro', value: totalDelivery, fill: 'hsl(var(--chart-2))' },
  ].filter(item => item.value > 0);

  const chartConfig = {
    value: {
      label: 'Actas',
    },
    Mantenimiento: {
      label: 'Mantenimiento',
      color: 'hsl(var(--chart-1))',
    },
    'Entrega/Retiro': {
      label: 'Entrega/Retiro',
      color: 'hsl(var(--chart-2))',
    },
  };

  return (
    <div className="container mx-auto py-10 px-4">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Reporte de Actas</h1>
        <Button asChild variant="outline">
          <Link href="/">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Menú
          </Link>
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Actas de Mantenimiento</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalMaintenance}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Actas de Entrega/Retiro</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalDelivery}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Actas</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalActas}</div>
          </CardContent>
        </Card>
      </div>

       {/* Chart Card */}
      <div className="grid gap-4 md:grid-cols-1">
        <Card>
          <CardHeader>
            <CardTitle>Distribución de Tipos de Acta</CardTitle>
          </CardHeader>
          <CardContent className="flex justify-center">
            {totalActas > 0 ? (
              <ChartContainer config={chartConfig} className="min-h-[300px] w-full max-w-lg">
                <PieChart>
                  <ChartTooltip
                    cursor={false}
                    content={<ChartTooltipContent hideLabel />}
                  />
                  <Pie
                    data={chartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    labelLine={false}
                    label={({
                      cx,
                      cy,
                      midAngle,
                      innerRadius,
                      outerRadius,
                      value,
                      percent,
                      index,
                    }) => {
                      const RADIAN = Math.PI / 180;
                      const radius = 25 + innerRadius + (outerRadius - innerRadius);
                      const x = cx + radius * Math.cos(-midAngle * RADIAN);
                      const y = cy + radius * Math.sin(-midAngle * RADIAN);

                      return (
                        <text
                          x={x}
                          y={y}
                          textAnchor={x > cx ? 'start' : 'end'}
                          dominantBaseline="central"
                          fill="hsl(var(--foreground))"
                          className="text-xs font-medium"
                        >
                          {chartData[index].name} ({(percent * 100).toFixed(0)}%)
                        </text>
                      );
                    }}
                  >
                     {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                No hay datos para mostrar en el gráfico.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
