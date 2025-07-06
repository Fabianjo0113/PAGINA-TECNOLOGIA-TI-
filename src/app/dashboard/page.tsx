
"use client";

import { getActas, getEntregaRetiroActas, getInventarioEquipos } from '@/app/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { FileText, Package, AlertTriangle, Database } from 'lucide-react';
import { useEffect, useState, useMemo } from 'react';
import type { ActaData, EntregaRetiroActaData, InventarioEquipoData } from '@/lib/schema';
import { 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  BarChart, 
  AreaChart, 
  Area, 
  PieChart, 
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
} from 'recharts';
import { addMonths, isPast, differenceInDays, format, subDays } from 'date-fns';
import { es } from 'date-fns/locale';
import DashboardLoading from './loading';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="p-2 bg-background/80 backdrop-blur-sm border rounded-lg shadow-lg">
        <p className="label font-bold text-foreground">{`${label}`}</p>
        {payload.map((pld: any, index: number) => (
            <p key={index} style={{ color: pld.color || pld.fill }}>{`${pld.name}: ${pld.value}`}</p>
        ))}
      </div>
    );
  }
  return null;
};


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
  const totalInventory = inventory.length;
  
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
    const dataPoints = 30; // Last 30 days
    const today = new Date();
    const data = [];
    for (let i = dataPoints - 1; i >= 0; i--) {
        const date = subDays(today, i);
        const dateString = format(date, 'dd/MM');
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
  
  const inventoryByType = useMemo(() => {
    const counts = inventory.reduce((acc, item) => {
        const type = item.tipoEquipo || 'Indefinido';
        acc[type] = (acc[type] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [inventory]);

  const inventoryByRegional = useMemo(() => {
    const counts = inventory.reduce((acc, item) => {
        const regional = item.regional || 'Sin Regional';
        acc[regional] = (acc[regional] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [inventory]);

  const inventoryByRegionalAndMunicipio = useMemo(() => {
    const counts = inventory.reduce((acc, item) => {
      const regional = item.regional || 'Sin Regional';
      const municipio = item.ubicacion || 'Sin Ubicación';

      if (!acc[regional]) {
        acc[regional] = {};
      }
      if (!acc[regional][municipio]) {
        acc[regional][municipio] = 0;
      }
      acc[regional][municipio]++;
      
      return acc;
    }, {} as Record<string, Record<string, number>>);

    const chartData: Record<string, { name: string; value: number }[]> = {};
    for (const regional in counts) {
      chartData[regional] = Object.entries(counts[regional])
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value);
    }
    return chartData;
  }, [inventory]);

  if (loading) {
    return <DashboardLoading />;
  }

  const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * (Math.PI / 180));
    const y = cy + radius * Math.sin(-midAngle * (Math.PI / 180));
    return (
      <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" className="text-xs font-bold">
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  return (
    <div className="w-full space-y-6">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <h1 className="text-2xl md:text-3xl font-bold">Dashboard de Operaciones</h1>
            <Select defaultValue="30d">
                <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Seleccionar periodo" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="7d">Últimos 7 días</SelectItem>
                    <SelectItem value="30d">Últimos 30 días</SelectItem>
                    <SelectItem value="90d">Últimos 90 días</SelectItem>
                    <SelectItem value="1y">Último año</SelectItem>
                </SelectContent>
            </Select>
        </header>

        {/* Top summary cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card className="transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Actas de Mantenimiento</CardTitle>
                    <FileText className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{totalMaintenance}</div>
                    <p className="text-xs text-muted-foreground">Total de checklists completados</p>
                </CardContent>
            </Card>
            <Card className="transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Actas de Entrega/Retiro</CardTitle>
                    <Package className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{totalDelivery}</div>
                    <p className="text-xs text-muted-foreground">Movimientos de equipos registrados</p>
                </CardContent>
            </Card>
            <Card className="transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Mantenimientos Vencidos</CardTitle>
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold text-red-500">{maintenanceStatus.find(s => s.name === 'Vencido')?.value || 0}</div>
                    <p className="text-xs text-muted-foreground">Requieren atención inmediata</p>
                </CardContent>
            </Card>
            <Card className="transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Activos en Inventario</CardTitle>
                    <Database className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{totalInventory}</div>
                    <p className="text-xs text-muted-foreground">Total de equipos registrados</p>
                </CardContent>
            </Card>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
             <Card className="lg:col-span-2 transition-all duration-300 hover:shadow-xl">
                 <CardHeader>
                    <CardTitle>Actividad Reciente de Actas</CardTitle>
                    <CardDescription>Volumen de actas creadas en los últimos 30 días</CardDescription>
                </CardHeader>
                <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                        <AreaChart data={activityData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                            <defs>
                                <linearGradient id="colorMantenimiento" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.8}/>
                                    <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0}/>
                                </linearGradient>
                                <linearGradient id="colorEntrega" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.8}/>
                                    <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                            <XAxis dataKey="date" tick={{fontSize: 12}} stroke="hsl(var(--muted-foreground))" />
                            <YAxis tick={{fontSize: 12}} allowDecimals={false} stroke="hsl(var(--muted-foreground))" />
                            <Tooltip content={<CustomTooltip />} />
                            <Legend />
                            <Area type="monotone" dataKey="Mantenimiento" stroke="hsl(var(--chart-1))" fill="url(#colorMantenimiento)" strokeWidth={2} />
                            <Area type="monotone" dataKey="Entrega/Retiro" stroke="hsl(var(--chart-2))" fill="url(#colorEntrega)" strokeWidth={2} />
                        </AreaChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>

            <Card className="lg:col-span-1 transition-all duration-300 hover:shadow-xl">
                <CardHeader>
                    <CardTitle>Estado de Mantenimientos</CardTitle>
                    <CardDescription>Clasificación del ciclo de vida de los mantenimientos</CardDescription>
                </CardHeader>
                <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={maintenanceStatus} layout="vertical" margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                            <XAxis type="number" hide />
                            <YAxis dataKey="name" type="category" tickLine={false} axisLine={false} tick={{fontSize: 12}} width={70} stroke="hsl(var(--muted-foreground))" />
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                            <Tooltip cursor={{fill: 'hsl(var(--muted))'}} content={<CustomTooltip />} />
                            <Bar dataKey="value" radius={[0, 8, 8, 0]} barSize={25}>
                                 {maintenanceStatus.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.fill} />
                                 ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-1 transition-all duration-300 hover:shadow-xl">
                <CardHeader>
                    <CardTitle>Inventario por Tipo</CardTitle>
                    <CardDescription>Distribución de equipos por tipo</CardDescription>
                </CardHeader>
                <CardContent>
                     <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                          <Pie
                            data={inventoryByType}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            label={renderCustomizedLabel}
                            outerRadius={110}
                            fill="#8884d8"
                            dataKey="value"
                            nameKey="name"
                          >
                            {inventoryByType.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip content={<CustomTooltip />} />
                          <Legend iconType="circle"/>
                        </PieChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
            <Card className="lg:col-span-2 transition-all duration-300 hover:shadow-xl">
                <CardHeader>
                    <CardTitle>Inventario por Regional</CardTitle>
                    <CardDescription>Cantidad de activos en cada regional</CardDescription>
                </CardHeader>
                <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={inventoryByRegional} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                            <XAxis dataKey="name" tick={{fontSize: 12}} stroke="hsl(var(--muted-foreground))" />
                            <YAxis tick={{fontSize: 12}} stroke="hsl(var(--muted-foreground))" />
                            <Tooltip content={<CustomTooltip />} />
                            <Bar dataKey="value" name="Equipos" radius={[4, 4, 0, 0]}>
                                {inventoryByRegional.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
        </div>

        <div className="space-y-6">
            <div className="text-center">
                <h2 className="text-2xl font-bold">Distribución de Equipos por Regional</h2>
                <p className="text-muted-foreground">Desglose de la cantidad de equipos en cada municipio por regional.</p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {Object.entries(inventoryByRegionalAndMunicipio).map(([regional, data]) => (
                     <Card key={regional} className="transition-all duration-300 hover:shadow-xl">
                        <CardHeader>
                            <CardTitle>{regional}</CardTitle>
                            <CardDescription>Equipos por municipio en esta regional</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ResponsiveContainer width="100%" height={Math.max(200, data.length * 40)}>
                                <BarChart
                                    data={data}
                                    layout="vertical"
                                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                                >
                                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                                    <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                                    <YAxis dataKey="name" type="category" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} width={120} interval={0} />
                                    <Tooltip cursor={{ fill: 'hsl(var(--muted))' }} content={<CustomTooltip />} />
                                    <Bar dataKey="value" name="Equipos" radius={[0, 4, 4, 0]}>
                                        {data.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    </div>
  );
}
