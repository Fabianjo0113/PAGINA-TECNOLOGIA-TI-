"use client";

import { getActas, getEntregaRetiroActas, getInventarioEquipos } from '@/app/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { FileText, Package, Clock, AlertTriangle } from 'lucide-react';
import { useEffect, useState, useMemo } from 'react';
import type { ActaData, EntregaRetiroActaData, InventarioEquipoData } from '@/lib/schema';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { PolarGrid, RadialBarChart, RadialBar, Legend, Bar, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, AreaChart, Area, Cell, ResponsiveContainer } from 'recharts';
import { addMonths, isPast, differenceInDays, format, subDays } from 'date-fns';
import { es } from 'date-fns/locale';
import DashboardLoading from './loading';

const chartConfig = {
    maintenance: { label: 'Mantenimiento', color: 'hsl(var(--chart-1))' },
    delivery: { label: 'Entrega/Retiro', color: 'hsl(var(--chart-2))' },
};

const barChartConfig = {
  ok: { label: 'OK', color: 'hsl(var(--chart-2))' },
  proximo: { label: 'Próximo', color: 'hsl(var(--chart-4))' },
  vencido: { label: 'Vencido', color: 'hsl(var(--chart-5))' },
};

interface RegionalData {
  [key: string]: { name: string; equipos: number }[];
}

export default function DashboardPage() {
  const [maintenanceActas, setMaintenanceActas] = useState<(ActaData & { id: string })[]>([]);
  const [deliveryActas, setDeliveryActas] = useState<(EntregaRetiroActaData & { id: string })[]>([]);
  const [inventory, setInventory] = useState<(InventarioEquipoData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const [maintenanceData, deliveryData, inventoryData] = await Promise.all([
        getActas(),
        getEntregaRetiroActas(),
        getInventarioEquipos()
      ]);
      setMaintenanceActas(maintenanceData);
      setDeliveryActas(deliveryData);
      setInventory(inventoryData);
      setLoading(false);
    }
    fetchData();
  }, []);

  const totalMaintenance = maintenanceActas.length;
  const totalDelivery = deliveryActas.length;
  
  const pieData = useMemo(() => [
    { name: 'Mantenimiento', value: totalMaintenance, fill: 'hsl(var(--chart-1))' },
    { name: 'Entrega/Retiro', value: totalDelivery, fill: 'hsl(var(--chart-2))' },
  ].filter(item => item.value > 0), [totalMaintenance, totalDelivery]);
  
  const maintenanceStatus = useMemo(() => {
    const statuses = { ok: 0, proximo: 0, vencido: 0 };
    const now = new Date();
    maintenanceActas.forEach(acta => {
        if (!acta.fechaCreacion) return;
        const fecha = new Date(acta.fechaCreacion);
        const proximoMantenimiento = addMonths(fecha, 6);
        const diasParaVencer = differenceInDays(proximoMantenimiento, now);

        if (isPast(proximoMantenimiento)) {
            statuses.vencido++;
        } else if (diasParaVencer <= 30) {
            statuses.proximo++;
        } else {
            statuses.ok++;
        }
    });
    return [
      { name: 'OK', value: statuses.ok, fill: 'hsl(var(--chart-2))' },
      { name: 'Próximo', value: statuses.proximo, fill: 'hsl(var(--chart-4))' },
      { name: 'Vencido', value: statuses.vencido, fill: 'hsl(var(--chart-5))' }
    ];
  }, [maintenanceActas]);

  const activityData = useMemo(() => {
    const dataPoints = 7;
    const today = new Date();
    const data = [];
    for (let i = dataPoints - 1; i >= 0; i--) {
        const date = subDays(today, i);
        const dateString = format(date, 'MMM dd', { locale: es });
        const maintenanceCount = maintenanceActas.filter(a => a.fechaCreacion && format(new Date(a.fechaCreacion), 'yyyy-MM-dd') === format(date, 'yyyy-MM-dd')).length;
        const deliveryCount = deliveryActas.filter(a => a.fechaCreacion && format(new Date(a.fechaCreacion), 'yyyy-MM-dd') === format(date, 'yyyy-MM-dd')).length;
        data.push({
            date: dateString,
            Mantenimiento: maintenanceCount,
            "Entrega/Retiro": deliveryCount,
        });
    }
    return data;
  }, [maintenanceActas, deliveryActas]);

  const dataByRegional = useMemo(() => {
    if (inventory.length === 0) return {};

    const grouped = inventory.reduce((acc, item) => {
      const regional = item.regional || 'Sin Regional';
      const ubicacion = item.ubicacion || 'Sin Ubicación';

      if (!acc[regional]) {
        acc[regional] = {};
      }
      if (!acc[regional][ubicacion]) {
        acc[regional][ubicacion] = { name: ubicacion, equipos: 0 };
      }
      acc[regional][ubicacion].equipos++;

      return acc;
    }, {} as Record<string, Record<string, { name: string; equipos: number }>>);

    const finalData: RegionalData = {};
    for (const regional in grouped) {
      finalData[regional] = Object.values(grouped[regional]).sort((a,b) => b.equipos - a.equipos);
    }

    return finalData;
  }, [inventory]);

  const regionColors = [
    'hsl(var(--chart-1))',
    'hsl(var(--chart-2))',
    'hsl(var(--chart-3))',
    'hsl(var(--chart-4))',
    'hsl(var(--chart-5))',
  ];

  if (loading) {
    return <DashboardLoading />;
  }

  const barData = [
    { name: 'Equipos', '2023': 40, '2024': 24, },
    { name: 'Periféricos', '2023': 30, '2024': 13, },
    { name: 'Componentes', '2023': 20, '2024': 58, },
    { name: 'Software', '2023': 27, '2024': 39, },
  ];

  return (
    <div className="w-full space-y-6">
        <h1 className="text-3xl font-bold">Dashboard de Operaciones</h1>
        
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Actas de Mantenimiento</CardTitle>
                    <FileText className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{totalMaintenance}</div>
                    <p className="text-xs text-muted-foreground">Total de checklists completados</p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Actas de Entrega/Retiro</CardTitle>
                    <Package className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{totalDelivery}</div>
                    <p className="text-xs text-muted-foreground">Movimientos de equipos registrados</p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Mantenimientos Vencidos</CardTitle>
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold text-red-500">{maintenanceStatus.find(s => s.name === 'Vencido')?.value || 0}</div>
                    <p className="text-xs text-muted-foreground">Requieren atención inmediata</p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Mantenimientos Próximos</CardTitle>
                    <Clock className="h-4 w-4 text-yellow-500" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold text-yellow-500">{maintenanceStatus.find(s => s.name === 'Próximo')?.value || 0}</div>
                    <p className="text-xs text-muted-foreground">En los próximos 30 días</p>
                </CardContent>
            </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-1">
                <CardHeader>
                    <CardTitle>Distribución de Actas</CardTitle>
                    <CardDescription>Total: {totalMaintenance + totalDelivery} actas</CardDescription>
                </CardHeader>
                <CardContent>
                    <ChartContainer config={chartConfig} className="mx-auto aspect-square h-[250px]">
                        <RadialBarChart 
                          data={pieData} 
                          innerRadius="30%" 
                          outerRadius="80%"
                          startAngle={90}
                          endAngle={-270}
                        >
                            <ChartTooltip content={<ChartTooltipContent nameKey="name" />} />
                            <PolarGrid gridType="circle" />
                            <RadialBar dataKey="value" background cornerRadius={5} />
                             <Legend iconSize={10} iconType="circle" verticalAlign="bottom" align="center" wrapperStyle={{paddingTop: '20px'}}/>
                        </RadialBarChart>
                    </ChartContainer>
                </CardContent>
            </Card>
            
            <Card className="lg:col-span-2">
                 <CardHeader>
                    <CardTitle>Actividad Reciente</CardTitle>
                    <CardDescription>Actas creadas en los últimos 7 días</CardDescription>
                </CardHeader>
                <CardContent>
                    <ChartContainer config={{Mantenimiento:{color:"hsl(var(--chart-1))"}, "Entrega/Retiro":{color:"hsl(var(--chart-2))"}}} className="h-[250px] w-full">
                        <AreaChart data={activityData}>
                            <defs>
                                <linearGradient id="fillMantenimiento" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="var(--color-Mantenimiento)" stopOpacity={0.8}/>
                                    <stop offset="95%" stopColor="var(--color-Mantenimiento)" stopOpacity={0.1}/>
                                </linearGradient>
                                <linearGradient id="fillEntrega" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="var(--color-Entrega/Retiro)" stopOpacity={0.8}/>
                                    <stop offset="95%" stopColor="var(--color-Entrega/Retiro)" stopOpacity={0.1}/>
                                </linearGradient>
                            </defs>
                            <CartesianGrid vertical={false} />
                            <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} tickFormatter={(value) => value.slice(0, 6)} />
                            <YAxis tickLine={false} axisLine={false} tickMargin={8} allowDecimals={false} />
                            <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                            <Area type="monotone" dataKey="Mantenimiento" stroke="var(--color-Mantenimiento)" fill="url(#fillMantenimiento)" stackId="a" />
                            <Area type="monotone" dataKey="Entrega/Retiro" stroke="var(--color-Entrega/Retiro)" fill="url(#fillEntrega)" stackId="a" />
                        </AreaChart>
                    </ChartContainer>
                </CardContent>
            </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
                <CardHeader>
                    <CardTitle>Estado de Mantenimientos</CardTitle>
                    <CardDescription>Clasificación del ciclo de vida de los mantenimientos</CardDescription>
                </CardHeader>
                <CardContent>
                    <ChartContainer config={barChartConfig} className="h-[250px] w-full">
                        <BarChart data={maintenanceStatus} layout="vertical" margin={{left: 10}}>
                            <XAxis type="number" hide />
                            <YAxis dataKey="name" type="category" tickLine={false} axisLine={false} tickMargin={10} width={80} />
                            <ChartTooltip content={<ChartTooltipContent />} />
                            <Bar dataKey="value" radius={5} >
                                 {maintenanceStatus.map((entry) => (
                                    <Cell key={`cell-${entry.name}`} fill={entry.fill} />
                                 ))}
                            </Bar>
                        </BarChart>
                    </ChartContainer>
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <CardTitle>Inventario (Ejemplo)</CardTitle>
                    <CardDescription>Comparación de categorías de inventario</CardDescription>
                </CardHeader>
                <CardContent>
                    <ChartContainer config={{'2023':{color:'hsl(var(--chart-1))'}, '2024':{color:'hsl(var(--chart-2))'}}} className="h-[250px] w-full">
                        <BarChart data={barData}>
                            <defs>
                                <linearGradient id="fillBar2023" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="var(--color-2023)" stopOpacity={0.8} />
                                    <stop offset="100%" stopColor="var(--color-2023)" stopOpacity={0.2} />
                                </linearGradient>
                                <linearGradient id="fillBar2024" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="var(--color-2024)" stopOpacity={0.8} />
                                    <stop offset="100%" stopColor="var(--color-2024)" stopOpacity={0.2} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid vertical={false} />
                            <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
                            <YAxis tickLine={false} axisLine={false} tickMargin={8} />
                            <ChartTooltip content={<ChartTooltipContent />} />
                            <Legend />
                            <Bar dataKey="2023" fill="url(#fillBar2023)" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="2024" fill="url(#fillBar2024)" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ChartContainer>
                </CardContent>
            </Card>
        </div>

         <div className="border-t pt-6">
            <h2 className="text-2xl font-bold mb-4">Reportes de Inventario</h2>
            <p className="text-muted-foreground mb-6">Distribución de equipos por regional y ubicación.</p>
            {Object.keys(dataByRegional).length === 0 ? (
                 <Card>
                    <CardContent className="pt-6 text-center text-muted-foreground">
                        No hay datos de inventario para generar reportes.
                    </CardContent>
                </Card>
            ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                {Object.entries(dataByRegional).map(([regional, data], index) => (
                    <Card key={regional}>
                    <CardHeader>
                        <CardTitle>{regional}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={data} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis type="number" allowDecimals={false} />
                            <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 12 }} />
                            <Tooltip
                            formatter={(value) => [`${value} equipos`, 'Cantidad']}
                            cursor={{fill: 'hsl(var(--muted))'}}
                            />
                            <Legend />
                            <Bar dataKey="equipos" name="Cantidad de Equipos" fill={regionColors[index % regionColors.length]} />
                        </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                    </Card>
                ))}
                </div>
            )}
        </div>
    </div>
  );
}
