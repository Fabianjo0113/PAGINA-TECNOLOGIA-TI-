

"use client";

import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Tooltip } from 'react-leaflet';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/hooks/use-auth';
import { AppShell } from '@/components/app-shell';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { getUsers, type UserProfileData } from '@/lib/actions/users';
import { getTasks, type TaskData } from '@/lib/actions/tasks';
import { Loader2, Wrench, MapPin, User, List, Route } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { GeolocationTracker } from '@/components/operaciones/geolocation-tracker';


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

const technicianIcon = new L.Icon({
    iconUrl: 'https://cdn-icons-png.flaticon.com/512/3447/3447596.png',
    iconSize: [35, 35],
    iconAnchor: [17, 35],
    popupAnchor: [0, -35],
});

const taskIcon = new L.Icon({
    iconUrl: 'https://cdn-icons-png.flaticon.com/512/2620/2620431.png',
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -30],
});

const MUNICIPIOS: { [key: string]: { lat: number; lon: number } } = {
  "El Carmen de Bolívar": { lat: 9.7206, lon: -75.1202 },
  "Zambrano": { lat: 9.7480, lon: -74.8330 },
  "San Jacinto": { lat: 9.8270, lon: -75.1210 },
  "San Juan Nepomuceno": { lat: 9.9500, lon: -75.0830 },
  "Mahates": { lat: 10.2300, lon: -75.1900 },
  "Maríalabaja": { lat: 10.0000, lon: -75.3000 },
  "Cartagena": { lat: 10.3910, lon: -75.4794 },
  "Barranquilla": { lat: 10.9639, lon: -74.7964 },
  "Santa Marta": { lat: 11.2404, lon: -74.2111 },
  "Sincelejo": { lat: 9.3047, lon: -75.3978 },
  "Montería": { lat: 8.7479, lon: -75.8814 },
};

interface TechnicianLocation {
    id: string;
    lat: number;
    lng: number;
    timestamp: any;
    name?: string;
}

const priorityStyles: { [key: string]: string } = {
  "BAJA": "bg-blue-100 text-blue-800",
  "MEDIA": "bg-yellow-100 text-yellow-800",
  "ALTA": "bg-orange-100 text-orange-800",
  "URGENTE": "bg-red-100 text-red-800",
};


function RouteManagerPageComponent() {
    const { userProfile } = useAuth();
    const [oficina] = useState<[number, number]>([10.3910, -75.4794]);
    const [tasks, setTasks] = useState<(TaskData & { id: string })[]>([]);
    const [technicians, setTechnicians] = useState<(UserProfileData & { id: string })[]>([]);
    const [technicianLocations, setTechnicianLocations] = useState<TechnicianLocation[]>([]);
    const [selectedTechnicianId, setSelectedTechnicianId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const mapRef = useRef<L.Map>(null);

    const isAdminOrLider = userProfile?.role?.includes('admin') || userProfile?.role?.includes('lider_proceso');

    const fetchData = useCallback(async () => {
        setLoading(true);
        const [tasksData, usersData] = await Promise.all([getTasks(), getUsers()]);
        setTasks(tasksData.filter(t => t.status !== 'COMPLETADO'));
        const techUsers = usersData.filter(u => u.role?.includes('tecnico') || u.role?.includes('admin'));
        setTechnicians(techUsers);
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    useEffect(() => {
        if (!isAdminOrLider) return;
        const q = collection(db, 'technicianLocations');
        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            const locations: TechnicianLocation[] = [];
            querySnapshot.forEach((doc) => {
                locations.push({ id: doc.id, ...doc.data() } as TechnicianLocation);
            });
            setTechnicianLocations(locations);
        });
        return () => unsubscribe();
    }, [isAdminOrLider]);
    
    useEffect(() => {
        const timer = setTimeout(() => {
            mapRef.current?.invalidateSize();
        }, 100);
        return () => clearTimeout(timer);
    }, []);

    const selectedTechnicianTasks = useMemo(() => {
        if (!selectedTechnicianId) return [];
        return tasks.filter(task => task.assigneeId === selectedTechnicianId && task.municipio && MUNICIPIOS[task.municipio]);
    }, [tasks, selectedTechnicianId]);

    const routeCoordinates = useMemo(() => {
        if (selectedTechnicianTasks.length === 0) return [];
        const techLocation = technicianLocations.find(loc => loc.id === selectedTechnicianId);
        const startPoint: [number, number] = techLocation ? [techLocation.lat, techLocation.lng] : oficina;
        
        const points = selectedTechnicianTasks.map(task => {
            const coords = MUNICIPIOS[task.municipio!];
            return [coords.lat, coords.lon] as [number, number];
        });

        return [startPoint, ...points];
    }, [selectedTechnicianTasks, technicianLocations, selectedTechnicianId, oficina]);

    const allTaskCoordinates = useMemo(() => {
        return tasks
            .map(task => {
                if (task.municipio && MUNICIPIOS[task.municipio]) {
                    return { ...task, coords: MUNICIPIOS[task.municipio] };
                }
                return null;
            })
            .filter(Boolean);
    }, [tasks]);

    if (loading) {
        return <div className="flex justify-center items-center h-96"><Loader2 className="h-8 w-8 animate-spin" /></div>
    }

    return (
        <div className="w-full space-y-6">
            <PageHeader
                title="Gestor de Rutas Inteligente"
                description="Visualiza tareas y técnicos en el mapa para una planificación y seguimiento eficientes."
            />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                    <Card>
                        <CardContent className="p-2 h-[600px] rounded-lg border overflow-hidden">
                             <MapContainer center={oficina} zoom={9} style={{ height: '100%', width: '100%' }} ref={mapRef}>
                                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap contributors' />
                                <Marker position={oficina} title="Oficina Principal"><Tooltip>Oficina Principal</Tooltip></Marker>

                                {/* All Pending Tasks */}
                                {allTaskCoordinates.map((task: any) => (
                                    <Marker key={task.id} position={[task.coords.lat, task.coords.lon]} icon={taskIcon}>
                                        <Tooltip>
                                            <b>{task.title}</b><br/>
                                            {task.municipio}<br/>
                                            Prioridad: {task.priority}
                                        </Tooltip>
                                    </Marker>
                                ))}

                                {/* Real-time Technician Locations */}
                                {isAdminOrLider && technicianLocations.map(loc => (
                                    <Marker key={loc.id} position={[loc.lat, loc.lng]} icon={technicianIcon}>
                                         <Tooltip>En Campo: {loc.name || loc.id}</Tooltip>
                                    </Marker>
                                ))}

                                {/* Selected Technician's Route */}
                                {routeCoordinates.length > 1 && (
                                    <Polyline positions={routeCoordinates} color="blue" weight={3} opacity={0.7} dashArray="5, 10" />
                                )}
                            </MapContainer>
                        </CardContent>
                    </Card>
                </div>
                <div className="lg:col-span-1 space-y-6">
                    <GeolocationTracker />
                     <Card>
                        <CardHeader>
                            <CardTitle>Control de Rutas</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                             <div>
                                <Label>Seleccionar Técnico</Label>
                                <Select value={selectedTechnicianId || 'none'} onValueChange={(value) => setSelectedTechnicianId(value === 'none' ? null : value)}>
                                    <SelectTrigger><SelectValue placeholder="Ver ruta de..."/></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">Ninguno</SelectItem>
                                        {technicians.map(t => <SelectItem key={t.id} value={t.id!}>{t.displayName || t.email}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                             </div>
                             <div>
                                <h4 className="font-semibold mb-2 flex items-center gap-2"><Route className="h-4 w-4"/> Hoja de Ruta</h4>
                                <ScrollArea className="h-[400px] border rounded-md p-2">
                                     {selectedTechnicianId ? (
                                        selectedTechnicianTasks.length > 0 ? (
                                            <ul className="space-y-2">
                                                {selectedTechnicianTasks.map(task => (
                                                    <li key={task.id} className="text-sm p-2 bg-muted/50 rounded-md">
                                                        <p className="font-semibold flex justify-between items-center">{task.title} <Badge variant="outline" className={priorityStyles[task.priority]}>{task.priority}</Badge></p>
                                                        <p className="text-xs text-muted-foreground">{task.municipio}</p>
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : (<p className="text-center text-sm text-muted-foreground p-4">Este técnico no tiene tareas asignadas con ubicación válida.</p>)
                                     ) : (
                                        <p className="text-center text-sm text-muted-foreground p-4">Selecciona un técnico para ver su ruta.</p>
                                     )}
                                </ScrollArea>
                             </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}

function RouteManagerPageWrapper() {
    return (
        <AppShell>
            <RouteManagerPageComponent />
        </AppShell>
    );
}

export default RouteManagerPageWrapper;
