
"use client";

import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MapContainer, TileLayer, Marker, Polyline, Tooltip } from 'react-leaflet';
import L, { LatLngExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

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

const MUNICIPIOS: { [key: string]: { lat: number; lon: number } } = {
  "El Carmen de Bolívar": { lat: 9.7206, lon: -75.1202 },
  "Zambrano": { lat: 9.7480, lon: -74.8330 },
  "San Jacinto": { lat: 9.8270, lon: -75.1210 },
  "San Juan Nepomuceno": { lat: 9.9500, lon: -75.0830 },
  "Mahates": { lat: 10.2300, lon: -75.1900 },
  "Maríalabaja": { lat: 10.0000, lon: -75.3000 }
};

interface Assignment {
  tecnico: string;
  municipio: string;
  lat: number;
  lon: number;
}

export default function MapSection() {
    const [oficina, setOficina] = useState<[number, number]>([9.7206, -75.1202]);
    const [assignments, setAssignments] = useState<Assignment[]>([]);
    const [selectedTechnician, setSelectedTechnician] = useState('Fabian C.');
    const [selectedMunicipio, setSelectedMunicipio] = useState('El Carmen de Bolívar');
    const mapRef = useRef<L.Map>(null);

    const handleAssign = () => {
        const municipioData = MUNICIPIOS[selectedMunicipio];
        if (municipioData) {
            const newAssignment: Assignment = {
                tecnico: selectedTechnician,
                municipio: selectedMunicipio,
                lat: municipioData.lat,
                lon: municipioData.lon,
            };
            setAssignments(prev => [...prev, newAssignment]);
        }
    };
    
    useEffect(() => {
        // Invalidate map size on component mount to fix tile loading issues
        setTimeout(() => {
            mapRef.current?.invalidateSize();
        }, 100);
    }, []);

    return (
        <Card>
            <CardHeader>
                <CardTitle>🗺️ Mapa de Municipios</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                        <label className="text-xs text-muted-foreground">Ubicación de la Oficina</label>
                        <div className="flex gap-2">
                           <Input id="oficinaLat" type="text" value={oficina[0]} onChange={e => setOficina([parseFloat(e.target.value), oficina[1]])} />
                           <Input id="oficinaLon" type="text" value={oficina[1]} onChange={e => setOficina([oficina[0], parseFloat(e.target.value)])} />
                        </div>
                    </div>
                    <div>
                         <label className="text-xs text-muted-foreground">Asignar técnico a municipio</label>
                         <div className="flex gap-2">
                            <Select value={selectedTechnician} onValueChange={setSelectedTechnician}>
                                <SelectTrigger><SelectValue/></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Fabian C.">Fabian C.</SelectItem>
                                    <SelectItem value="María G.">María G.</SelectItem>
                                    <SelectItem value="Carlos P.">Carlos P.</SelectItem>
                                    <SelectItem value="Luisa R.">Luisa R.</SelectItem>
                                </SelectContent>
                            </Select>
                             <Select value={selectedMunicipio} onValueChange={setSelectedMunicipio}>
                                <SelectTrigger><SelectValue/></SelectTrigger>
                                <SelectContent>
                                    {Object.keys(MUNICIPIOS).map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                                </SelectContent>
                            </Select>
                            <Button onClick={handleAssign}>Asignar</Button>
                         </div>
                    </div>
                </div>
                <div id="map-container" className="h-[360px] rounded-lg border">
                     <MapContainer center={oficina} zoom={10} style={{ height: '100%', width: '100%' }} ref={mapRef}>
                        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap contributors' />
                        <Marker position={oficina} title="Oficina">
                            <Tooltip permanent>Oficina Principal</Tooltip>
                        </Marker>
                        {assignments.map((a, i) => (
                           <React.Fragment key={i}>
                             <Marker position={[a.lat, a.lon]} title={`${a.tecnico} - ${a.municipio}`}>
                                <Tooltip>{a.tecnico} @ {a.municipio}</Tooltip>
                             </Marker>
                             <Polyline positions={[oficina, [a.lat, a.lon]]} color="blue" />
                           </React.Fragment>
                        ))}
                    </MapContainer>
                </div>
                 <div className="mt-4">
                    <h4 className="font-semibold mb-2">📋 Técnicos en Municipios</h4>
                    <div className="overflow-x-auto border rounded-lg">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>#</TableHead>
                                    <TableHead>Técnico</TableHead>
                                    <TableHead>Municipio</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {assignments.map((a, i) => (
                                    <TableRow key={i}>
                                        <TableCell>{i + 1}</TableCell>
                                        <TableCell>{a.tecnico}</TableCell>
                                        <TableCell>{a.municipio}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                 </div>
            </CardContent>
        </Card>
    );
}
