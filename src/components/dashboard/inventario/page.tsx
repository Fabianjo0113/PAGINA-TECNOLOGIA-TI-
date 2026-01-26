
"use client";

import { useMemo, useState } from 'react';
import { useInventory } from "@/contexts/inventory-context";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Package, Boxes, AlertTriangle, User, Search, Map, Wrench, Trash2 } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';

// Fix for default icon issue with webpack
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';

if (typeof window !== 'undefined') {
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
        iconRetinaUrl: iconRetinaUrl.src,
        iconUrl: iconUrl.src,
        shadowUrl: shadowUrl.src,
    });
}

const COLORS = ["#16a34a", "#64748b", "#f97316", "#dc2626"]; // Green, Slate, Orange, Red
const LOW_STOCK_THRESHOLD = 5;

const sedeCoordinates: { [key: string]: [number, number] } = {
  "MAGANGUE": [9.242, -74.754],
  "HATILLO DE LOBA": [8.948, -74.079],
  "REGIDOR": [8.658, -73.824],
  "CARTAGENA": [10.3910, -75.4794],
  "BARRANQUILLA": [10.9639, -74.7964],
  "SANTA MARTA": [11.2408, -74.1990],
  "EL CARMEN DE BOLIVAR": [9.7167, -75.1167],
  "SINCELEJO": [9.3047, -75.3978],
  "MONTERIA": [8.7479, -75.8814],
};


const StatCard = ({ title, value, icon: Icon, description }: { title: string; value: string | number; icon: React.ElementType; description: string; }) => (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            <Icon className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
            <div className="text-2xl font-bold">{value}</div>
            <p className="text-xs text-muted-foreground">{description}</p>
        </CardContent>
    </Card>
);

export default function InventarioDashboardPageComponent() {
    const { products, loading } = useInventory();
    const [searchTerm, setSearchTerm] = useState('');

    const filteredInventory = useMemo(() => {
        if (!searchTerm) return products;
        const lowercasedTerm = searchTerm.toLowerCase();
        return products.filter(p =>
            Object.values(p).some(val =>
                String(val).toLowerCase().includes(lowercasedTerm)
            )
        );
    }, [products, searchTerm]);

    const stats = useMemo(() => {
        const statusCounts = {
            asignado: 0,
            bodega: 0,
            taller: 0,
            baja: 0
        };
        filteredInventory.forEach(p => {
            const estado = p.estado?.toUpperCase() || 'INDEFINIDO';
            if (estado === 'ASIGNADO' || estado === 'ACTIVO') statusCounts.asignado++;
            else if (estado.includes('BODEGA')) statusCounts.bodega++;
            else if (estado.includes('REPARACIÓN') || estado.includes('DIAGNÓSTICO')) statusCounts.taller++;
            else if (estado.includes('BAJA') || estado.includes('HURTADO')) statusCounts.baja++;
        });
        return { totalActivos: filteredInventory.length, ...statusCounts };
    }, [filteredInventory]);

    const statusDistributionData = useMemo(() => [
        { name: 'Asignados', value: stats.asignado },
        { name: 'En Bodega', value: stats.bodega },
        { name: 'En Taller', value: stats.taller },
        { name: 'De Baja', value: stats.baja },
    ].filter(item => item.value > 0), [stats]);

    const attentionItems = useMemo(() => {
        return filteredInventory.filter(p => ['DE BAJA', 'HURTADO', 'EN FALLA'].includes((p.estado || '').toUpperCase()));
    }, [filteredInventory]);

    const equipmentByLocation = useMemo(() => {
        const locationMap: { [key: string]: { count: number; coords?: [number, number] } } = {};
        filteredInventory.forEach(p => {
            const location = p.ubicacion || 'Sin Ubicación';
            if (!locationMap[location]) {
                locationMap[location] = { count: 0, coords: sedeCoordinates[location.toUpperCase()] };
            }
            locationMap[location].count++;
        });
        return Object.entries(locationMap)
            .map(([name, data]) => ({ name, count: data.count, position: data.coords }))
            .filter(item => item.position);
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
            
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                    placeholder="Filtrar dashboard por palabra clave (usuario, serial, placa, etc.)..."
                    className="pl-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard title="Total Activos" value={stats.totalActivos} icon={Package} description={`${products.length} activos en total`} />
                <StatCard title="Asignados" value={stats.asignado} icon={User} description="Equipos en uso por colaboradores." />
                <StatCard title="En Bodega" value={stats.bodega} icon={Boxes} description="Equipos disponibles en stock." />
                <StatCard title="En Taller" value={stats.taller} icon={Wrench} description="Equipos en reparación o diagnóstico." />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Distribución de Activos por Estado</CardTitle>
                    </CardHeader>
                    <CardContent className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={statusDistributionData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                                    {statusDistributionData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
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
                        <CardTitle className="flex items-center gap-2"><Map className="text-primary"/> Distribución Geográfica</CardTitle>
                    </CardHeader>
                    <CardContent className="h-[300px] w-full p-0">
                        <MapContainer center={[9.7, -74.8]} zoom={6} style={{ height: '100%', width: '100%', borderRadius: 'var(--radius)' }}>
                            <TileLayer
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                attribution='&copy; OpenStreetMap contributors'
                            />
                            {equipmentByLocation.map(loc => (
                                <Marker key={loc.name} position={loc.position!}>
                                    <Popup>
                                        <b>{loc.name}</b><br />
                                        Equipos: {loc.count}
                                    </Popup>
                                </Marker>
                            ))}
                        </MapContainer>
                    </CardContent>
                </Card>
            </div>
             <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-red-600"><Trash2 /> Equipos Dados de Baja o en Falla</CardTitle>
                    <CardDescription>Lista de activos que requieren acción de reposición o disposición final.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="table-responsive">
                        <Table>
                            <TableHeader><TableRow><TableHead>Equipo</TableHead><TableHead>Usuario Asignado</TableHead><TableHead>Ubicación</TableHead><TableHead className="text-right">Estado</TableHead></TableRow></TableHeader>
                            <TableBody>
                                {attentionItems.length > 0 ? attentionItems.map(p => (
                                    <TableRow key={p.id}>
                                        <TableCell className="font-medium">
                                            <Link href={`/inventario/${p.id}`} className="hover:underline">{p.nombreEquipo || p.nombre}</Link>
                                        </TableCell>
                                        <TableCell>{p.usuarioAsignado}</TableCell>
                                        <TableCell>{p.ubicacion}</TableCell>
                                        <TableCell className="text-right"><Badge variant="destructive">{p.estado}</Badge></TableCell>
                                    </TableRow>
                                )) : <TableRow><TableCell colSpan={4} className="text-center h-24">No hay equipos que requieran atención inmediata.</TableCell></TableRow>}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
