"use client";

import { useMemo, useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { getActas } from '@/lib/actions/actas';
import { getPrestamosEquipos } from '@/lib/actions/prestamos';
import { getViaticos } from '@/lib/actions/viaticos';
import { getTasks } from '@/lib/actions/tasks';
import { getOrders } from '@/lib/actions/elab-orders';
import { checkOverdueMaintenance } from '@/lib/actions/maintenance-schedule';
import type { ActaData, PrestamoEquipoData, ViaticosData, TaskData, OrderData, InventarioEquipoData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, ResponsiveContainer, RadialBarChart, RadialBar, Legend, Tooltip, PolarAngleAxis } from 'recharts';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { AlertTriangle, Calendar, CheckCircle, Clock, ShoppingCart, Server, Wrench, Zap } from 'lucide-react';
import { DateRange } from 'react-day-picker';
import DashboardLoading from './loading';

const KpiCard = ({ title, value, icon: Icon }: { title: string, value: string | number, icon?: React.ElementType }) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium">{title}</CardTitle>
      {Icon && <Icon className="h-4 w-4 text-muted-foreground" />}
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold">{value}</div>
    </CardContent>
  </Card>
);

const EmptyChart = ({ title }: { title: string }) => (
    <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
        <BarChart className="h-8 w-8 mb-2" />
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-xs">Sin datos para mostrar</p>
    </div>
);

export default function DashboardPageComponent() {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState({
        viaticos: [] as (ViaticosData & { id: string })[],
        pedidos: [] as (OrderData & { id: string })[],
        actas: [] as (ActaData & { id: string })[],
        mantenimientosAtrasados: [] as (InventarioEquipoData & { id: string })[],
        tareas: [] as (TaskData & { id: string })[],
        prestamos: [] as (PrestamoEquipoData & { id: string })[],
    });

    const [dateRange, setDateRange] = useState<DateRange | undefined>();
    const [regionalFilter, setRegionalFilter] = useState('Todos');

    const fetchData = useCallback(async () => {
        if (user) {
            setLoading(true);
            const [
                viaticosData,
                pedidosData,
                actasData,
                overdueData,
                tareasData,
                prestamosData,
            ] = await Promise.all([
                getViaticos(),
                getOrders(),
                getActas(),
                checkOverdueMaintenance(),
                getTasks(),
                getPrestamosEquipos(),
            ]);
            setData({
                viaticos: viaticosData,
                pedidos: pedidosData,
                actas: actasData,
                mantenimientosAtrasados: overdueData.overdueItems,
                tareas: tareasData,
                prestamos: prestamosData,
            });
            setLoading(false);
        }
    }, [user]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const filteredData = useMemo(() => {
        const { from, to } = dateRange || {};
        const filterFn = (item: { createdAt?: any, fecha?: any, fechaSolicitud?: any }) => {
            const itemDate = item.createdAt || item.fecha || item.fechaSolicitud;
            if (!itemDate) return true;
            const d = new Date(itemDate);
            if (from && d < from) return false;
            if (to && d > to) return false;
            return true;
        };

        const regionalFilterFn = (item: { regional?: string, shippingAddress?: { department?: string } }) => {
            if (regionalFilter === 'Todos') return true;
            return item.regional === regionalFilter || item.shippingAddress?.department === regionalFilter;
        };

        return {
            viaticos: data.viaticos.filter(filterFn).filter(regionalFilterFn),
            pedidos: data.pedidos.filter(filterFn).filter(regionalFilterFn),
            actas: data.actas.filter(filterFn), // Regional filter might need adjustment for actas
            tareas: data.tareas.filter(filterFn),
            prestamos: data.prestamos.filter(filterFn),
            mantenimientosAtrasados: data.mantenimientosAtrasados, // Not date-filtered
        };
    }, [data, dateRange, regionalFilter]);


    const kpis = useMemo(() => {
        const completedPrestamos = filteredData.prestamos.filter(p => p.status === 'Devuelto').length;
        const totalPrestamos = filteredData.prestamos.length;
        const cumplimientoPrestamos = totalPrestamos > 0 ? (completedPrestamos / totalPrestamos) * 100 : 0;
        
        const taskPriorities = filteredData.tareas.reduce((acc, task) => {
            const priority = task.priority || 'MEDIA';
            acc[priority] = (acc[priority] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);

        return {
            viaticosPendientes: filteredData.viaticos.filter(v => ['Pendiente', 'Aprobado por Lider'].includes(v.status || '')).length,
            pedidosElab: filteredData.pedidos.filter(p => p.status === 'pending').length,
            otsFinalizadas: filteredData.actas.filter(a => a.status === 'Finalizado').length,
            mantenimientosAtrasados: filteredData.mantenimientosAtrasados.length,
            cumplimientoPrestamos,
            taskPriorities: [
                { name: 'Alta', value: taskPriorities['ALTA'] || 0, fill: '#ff4d4f' },
                { name: 'Media', value: taskPriorities['MEDIA'] || 0, fill: '#ffc658' },
                { name: 'Baja', value: taskPriorities['BAJA'] || 0, fill: '#52c41a' },
            ]
        };
    }, [filteredData]);
    
    if (loading) {
        return <DashboardLoading />;
    }
    
    return (
        <div className="space-y-4">
            <header className="flex justify-between items-center">
                <h1 className="text-2xl font-bold">Dashboard</h1>
                <div className="flex items-center gap-2">
                    <DateRangePicker date={dateRange} setDate={setDateRange} />
                     <Select value={regionalFilter} onValueChange={setRegionalFilter}>
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Todas las Regionales" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="Todos">Todas las Regionales</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </header>
            
             <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <KpiCard title="Viáticos Pendientes" value={kpis.viaticosPendientes} icon={Clock} />
                <KpiCard title="Pedidos e-lab" value={kpis.pedidosElab} icon={ShoppingCart} />
                <KpiCard title="OTs Finalizadas" value={kpis.otsFinalizadas} icon={CheckCircle} />
                <KpiCard title="Mantenimientos Atrasados" value={kpis.mantenimientosAtrasados} icon={AlertTriangle} />
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <Card><CardHeader><CardTitle className="text-sm font-medium">Tareas Planificadas vs No Planificadas</CardTitle></CardHeader><CardContent><EmptyChart title="Gráfico no implementado" /></CardContent></Card>
                 <Card>
                    <CardHeader><CardTitle className="text-sm font-medium">Porcentaje de Cumplimiento (Préstamos)</CardTitle></CardHeader>
                    <CardContent className="h-[200px] flex items-center justify-center">
                        <ResponsiveContainer width="100%" height="100%">
                            <RadialBarChart innerRadius="80%" outerRadius="100%" data={[{ value: kpis.cumplimientoPrestamos }]} startAngle={90} endAngle={-270}>
                                <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                                <RadialBar background dataKey="value" angleAxisId={0} cornerRadius={10} fill="hsl(var(--primary))"/>
                                <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" className="text-2xl font-bold fill-foreground">
                                    {kpis.cumplimientoPrestamos.toFixed(1)}%
                                </text>
                            </RadialBarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
                <Card><CardHeader><CardTitle className="text-sm font-medium">Órdenes de Trabajo (Actas)</CardTitle></CardHeader><CardContent><EmptyChart title="Gráfico no implementado"/></CardContent></Card>
            </div>
            
             <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <KpiCard title="Fallas Causaron Daños" value={0} icon={Wrench} />
                <KpiCard title="Equipos Detenidos" value={0} icon={Server} />
                <KpiCard title="Paradas Planificadas" value={0} icon={Calendar} />
                <KpiCard title="Paradas no planificadas" value={0} icon={Zap} />
            </div>
            
             <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                 <Card>
                    <CardHeader><CardTitle className="text-sm font-medium">Prioridades en Tareas</CardTitle></CardHeader>
                    <CardContent className="h-[200px]">
                         <ResponsiveContainer width="100%" height="100%">
                           <PieChart>
                              <Pie data={kpis.taskPriorities} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={5} label>
                                  {kpis.taskPriorities.map((entry, index) => (
                                      <Cell key={`cell-${index}`} fill={entry.fill} />
                                  ))}
                              </Pie>
                              <Tooltip />
                              <Legend iconSize={10} />
                            </PieChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
                <Card><CardHeader><CardTitle className="text-sm font-medium">Solicitudes de Trabajo</CardTitle></CardHeader><CardContent><EmptyChart title="Gráfico no implementado"/></CardContent></Card>
                <Card><CardHeader><CardTitle className="text-sm font-medium">Severidad de las Fallas</CardTitle></CardHeader><CardContent><EmptyChart title="Gráfico no implementado"/></CardContent></Card>
            </div>
        </div>
    );
}
