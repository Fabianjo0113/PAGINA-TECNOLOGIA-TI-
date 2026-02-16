

"use client";

import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { useEffect, useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Calendar as CalendarIcon, ArrowUp, ArrowDown, ExternalLink, Package, Handshake, Plane, Wrench, BarChart, Check, AlertCircle, TrendingUp, TrendingDown, Clock, XCircle, ListTodo, WrenchIcon, Zap, CheckCircle, PieChart as PieChartIcon, AlertTriangle, Laptop, Monitor, Printer, Scan, Boxes, Network, User as UserIcon, Cpu, X, BrainCircuit } from "lucide-react";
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

const KpiCard = ({ title, value, icon: Icon, colorClass, description, onClick, active }: { title: string; value: string | number | React.ReactNode; icon: React.ElementType; colorClass: string, description?: string, onClick?: () => void, active?: boolean }) => {
    const Component = onClick ? "button" : "div";
    return (
        <Component 
            className={cn(
                "flex w-full items-center justify-between rounded-lg border bg-card p-4 shadow-sm text-left transition-all", 
                onClick && "cursor-pointer hover:border-primary/50",
                active && "border-primary ring-2 ring-primary/50"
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

const DetailView = ({ type, onClose, printerData, computerData, scannerData, statusDistributionData, typeDistributionData, computerAnalysis, printerAnalysis, scannerAnalysis, totalAnalysis }: any) => {
    
    const renderContent = () => {
        switch (type) {
            case 'impresoras':
                return (
                    <Tabs defaultValue="marca">
                        <TabsList className="grid w-full grid-cols-3">
                            <TabsTrigger value="marca">Por Marca</TabsTrigger>
                            <TabsTrigger value="ubicacion">Por Ubicación</TabsTrigger>
                            <TabsTrigger value="modelo">Por Modelo</TabsTrigger>
                        </TabsList>
                        <TabsContent value="marca" className="mt-4"><div className="h-[300px] w-full"><ResponsiveContainer width="100%" height={300}><PieChart><Pie data={printerData.byBrand} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>{printerData.byBrand.map((entry: any, index: number) => (<Cell key={`cell-${index}`} fill={TYPE_COLORS[index % TYPE_COLORS.length]} />))}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer></div></TabsContent>
                        <TabsContent value="ubicacion" className="mt-4"><div className="h-[300px] w-full"><ResponsiveContainer width="100%" height={300}><RechartsBarChart data={printerData.byLocation.slice(0, 10)} layout="vertical"><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" /><YAxis dataKey="name" type="category" width={120} /><Tooltip /><Bar dataKey="value" name="Cantidad">{printerData.byLocation.map((entry: any, index: number) => (<Cell key={`cell-${index}`} fill={TYPE_COLORS[index % TYPE_COLORS.length]} />))}</Bar></RechartsBarChart></ResponsiveContainer></div></TabsContent>
                        <TabsContent value="modelo" className="mt-4"><div className="h-[300px] w-full"><ResponsiveContainer width="100%" height={300}><RechartsBarChart data={printerData.byModel.slice(0, 10)} layout="vertical"><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" /><YAxis dataKey="name" type="category" width={120} /><Tooltip /><Bar dataKey="value" name="Cantidad">{printerData.byModel.map((entry: any, index: number) => (<Cell key={`cell-${index}`} fill={TYPE_COLORS[index % TYPE_COLORS.length]} />))}</Bar></RechartsBarChart></ResponsiveContainer></div></TabsContent>
                    </Tabs>
                );
            case 'computadores':
                 return (
                    <Tabs defaultValue="marca">
                        <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="marca">Por Marca</TabsTrigger>
                            <TabsTrigger value="estado">Por Estado</TabsTrigger>
                        </TabsList>
                        <TabsContent value="marca"><div className="h-[300px] w-full"><ResponsiveContainer width="100%" height={300}><PieChart><Pie data={computerData.byBrand} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>{computerData.byBrand.map((entry: any, index: number) => (<Cell key={`cell-${index}`} fill={TYPE_COLORS[index % TYPE_COLORS.length]} />))}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer></div></TabsContent>
                        <TabsContent value="estado"><div className="h-[300px] w-full"><ResponsiveContainer width="100%" height={300}><RechartsBarChart data={computerData.byEstado}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" name="Cantidad">{computerData.byEstado.map((entry: any, index: number) => (<Cell key={`cell-${index}`} fill={TYPE_COLORS[index % TYPE_COLORS.length]} />))}</Bar></RechartsBarChart></ResponsiveContainer></div></TabsContent>
                    </Tabs>
                );
            case 'escaneres':
                 return (
                    <Tabs defaultValue="marca">
                        <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="marca">Por Marca</TabsTrigger>
                            <TabsTrigger value="ubicacion">Por Ubicación</TabsTrigger>
                        </TabsList>
                        <TabsContent value="marca"><div className="h-[300px] w-full"><ResponsiveContainer width="100%" height={300}><PieChart><Pie data={scannerData.byBrand} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>{scannerData.byBrand.map((entry: any, index: number) => (<Cell key={`cell-${index}`} fill={TYPE_COLORS[index % TYPE_COLORS.length]} />))}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer></div></TabsContent>
                        <TabsContent value="ubicacion"><div className="h-[300px] w-full"><ResponsiveContainer width="100%" height={300}><RechartsBarChart data={scannerData.byLocation.slice(0, 10)} layout="vertical"><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" /><YAxis dataKey="name" type="category" width={120} /><Tooltip /><Bar dataKey="value" name="Cantidad">{scannerData.byLocation.map((entry: any, index: number) => (<Cell key={`cell-${index}`} fill={TYPE_COLORS[index % TYPE_COLORS.length]} />))}</Bar></RechartsBarChart></ResponsiveContainer></div></TabsContent>
                    </Tabs>
                );
             case 'total':
                return (
                     <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <Card><CardHeader><CardTitle>Distribución por Estado</CardTitle></CardHeader><CardContent className="h-[250px]"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={statusDistributionData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} labelLine={false} label={renderCustomizedLabel}>{statusDistributionData.map((entry: any, index: number) => (<Cell key={`cell-${index}`} fill={COLORS[entry.name as keyof typeof COLORS]} />))}</Pie><Tooltip formatter={(value: any) => `${value} equipos`} /><Legend /></PieChart></ResponsiveContainer></CardContent></Card>
                        <Card><CardHeader><CardTitle>Top 10 Tipos de Equipos</CardTitle></CardHeader><CardContent className="h-[250px]"><ResponsiveContainer width="100%" height="100%"><RechartsBarChart data={typeDistributionData} layout="vertical" margin={{ left: 10, right: 10, top: 5, bottom: 5 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" fontSize={11}/><YAxis dataKey="name" type="category" width={80} fontSize={10} tick={{ textAnchor: 'end' }} interval={0} /><Tooltip /><Bar dataKey="value" name="Cantidad">{typeDistributionData.map((entry: any, index: number) => (<Cell key={`cell-${index}`} fill={TYPE_COLORS[index % TYPE_COLORS.length]} />))}</Bar></RechartsBarChart></ResponsiveContainer></CardContent></Card>
                     </div>
                );
            default:
                return <p>Selecciona una categoría para ver los detalles.</p>
        }
    };
    
    const getAnalysisText = () => {
        switch(type) {
            case 'impresoras': return printerAnalysis;
            case 'computadores': return computerAnalysis;
            case 'escaneres': return scannerAnalysis;
            case 'total': return totalAnalysis;
            default: return '';
        }
    }

    return (
         <Card>
            <CardHeader>
                <div className="flex justify-between items-center">
                    <div>
                        <CardTitle className="capitalize">Análisis Detallado de {type}</CardTitle>
                        <CardDescription>
                            Desglose de los activos según los filtros activos.
                        </CardDescription>
                    </div>
                    <Button variant="ghost" size="icon" onClick={onClose}>
                        <X className="h-4 w-4" />
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                <Card className="mb-4 border-primary/20 bg-primary/5">
                    <CardHeader className="flex-row items-center gap-4 space-y-0">
                         <BrainCircuit className="h-6 w-6 text-primary"/>
                         <CardTitle className="text-base text-primary">Análisis Rápido</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-foreground">{getAnalysisText()}</p>
                    </CardContent>
                </Card>
                {renderContent()}
            </CardContent>
          </Card>
    )
}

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


function DashboardPageContent() {
  const { userProfile, loading: authLoading } = useAuth();
  const { products: inventario, loading: inventoryLoading, sedes } = useInventory();
  const [dataLoading, setDataLoading] = useState(true);
  const [dateRange, setDateRange] = useState<DateRange | undefined>({ from: subDays(new Date(), 30), to: new Date() });
  const [regionalFilter, setRegionalFilter] = useState('Todos');
  const [sedeFilter, setSedeFilter] = useState('Todos');
  const [activeDetail, setActiveDetail] = useState<string | null>(null);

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
    return [{ value: 'Todos', label: 'Todas las Sedes' }, ...sedes.filter(s => s.regional === regionalFilter && s.municipio).map(s => ({ value: s.municipio, label: s.municipio })).sort((a,b) => a.label.localeCompare(b.label))];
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
        const processDevice = (device: Partial<InventarioEquipoData>) => {
            stats.total++;
            const estado = device.estado?.toUpperCase() || 'INDEFINIDO';
            const tipo = device.tipo?.toUpperCase() || 'OTRO';

            if (estado === 'ASIGNADO' || estado === 'ACTIVO') stats.asignado++;
            else if (estado.includes('BODEGA')) stats.bodega++;
            else if (estado.includes('REPARACIÓN') || estado.includes('DIAGNÓSTICO')) stats.taller++;
            else if (estado.includes('BAJA') || estado.includes('HURTADO')) stats.baja++;

            const computerTypes = ['LAPTOP', 'PORTATIL', 'ESCRITORIO', 'TODO EN UNO', 'CPU'];
            if (computerTypes.includes(tipo)) stats.computadores++;
            else if (tipo.includes('IMPRESORA')) stats.impresoras++;
            else if (tipo.includes('ESCANER')) stats.escaneres++;
            else if (tipo.includes('MONITOR')) stats.monitores++;
        };
        
        processDevice(p);
        (p.dispositivosAdicionales || []).forEach(processDevice);
    });
    return stats;
  }, [filteredInventory]);
  
  const handleKpiClick = (detail: string) => {
    setActiveDetail(prev => (prev === detail ? null : detail));
  };
  
    const statusDistributionData = useMemo(() => [
    { name: 'Asignados', value: inventoryStats.asignado },
    { name: 'En Bodega', value: inventoryStats.bodega },
    { name: 'En Taller', value: inventoryStats.taller },
    { name: 'De Baja', value: inventoryStats.baja },
  ].filter(item => item.value > 0), [inventoryStats]);

  const typeDistributionData = useMemo(() => {
    const typeMap: { [key: string]: number } = {};
    filteredInventory.forEach(p => {
        const processDevice = (device: Partial<InventarioEquipoData>) => {
            const tipo = device.tipo || 'Sin Tipo';
            typeMap[tipo] = (typeMap[tipo] || 0) + 1;
        };
        processDevice(p);
        (p.dispositivosAdicionales || []).forEach(processDevice);
    });
    return Object.entries(typeMap).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value).slice(0, 10);
  }, [filteredInventory]);

  const printerData = useMemo(() => {
    const printers: (Partial<InventarioEquipoData> & { id?: string })[] = [];
    filteredInventory.forEach(p => {
        if ((p.tipo || '').toUpperCase().includes('IMPRESORA')) printers.push(p);
        (p.dispositivosAdicionales || []).forEach(d => {
            if ((d.tipo || '').toUpperCase().includes('IMPRESORA')) {
                 printers.push({ ...d, id: `${p.id}-perif-${d.serial || Math.random()}`, ubicacion: p.ubicacion });
            }
        });
    });
    const byBrand = printers.reduce((acc, p) => { const brand = p.marca || 'Sin Marca'; acc[brand] = (acc[brand] || 0) + 1; return acc; }, {} as Record<string, number>);
    const byLocation = printers.reduce((acc, p) => { const loc = p.ubicacion || 'Sin Ubicación'; acc[loc] = (acc[loc] || 0) + 1; return acc; }, {} as Record<string, number>);
    const byModel = printers.reduce((acc, p) => { const model = p.modelo || 'Sin Modelo'; acc[model] = (acc[model] || 0) + 1; return acc; }, {} as Record<string, number>);
    return { byBrand: Object.entries(byBrand).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value), byLocation: Object.entries(byLocation).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value), byModel: Object.entries(byModel).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value) };
  }, [filteredInventory]);
  
  const computerData = useMemo(() => {
    const computerTypes = ['LAPTOP', 'PORTATIL', 'ESCRITORIO', 'TODO EN UNO', 'CPU'];
    const computers = filteredInventory.filter(p => computerTypes.includes((p.tipo || '').toUpperCase()));
    const byBrand = computers.reduce((acc, p) => { const brand = p.marca || 'Sin Marca'; acc[brand] = (acc[brand] || 0) + 1; return acc; }, {} as Record<string, number>);
    const byEstado = computers.reduce((acc, p) => { const estado = p.estado || 'Indefinido'; acc[estado] = (acc[estado] || 0) + 1; return acc; }, {} as Record<string, number>);
    return { computers, byBrand: Object.entries(byBrand).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value), byEstado: Object.entries(byEstado).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value) };
  }, [filteredInventory]);

  const scannerData = useMemo(() => {
    const scanners: (Partial<InventarioEquipoData> & { id?: string })[] = [];
    filteredInventory.forEach(p => {
        if ((p.tipo || '').toUpperCase().includes('ESCANER')) scanners.push(p);
        (p.dispositivosAdicionales || []).forEach(d => {
            if ((d.tipo || '').toUpperCase().includes('ESCANER')) {
                 scanners.push({ ...d, id: `${p.id}-perif-${d.serial || Math.random()}`, ubicacion: p.ubicacion });
            }
        });
    });
    const byBrand = scanners.reduce((acc, p) => { const brand = p.marca || 'Sin Marca'; acc[brand] = (acc[brand] || 0) + 1; return acc; }, {} as Record<string, number>);
    const byLocation = scanners.reduce((acc, p) => { const loc = p.ubicacion || 'Sin Ubicación'; acc[loc] = (acc[loc] || 0) + 1; return acc; }, {} as Record<string, number>);
    return { scanners, byBrand: Object.entries(byBrand).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value), byLocation: Object.entries(byLocation).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value) };
  }, [filteredInventory]);
  
  const computerAnalysis = useMemo(() => {
    if (computerData.computers.length === 0) return "No hay datos de computadores para analizar.";
    const topBrand = computerData.byBrand[0];
    const topStatus = computerData.byEstado[0];
    return `La marca más común es ${topBrand.name} (${topBrand.value} unidades). El estado predominante es "${topStatus.name}" con ${topStatus.value} equipos.`;
  }, [computerData]);
  
  const printerAnalysis = useMemo(() => {
    if (printerData.byBrand.length === 0) return "No hay datos de impresoras para analizar.";
    const topBrand = printerData.byBrand[0];
    const topLocation = printerData.byLocation[0];
    return `La marca dominante es ${topBrand.name}. La mayoría de las impresoras se encuentran en ${topLocation.name} (${topLocation.value} unidades).`;
  }, [printerData]);
  
  const scannerAnalysis = useMemo(() => {
    if (scannerData.scanners.length === 0) return "No hay datos de escáneres para analizar.";
    const topBrand = scannerData.byBrand[0];
    return `Hay un total de ${scannerData.scanners.length} escáneres, siendo ${topBrand.name} la marca más frecuente.`;
  }, [scannerData]);

  const totalAnalysis = useMemo(() => {
    const total = inventoryStats.total;
    const assignedPercentage = total > 0 ? (inventoryStats.asignado / total) * 100 : 0;
    return `De los ${total} activos, el ${assignedPercentage.toFixed(0)}% se encuentran asignados a usuarios.`;
  }, [inventoryStats]);
  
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

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard title="Viáticos Pendientes" value={generalStats.viaticosPendientes} icon={Clock} href="/financiera/viaticos/gestion" />
            <StatCard title="Pedidos e-lab" value={generalStats.pedidosPendientes} icon={ListTodo} href="/admin/elab/orders" />
            <StatCard title="OTs Finalizadas" value={generalStats.otsFinalizadas} icon={CheckCircle} href="/actas/historial" />
            <StatCard title="Mantenimientos Atrasados" value={generalStats.mantenimientosAtrasados} icon={AlertCircle} href="/inventario" />
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <KpiCard title="Total Activos" value={inventoryStats.total} icon={Network} colorClass="text-blue-500" description={regionalFilter !== 'Todos' || sedeFilter !== 'Todos' ? `de ${inventario.length} total` : undefined} onClick={() => handleKpiClick('total')} active={activeDetail === 'total'} />
            <KpiCard title="Computadores" value={inventoryStats.computadores} icon={Laptop} colorClass="text-green-500" onClick={() => handleKpiClick('computadores')} active={activeDetail === 'computadores'} />
            <KpiCard title="Impresoras" value={inventoryStats.impresoras} icon={Printer} colorClass="text-orange-500" onClick={() => handleKpiClick('impresoras')} active={activeDetail === 'impresoras'} />
            <KpiCard title="Escáneres" value={inventoryStats.escaneres} icon={Scan} colorClass="text-purple-500" onClick={() => handleKpiClick('escaneres')} active={activeDetail === 'escaneres'} />
        </div>

        <AnimatePresence>
          {activeDetail && (
            <motion.div
              key={activeDetail}
              initial={{ height: 0, opacity: 0, marginTop: 0 }}
              animate={{ height: "auto", opacity: 1, marginTop: "24px" }}
              exit={{ height: 0, opacity: 0, marginTop: 0 }}
              transition={{ duration: 0.5, ease: "easeInOut" }}
              className="overflow-hidden"
            >
              <DetailView
                type={activeDetail}
                onClose={() => setActiveDetail(null)}
                printerData={printerData}
                computerData={computerData}
                scannerData={scannerData}
                statusDistributionData={statusDistributionData}
                typeDistributionData={typeDistributionData}
                computerAnalysis={computerAnalysis}
                printerAnalysis={printerAnalysis}
                scannerAnalysis={scannerAnalysis}
                totalAnalysis={totalAnalysis}
              />
            </motion.div>
          )}
        </AnimatePresence>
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


