
"use client";

import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { useEffect, useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion"; // Add framer-motion
import { Loader2, Calendar as CalendarIcon, ArrowUp, ArrowDown, ExternalLink, Package, Handshake, Plane, Wrench, BarChart, Check, AlertCircle, TrendingUp, TrendingDown, Clock, XCircle, ListTodo, WrenchIcon, Zap, CheckCircle, PieChart as PieChartIcon, AlertTriangle, Laptop, Monitor, Printer, Scan, Boxes, Network, User as UserIcon, Cpu, X } from "lucide-react"; // Add X
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ResponsiveContainer,
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
  CartesianGrid,
} from 'recharts';
import { cn } from "@/lib/utils";
import Link from 'next/link';
import { getPrestamosEquipos } from '@/lib/actions/prestamos';
import { getPendingViaticosCount } from '@/lib/actions/notifications';
import { getPendingOrdersCount } from '@/lib/actions/notifications';
import { getMaintenanceVisits, checkOverdueMaintenance } from '@/lib/actions/maintenance-schedule';
import { getActas } from '@/lib/actions/actas';

import { Skeleton } from "@/components/ui/skeleton";
import type { PrestamoEquipoData, ActaData, MantenimientoProgramadoData, InventarioEquipoData } from "@/lib/schema";
import { subDays, format, startOfToday, endOfDay } from "date-fns";
import { es } from "date-fns/locale";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import type { DateRange } from "react-day-picker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PendingApprovalPage } from "@/components/pending-approval-page";
import { regions } from "@/lib/regional-data";
import { useInventory } from "@/contexts/inventory-context";
import { AppShell } from "@/components/app-shell";
// No Dialog for printer details anymore
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";


const COLORS = {
    'Asignados': "hsl(var(--chart-1))",
    'En Bodega': "hsl(var(--chart-2))",
    'En Taller': "hsl(var(--chart-3))",
    'De Baja': "hsl(var(--chart-4))",
};
const TYPE_COLORS = ["#16a34a", "#2563eb", "#f97316", "#dc2626", "#64748b", "#9333ea"];

const RADIAN = Math.PI / 180;

const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
  if (percent < 0.1) return null;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  return (
    <text x={x} y={y} fill="white" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" className="text-xs font-bold">
      {`(${(percent * 100).toFixed(0)}%)`}
    </text>
  );
};

const StatCard = ({ title, value, icon: Icon, href }: { title: string; value: string | number; icon: React.ElementType; href?: string; }) => {
    const cardContent = (
      <Card className="hover:border-primary/50 transition-all shadow-sm h-full">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">{title}</CardTitle>
          <Icon className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-4xl font-bold">{value}</div>
        </CardContent>
      </Card>
    );
    
    return href ? <Link href={href}>{cardContent}</Link> : cardContent;
};

const KpiCard = ({ title, value, icon: Icon, colorClass, description, onClick }: { title: string; value: string | number | React.ReactNode; icon: React.ElementType; colorClass: string, description?: string, onClick?: () => void }) => {
    const Component = onClick ? "button" : "div";
    return (
        <Component 
            className={cn(
                "flex w-full items-center justify-between rounded-lg border bg-card p-4 shadow-sm text-left", 
                onClick && "cursor-pointer hover:border-primary/50 transition-all"
            )} 
            onClick={onClick}
        >
            <div>
                <p className="text-sm font-medium text-muted-foreground">{title}</p>
                <div className="flex items-baseline gap-x-2">
                    <span className="text-2xl font-bold text-foreground">{value}</span>
                    {description && <p className="text-xs text-muted-foreground">{description}</p>}
                </div>
            </div>
            <div className="kpi-icon opacity-80">
                <Icon className={cn("h-6 w-6", colorClass)} />
            </div>
        </Component>
    );
};


const ChartCard = ({ title, children, isLoading }: { title: string, children: React.ReactNode, isLoading: boolean }) => (
    <Card className="col-span-1 lg:col-span-1">
        <CardHeader>
            <CardTitle className="text-base font-semibold">{title}</CardTitle>
        </CardHeader>
        <CardContent className="h-[250px]">
            {isLoading ? <Skeleton className="w-full h-full" /> : children}
        </CardContent>
    </Card>
);

function DashboardLoadingSkeleton() {
    return (
        <div className="w-full space-y-6 animate-pulse">
            <header className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-10 w-64" />
            </header>
             <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-24" />)}
            </div>
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                 <Skeleton className="h-72 lg:col-span-1" />
                 <Skeleton className="h-72 lg:col-span-2" />
            </div>
        </div>
    );
}

const AlertaFallasCard = ({ data }: { data: { name: string, value: number }[] }) => {
    if (data.length === 0) return null;
    return (
        <Card className="border-orange-500">
            <CardHeader>
                <CardTitle className="text-base font-semibold text-orange-600 flex items-center gap-2">
                    <AlertTriangle/> Alerta de Reposición (Equipos en Mal Estado)
                </CardTitle>
                <CardDescription>Basado en el estado "En Falla" o "Baja" del inventario.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {data.map(item => (
                     <Link href={`/inventario?estado=Baja&estado=En Falla&tipo=${item.name}`} key={item.name} className="block p-4 bg-gray-50 rounded-xl border hover:shadow-md transition-shadow">
                        <p className="text-[10px] font-bold text-gray-400 uppercase">{item.name}</p>
                        <h5 className="text-3xl font-black text-gray-700">{item.value}</h5>
                        <p className="text-[9px] text-red-500 font-bold mt-1">Por reemplazar</p>
                    </Link>
                ))}
            </CardContent>
        </Card>
    )
}

function DashboardPageContent() {
  const { userProfile, loading: authLoading } = useAuth();
  const { products: inventario, loading: inventoryLoading, sedes } = useInventory();
  const [dataLoading, setDataLoading] = useState(true);
  const [dateRange, setDateRange] = useState<DateRange | undefined>({ from: subDays(new Date(), 30), to: new Date() });
  const [regionalFilter, setRegionalFilter] = useState('Todos');
  const [sedeFilter, setSedeFilter] = useState('Todos');
  const [showPrinterDetails, setShowPrinterDetails] = useState(false);

  const [actas, setActas] = useState<ActaData[]>([]);
  const [mantenimientos, setMantenimientos] = useState<MantenimientoProgramadoData[]>([]);
  const [pendingViaticos, setPendingViaticos] = useState(0);
  const [pendingOrders, setPendingOrders] = useState(0);
  const [overdueMaintenance, setOverdueMaintenance] = useState<InventarioEquipoData[]>([]);

  useEffect(() => {
    setSedeFilter('Todos');
  }, [regionalFilter]);
  
  const regionalOptions = useMemo(() => {
    return regions.flatMap(region => 
      region.subRegions 
        ? region.subRegions.map(sub => ({ label: sub.name, value: sub.name }))
        : (region.slug !== 'general' ? [{ label: region.name, value: region.name }] : [])
    ).sort((a,b) => a.label.localeCompare(b.label));
  }, []);
  
  const sedeOptions = useMemo(() => {
    if (regionalFilter === 'Todos') {
        return [{ value: 'Todos', label: 'Todas las Sedes' }, ...[...new Set(sedes.map(s => s.municipio).filter(Boolean))].sort().map(m => ({ value: m, label: m }))];
    }
    return [{ value: 'Todos', label: 'Todas las Sedes' }, ...sedes.filter(s => s.regional === regionalFilter).map(s => ({ value: s.municipio, label: s.municipio })).sort((a,b) => a.label.localeCompare(b.label))];
  }, [sedes, regionalFilter]);


  const fetchData = useCallback(async () => {
    setDataLoading(true);
    const [actasData, mantenimientosData, viaticosCount, ordersCount, overdueResult] = await Promise.all([
      getActas(),
      getMaintenanceVisits(),
      getPendingViaticosCount(),
      getPendingOrdersCount(),
      checkOverdueMaintenance(),
    ]);
    setActas(actasData || []);
    setMantenimientos(mantenimientosData || []);
    setPendingViaticos(viaticosCount);
    setPendingOrders(ordersCount);
    if(overdueResult.success){
        setOverdueMaintenance(overdueResult.overdueItems || []);
    }
    setDataLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredActas = useMemo(() => {
    const from = dateRange?.from ? startOfToday(dateRange.from) : null;
    const to = dateRange?.to ? endOfDay(dateRange.to) : from ? endOfDay(from) : null;
    if (!from || !to) return actas;
    return (actas || []).filter(a => a.fechaCreacion && new Date(a.fechaCreacion) >= from && new Date(a.fechaCreacion) <= to);
  }, [actas, dateRange]);

  const filteredInventory = useMemo(() => {
    let filtered = inventario || [];
    if (regionalFilter !== 'Todos') {
        filtered = filtered.filter(p => p.regional === regionalFilter);
    }
    if (sedeFilter !== 'Todos') {
        filtered = filtered.filter(p => p.ubicacion === sedeFilter);
    }
    return filtered;
  }, [inventario, regionalFilter, sedeFilter]);

  const generalStats = useMemo(() => {
    return {
        otsFinalizadas: filteredActas.filter(a => a.status === 'Finalizado').length,
        viaticosPendientes: pendingViaticos,
        pedidosPendientes: pendingOrders,
        mantenimientosAtrasados: overdueMaintenance.length,
    };
  }, [filteredActas, pendingViaticos, pendingOrders, overdueMaintenance]);

  const inventoryStats = useMemo(() => {
    const stats = {
        total: 0, asignado: 0, bodega: 0, taller: 0, baja: 0,
        computadores: 0, impresoras: 0, escaneres: 0, monitores: 0,
    };

    filteredInventory.forEach(p => {
        stats.total++;
        const estado = p.estado?.toUpperCase() || 'INDEFINIDO';
        const tipo = p.tipo?.toUpperCase() || 'OTRO';

        if (estado === 'ASIGNADO' || estado === 'ACTIVO') stats.asignado++;
        else if (estado.includes('BODEGA')) stats.bodega++;
        else if (estado.includes('REPARACIÓN') || estado.includes('DIAGNÓSTICO')) stats.taller++;
        else if (estado.includes('BAJA') || estado.includes('HURTADO')) stats.baja++;

        if (tipo.includes('LAPTOP') || tipo.includes('PORTATIL') || tipo.includes('ESCRITORIO') || tipo.includes('TODO EN UNO') || tipo.includes('CPU')) stats.computadores++;
        
        if (p.dispositivosAdicionales && p.dispositivosAdicionales.length > 0) {
            p.dispositivosAdicionales.forEach(dispositivo => {
                stats.total++;
                const tipoPeriferico = dispositivo.tipo?.toUpperCase() || 'OTRO';
                if (tipoPeriferico.includes('IMPRESORA')) stats.impresoras++;
                else if (tipoPeriferico.includes('ESCANER')) stats.escaneres++;
                else if (tipoPeriferico.includes('MONITOR')) stats.monitores++;
            });
        }

        if (tipo.includes('IMPRESORA')) stats.impresoras++;
        else if (tipo.includes('ESCANER')) stats.escaneres++;
        else if (tipo.includes('MONITOR')) stats.monitores++;
    });
    return stats;
  }, [filteredInventory]);

  const printerData = useMemo(() => {
    const printers: (InventarioEquipoData & { id: string })[] = [];
    filteredInventory.forEach(p => {
        if ((p.tipo || '').toUpperCase().includes('IMPRESORA')) {
            printers.push(p);
        }
        if (p.dispositivosAdicionales) {
            p.dispositivosAdicionales.forEach(dispositivo => {
                if ((dispositivo.tipo || '').toUpperCase().includes('IMPRESORA')) {
                    printers.push({
                        ...dispositivo,
                        id: `${p.id}-${dispositivo.serial || 'p'}`,
                        nombreEquipo: `${dispositivo.tipo} ${dispositivo.marca} ${dispositivo.modelo}`,
                        ubicacion: p.ubicacion
                    } as any);
                }
            });
        }
    });

    const byBrand = printers.reduce((acc, p) => {
        const brand = p.marca || 'Sin Marca';
        acc[brand] = (acc[brand] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const byLocation = printers.reduce((acc, p) => {
        const location = p.ubicacion || 'Sin Ubicación';
        acc[location] = (acc[location] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const byModel = printers.reduce((acc, p) => {
        const model = p.modelo || 'Sin Modelo';
        acc[model] = (acc[model] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    return {
        printers,
        byBrand: Object.entries(byBrand).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value),
        byLocation: Object.entries(byLocation).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value),
        byModel: Object.entries(byModel).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value),
    };
}, [filteredInventory]);

  const statusDistributionData = useMemo(() => [
    { name: 'Asignados', value: inventoryStats.asignado },
    { name: 'En Bodega', value: inventoryStats.bodega },
    { name: 'En Taller', value: inventoryStats.taller },
    { name: 'De Baja', value: inventoryStats.baja },
  ].filter(item => item.value > 0), [inventoryStats]);

  const typeDistributionData = useMemo(() => {
    const typeMap: { [key: string]: number } = {};
    filteredInventory.forEach(p => {
        const tipo = p.tipo || 'Sin Tipo';
        typeMap[tipo] = (typeMap[tipo] || 0) + 1;
    });
    return Object.entries(typeMap).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value).slice(0, 10);
  }, [filteredInventory]);

  const equiposConFallas = useMemo(() => {
    const conteo = (inventario || []).reduce((acc, eq) => {
        if (eq.estado === 'En Falla' || eq.estado === 'Baja') {
            const tipo = eq.tipo || 'OTRO';
            acc[tipo] = (acc[tipo] || 0) + 1;
        }
        return acc;
    }, {} as Record<string, number>);
    return Object.entries(conteo).map(([name, value]) => ({ name, value }));
  }, [inventario]);

  if (authLoading || dataLoading || inventoryLoading) {
    return <DashboardLoadingSkeleton />;
  }
  
  if (userProfile?.role === 'usuario') {
    return <PendingApprovalPage />;
  }
  
  return (
    <div className="w-full space-y-6">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <h1 className="text-2xl font-bold">Dashboard</h1>
            <div className="flex items-center gap-2">
                <DateRangePicker date={dateRange} setDate={setDateRange} />
                 <Select onValueChange={setRegionalFilter} value={regionalFilter}>
                    <SelectTrigger className="w-[180px]"><SelectValue placeholder="Todas las Regionales" /></SelectTrigger>
                    <SelectContent>{regionalOptions.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent>
                 </Select>
                 <Select onValueChange={setSedeFilter} value={sedeFilter} disabled={regionalFilter === 'Todos'}>
                    <SelectTrigger className="w-[180px]"><SelectValue placeholder="Todas las Sedes" /></SelectTrigger>
                    <SelectContent>{sedeOptions.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
                 </Select>
            </div>
        </header>

        <AlertaFallasCard data={equiposConFallas} />

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard title="Viáticos Pendientes" value={generalStats.viaticosPendientes} icon={Clock} href="/financiera/viaticos/gestion" />
            <StatCard title="Pedidos e-lab" value={generalStats.pedidosPendientes} icon={ListTodo} href="/admin/elab/orders" />
            <StatCard title="OTs Finalizadas" value={generalStats.otsFinalizadas} icon={CheckCircle} href="/actas/historial" />
            <StatCard title="Mantenimientos Atrasados" value={generalStats.mantenimientosAtrasados} icon={AlertCircle} href="/inventario" />
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <KpiCard title="Total Activos" value={inventoryStats.total} icon={Network} colorClass="text-blue-500" description={regionalFilter !== 'Todos' || sedeFilter !== 'Todos' ? `de ${inventario.length} total` : undefined} />
            <KpiCard title="Computadores" value={inventoryStats.computadores} icon={Laptop} colorClass="text-green-500" />
            <KpiCard title="Impresoras" value={inventoryStats.impresoras} icon={Printer} colorClass="text-orange-500" onClick={() => setShowPrinterDetails(prev => !prev)} />
            <KpiCard title="Escáneres" value={inventoryStats.escaneres} icon={Scan} colorClass="text-purple-500" />
        </div>

        <AnimatePresence>
          {showPrinterDetails && (
            <motion.div
              initial={{ height: 0, opacity: 0, marginTop: 0 }}
              animate={{ height: "auto", opacity: 1, marginTop: "24px" }}
              exit={{ height: 0, opacity: 0, marginTop: 0 }}
              transition={{ duration: 0.5, ease: "easeInOut" }}
              className="overflow-hidden"
            >
              <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle>Análisis Detallado de Impresoras</CardTitle>
                            <CardDescription>
                                Desglose de las {printerData.printers.length} impresoras encontradas según los filtros activos.
                            </CardDescription>
                        </div>
                        <Button variant="ghost" size="icon" onClick={() => setShowPrinterDetails(false)}>
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <Tabs defaultValue="marca">
                        <TabsList className="grid w-full grid-cols-3">
                            <TabsTrigger value="marca">Por Marca</TabsTrigger>
                            <TabsTrigger value="ubicacion">Por Ubicación</TabsTrigger>
                            <TabsTrigger value="modelo">Por Modelo</TabsTrigger>
                        </TabsList>
                        <TabsContent value="marca" className="mt-4">
                            <div className="h-[300px] w-full">
                                <ResponsiveContainer width="100%" height={300}>
                                    <PieChart>
                                        <Pie data={printerData.byBrand} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                                            {printerData.byBrand.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={TYPE_COLORS[index % TYPE_COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip />
                                        <Legend />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        </TabsContent>
                        <TabsContent value="ubicacion" className="mt-4">
                             <div className="h-[300px] w-full">
                                <ResponsiveContainer width="100%" height={300}>
                                    <RechartsBarChart data={printerData.byLocation.slice(0, 10)} layout="vertical">
                                        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                                        <XAxis type="number" />
                                        <YAxis dataKey="name" type="category" width={120} />
                                        <Tooltip />
                                        <Bar dataKey="value" name="Cantidad">
                                            {printerData.byLocation.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={TYPE_COLORS[index % TYPE_COLORS.length]} />
                                            ))}
                                        </Bar>
                                    </RechartsBarChart>
                                </ResponsiveContainer>
                            </div>
                        </TabsContent>
                        <TabsContent value="modelo" className="mt-4">
                            <div className="h-[300px] w-full">
                                <ResponsiveContainer width="100%" height={300}>
                                    <RechartsBarChart data={printerData.byModel.slice(0, 10)} layout="vertical">
                                        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                                        <XAxis type="number" />
                                        <YAxis dataKey="name" type="category" width={120} />
                                        <Tooltip />
                                        <Bar dataKey="value" name="Cantidad">
                                            {printerData.byModel.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={TYPE_COLORS[index % TYPE_COLORS.length]} />
                                            ))}
                                        </Bar>
                                    </RechartsBarChart>
                                </ResponsiveContainer>
                            </div>
                        </TabsContent>
                    </Tabs>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <ChartCard title="Distribución por Estado" isLoading={inventoryLoading}>
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie data={statusDistributionData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} labelLine={false} label={renderCustomizedLabel}>
                            {statusDistributionData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[entry.name as keyof typeof COLORS]} />
                            ))}
                        </Pie>
                        <Tooltip formatter={(value) => `${value} equipos`} />
                        <Legend />
                    </PieChart>
                </ResponsiveContainer>
            </ChartCard>
            <div className="lg:col-span-2">
                <ChartCard title="Top 10 Tipos de Equipos en Inventario" isLoading={inventoryLoading}>
                     <ResponsiveContainer width="100%" height="100%">
                        <RechartsBarChart data={typeDistributionData} layout="vertical" margin={{ left: 10, right: 10, top: 5, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                            <XAxis type="number" fontSize={11}/>
                            <YAxis dataKey="name" type="category" width={80} fontSize={10} tick={{ textAnchor: 'end' }} interval={0} />
                            <Tooltip />
                            <Bar dataKey="value" name="Cantidad">
                                {typeDistributionData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={TYPE_COLORS[index % TYPE_COLORS.length]} />
                                ))}
                            </Bar>
                        </RechartsBarChart>
                    </ResponsiveContainer>
                </ChartCard>
            </div>
        </div>
    </div>
  );
}

export default function DashboardPage() {
    return (
        <AppShell>
            <DashboardPageContent />
        </AppShell>
    );
}

