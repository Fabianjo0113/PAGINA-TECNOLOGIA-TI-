"use client";

import { useMemo, useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Package, Boxes, User, Search, Wrench, Laptop, Monitor, Printer, Scan } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/page-header';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../ui/select';
import { regions } from '@/lib/regional-data';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { useInventory } from '@/contexts/inventory-context';

const COLORS = {
    'Asignados': "hsl(var(--chart-1))",
    'En Bodega': "hsl(var(--chart-2))",
    'En Taller': "hsl(var(--chart-3))",
    'De Baja': "hsl(var(--chart-4))",
};
const TYPE_COLORS = ["#16a34a", "#2563eb", "#f97316", "#dc2626", "#64748b", "#9333ea"];

const StatCard = ({ title, value, icon: Icon, colorClass }: { title: string; value: string | number; icon: React.ElementType; colorClass: string; }) => (
    <Card className="hover:border-primary/50 transition-all shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            <Icon className={`h-5 w-5 ${'colorClass'}`} />
        </CardHeader>
        <CardContent>
            <div className="text-2xl font-bold">{value}</div>
        </CardContent>
    </Card>
);

export default function InventarioDashboardPageComponent() {
    const { equipos, sedes, loading, fetchAllData } = useInventory();
    const [searchTerm, setSearchTerm] = useState('');
    const [regionalFilter, setRegionalFilter] = useState('Todos');
    const [sedeFilter, setSedeFilter] = useState('Todos');

    useEffect(() => {
        fetchAllData();
    }, [fetchAllData]);

    const regionalOptions = useMemo(() => [
        { value: 'Todos', label: 'Todas las Regionales' },
        ...regions.flatMap(r => r.subRegions ? r.subRegions.map(s => ({ value: s.name, label: s.name })) : (r.slug !== 'general' ? [{ value: r.name, label: r.name }] : []))
            .sort((a,b) => a.label.localeCompare(b.label))
    ], []);

    const sedeOptions = useMemo(() => {
        if (regionalFilter === 'Todos') {
            return [{ value: 'Todos', label: 'Todas las Sedes' }, ...[...new Set(sedes.map(s => s.municipio))].sort().map(m => ({ value: m, label: m }))];
        }
        return [{ value: 'Todos', label: 'Todas las Sedes' }, ...sedes.filter(s => s.regional === regionalFilter).map(s => ({ value: s.municipio, label: s.municipio })).sort((a,b) => a.label.localeCompare(b.label))];
    }, [sedes, regionalFilter]);
    
    useEffect(() => {
        setSedeFilter('Todos');
    }, [regionalFilter]);


    const filteredInventory = useMemo(() => {
        let filtered = equipos;
        if (regionalFilter !== 'Todos') {
            filtered = filtered.filter(p => p.regional === regionalFilter);
        }
        if (sedeFilter !== 'Todos') {
            filtered = filtered.filter(p => p.ubicacion === sedeFilter);
        }
        if (searchTerm) {
            const lowercasedTerm = searchTerm.toLowerCase();
            filtered = filtered.filter(p =>
                Object.values(p).some(val =>
                    String(val).toLowerCase().includes(lowercasedTerm)
                )
            );
        }
        return filtered;
    }, [equipos, searchTerm, regionalFilter, sedeFilter]);

    const kpiStats = useMemo(() => {
        const stats = {
            total: 0,
            asignado: 0,
            bodega: 0,
            taller: 0,
            baja: 0,
            computadores: 0,
            impresoras: 0,
            escaneres: 0,
            monitores: 0,
        };
        filteredInventory.forEach(p => {
            stats.total++;
            const estado = p.estado?.toUpperCase() || 'INDEFINIDO';
            const tipo = p.tipo?.toUpperCase() || 'OTRO';

            if (estado === 'ASIGNADO' || estado === 'ACTIVO') stats.asignado++;
            else if (estado.includes('BODEGA')) stats.bodega++;
            else if (estado.includes('REPARACIÓN') || estado.includes('DIAGNÓSTICO')) stats.taller++;
            else if (estado.includes('BAJA') || estado.includes('HURTADO')) stats.baja++;

            if (tipo.includes('LAPTOP') || tipo.includes('PORTATIL') || tipo.includes('ESCRITORIO') || tipo.includes('TODO EN UNO')) stats.computadores++;
            else if (tipo.includes('IMPRESORA')) stats.impresoras++;
            else if (tipo.includes('ESCANER')) stats.escaneres++;
            else if (tipo.includes('MONITOR')) stats.monitores++;
        });
        return stats;
    }, [filteredInventory]);
    
    const statusDistributionData = useMemo(() => [
        { name: 'Asignados', value: kpiStats.asignado },
        { name: 'En Bodega', value: kpiStats.bodega },
        { name: 'En Taller', value: kpiStats.taller },
        { name: 'De Baja', value: kpiStats.baja },
    ].filter(item => item.value > 0), [kpiStats]);

    const typeDistributionData = useMemo(() => {
        const typeMap: { [key: string]: number } = {};
        filteredInventory.forEach(p => {
            const tipo = p.tipo || 'Sin Tipo';
            typeMap[tipo] = (typeMap[tipo] || 0) + 1;
        });
        return Object.entries(typeMap).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value).slice(0, 10);
    }, [filteredInventory]);

    if (loading) {
        return (
            <div className="space-y-6">
                <Skeleton className="h-10 w-1/3" />
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <Skeleton className="h-28" /> <Skeleton className="h-28" />
                    <Skeleton className="h-28" /> <Skeleton className="h-28" />
                </div>
                <div className="grid gap-4 lg:grid-cols-2">
                    <Skeleton className="h-80" /> <Skeleton className="h-80" />
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <PageHeader title="Dashboard de Inventario" description="Vista general del ciclo de vida y estado de los activos de TI." />
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                 <div className="relative md:col-span-3">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="Buscar por palabra clave..." className="pl-10 h-11" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                </div>
                <Select onValueChange={setRegionalFilter} value={regionalFilter}>
                    <SelectTrigger className="h-11"><SelectValue placeholder="Filtrar por Regional..." /></SelectTrigger>
                    <SelectContent>{regionalOptions.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent>
                </Select>
                <Select onValueChange={setSedeFilter} value={sedeFilter}>
                    <SelectTrigger className="h-11"><SelectValue placeholder="Filtrar por Sede..." /></SelectTrigger>
                    <SelectContent><ScrollArea className="h-60">{sedeOptions.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</ScrollArea></SelectContent>
                </Select>
            </div>
            
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard title="Total Activos" value={kpiStats.total} icon={Package} colorClass="text-blue-500" />
                <StatCard title="Computadores" value={kpiStats.computadores} icon={Laptop} colorClass="text-green-500" />
                <StatCard title="Impresoras" value={kpiStats.impresoras} icon={Printer} colorClass="text-orange-500" />
                <StatCard title="Escáneres" value={kpiStats.escaneres} icon={Scan} colorClass="text-purple-500" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Distribución por Estado</CardTitle>
                    </CardHeader>
                    <CardContent className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={statusDistributionData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                                    {statusDistributionData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[entry.name as keyof typeof COLORS]} />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(value) => `${value} equipos`} />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Top 10 Tipos de Equipos</CardTitle>
                    </CardHeader>
                    <CardContent className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={typeDistributionData} layout="vertical" margin={{ left: 10, right: 10, top: 5, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                                <XAxis type="number" fontSize={11}/>
                                <YAxis dataKey="name" type="category" width={80} fontSize={10} tick={{ textAnchor: 'end' }} interval={0} />
                                <Tooltip />
                                <Bar dataKey="value" name="Cantidad">
                                    {typeDistributionData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={TYPE_COLORS[index % TYPE_COLORS.length]} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
