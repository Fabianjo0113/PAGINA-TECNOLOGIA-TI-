"use client";

import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import React, { useState, useRef, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Tooltip } from 'react-leaflet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/hooks/use-auth';
import { Trash2 } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { getUsers, type UserProfileData } from '@/lib/actions/users';
import { regionalData } from '@/lib/nomenclatura-data';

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

// A real-world app would fetch this from a geo-service or have a more complete DB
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

interface Assignment {
  tecnicoId: string;
  tecnicoName: string;
  municipio: string;
  lat: number;
  lon: number;
}

interface TechnicianLocation {
    id: string;
    lat: number;
    lng: number;
    timestamp: any;
    name?: string;
}

function RouteManagerPageComponent() {
    const { userProfile } = useAuth();
    const [oficina, setOficina] = useState<[number, number]>([10.3910, -75.4794]); // Default to Cartagena
    const [assignments, setAssignments] = useState<Assignment[]>([]);
    const [technicians, setTechnicians] = useState<(UserProfileData & { id: string })[]>([]);
    const [selectedTechnician, setSelectedTechnician] = useState('');
    const [selectedMunicipio, setSelectedMunicipio] = useState('El Carmen de Bolívar');
    const [technicianLocations, setTechnicianLocations] = useState<TechnicianLocation[]>([]);
    const mapRef = useRef<L.Map>(null);

    const isAdminOrLider = userProfile?.role?.includes('admin') || userProfile?.role?.includes('lider_proceso');

    useEffect(() => {
        const fetchTechnicians = async () => {
            const users = await getUsers();
            const techUsers = users.filter(u => u.role?.includes('tecnico') || u.role?.includes('admin'));
            setTechnicians(techUsers);
            if (techUsers.length > 0) {
                setSelectedTechnician(techUsers[0].id!);
            }
        };
        fetchTechnicians();
    }, []);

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

    const handleAssign = () => {
        const municipioData = MUNICIPIOS[selectedMunicipio];
        const techData = technicians.find(t => t.id === selectedTechnician);
        if (municipioData && techData) {
            const newAssignment: Assignment = {
                tecnicoId: techData.id!,
                tecnicoName: techData.displayName || techData.email,
                municipio: selectedMunicipio,
                lat: municipioData.lat,
                lon: municipioData.lon,
            };
            setAssignments(prev => [...prev, newAssignment]);
        }
    };
    
    useEffect(() => {
        setTimeout(() => {
            mapRef.current?.invalidateSize();
        }, 100);
    }, []);

    const municipiosOptions = Object.keys(MUNICIPIOS).sort();

    return (
        <div className="w-full space-y-6">
            <PageHeader
                title="Gestor de Rutas"
                description="Planifica y visualiza las rutas de los técnicos de soporte en tiempo real."
            />
            <Card>
                <CardContent className="pt-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                            <label className="text-xs text-muted-foreground">Ubicación de la Oficina Principal</label>
                            <div className="flex gap-2">
                               <Input id="oficinaLat" type="number" value={oficina[0]} onChange={e => setOficina([parseFloat(e.target.value), oficina[1]])} />
                               <Input id="oficinaLon" type="number" value={oficina[1]} onChange={e => setOficina([oficina[0], parseFloat(e.target.value)])} />
                            </div>
                        </div>
                        <div>
                             <label className="text-xs text-muted-foreground">Asignar Ruta a Técnico</label>
                             <div className="flex gap-2">
                                <Select value={selectedTechnician} onValueChange={setSelectedTechnician}>
                                    <SelectTrigger><SelectValue placeholder="Seleccionar técnico..."/></SelectTrigger>
                                    <SelectContent>
                                        {technicians.map(t => <SelectItem key={t.id} value={t.id!}>{t.displayName || t.email}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                 <Select value={selectedMunicipio} onValueChange={setSelectedMunicipio}>
                                    <SelectTrigger><SelectValue placeholder="Seleccionar municipio..."/></SelectTrigger>
                                    <SelectContent>
                                        {municipiosOptions.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                <Button onClick={handleAssign}>Asignar</Button>
                             </div>
                        </div>
                    </div>
                    <div className="h-[400px] rounded-lg border overflow-hidden">
                         <MapContainer center={oficina} zoom={9} style={{ height: '100%', width: '100%' }} ref={mapRef}>
                            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap contributors' />
                            <Marker position={oficina} title="Oficina">
                                <Tooltip permanent>Oficina Principal</Tooltip>
                            </Marker>
                            {assignments.map((a, i) => (
                               <React.Fragment key={i}>
                                 <Marker position={[a.lat, a.lon]} title={`${a.tecnicoName} - ${a.municipio}`}>
                                    <Tooltip>{a.tecnicoName} @ {a.municipio}</Tooltip>
                                 </Marker>
                                 <Polyline positions={[oficina, [a.lat, a.lon]]} color="blue" dashArray="5, 10" />
                               </React.Fragment>
                            ))}
                            {isAdminOrLider && technicianLocations.map(loc => (
                                <Marker key={loc.id} position={[loc.lat, loc.lng]} icon={technicianIcon}>
                                     <Tooltip>En Campo: {loc.name || loc.id}</Tooltip>
                                </Marker>
                            ))}
                        </MapContainer>
                    </div>
                     <div className="mt-4">
                        <div className="flex justify-between items-center mb-2">
                            <h4 className="font-semibold">Rutas Planificadas para Hoy</h4>
                            {assignments.length > 0 && (
                                <Button variant="outline" size="sm" onClick={() => setAssignments([])}>
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Limpiar Rutas
                                </Button>
                            )}
                        </div>
                        <div className="overflow-x-auto border rounded-lg max-h-40">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Técnico</TableHead>
                                        <TableHead>Municipio Asignado</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {assignments.length > 0 ? (
                                        assignments.map((a, i) => (
                                            <TableRow key={i}>
                                                <TableCell>{a.tecnicoName}</TableCell>
                                                <TableCell>{a.municipio}</TableCell>
                                            </TableRow>
                                        ))
                                    ) : (
                                        <TableRow>
                                            <TableCell colSpan={2} className="text-center h-24 text-muted-foreground">
                                                No hay rutas asignadas para hoy.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                     </div>
                </CardContent>
            </Card>
        </div>
    );
}

export default function RouteManagerPage() {
    return (
        <AppShell>
            <RouteManagerPageComponent />
        </AppShell>
    );
}
