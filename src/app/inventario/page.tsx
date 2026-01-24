
"use client";

import { useState } from 'react';
import { findInventarioBySerial, findChildrenByParentId } from '@/lib/actions/inventory';
import type { InventarioEquipoData } from '@/lib/schema';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Search, Loader2, Computer, Monitor, Printer, Scan, Phone, Package, User, MapPin } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { AppShell } from '@/components/app-shell';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';

type Equipo = InventarioEquipoData & { id: string };

function InventarioSearchPage() {
    const [serial, setSerial] = useState('');
    const [equipoPadre, setEquipoPadre] = useState<Equipo | null>(null);
    const [perifericos, setPerifericos] = useState<Equipo[]>([]);
    const [buscando, setBuscando] = useState(false);
    const [mensaje, setMensaje] = useState('');

    const _consultarInventario = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!serial.trim()) return;

        setBuscando(true);
        setMensaje('');
        setEquipoPadre(null);
        setPerifericos([]);

        try {
            const padre = await findInventarioBySerial(serial.trim());

            if (!padre) {
                setMensaje(`❌ No encontré ningún equipo con serial '${serial.trim()}'`);
                setBuscando(false);
                return;
            }

            setEquipoPadre(padre);

            const parentId = padre.placa || padre.serial; 
            if (parentId) {
                const sanitizedParentId = parentId.replace(/[^a-zA-Z0-9-_]/g, '').trim();
                const hijos = await findChildrenByParentId(sanitizedParentId);
                setPerifericos(hijos);
            }
            
        } catch (error: any) {
            console.error(error);
            setMensaje('Error consultando la base de datos: ' + error.message);
        } finally {
            setBuscando(false);
        }
    };
    
    const getIconForDeviceType = (type?: string) => {
        if (!type) return <Package size={30} className="text-gray-500" />;
        const lowerType = type.toLowerCase();
        if (lowerType.includes('laptop') || lowerType.includes('portatil')) return <Computer size={30} className="text-blue-500" />;
        if (lowerType.includes('escritorio') || lowerType.includes('todo en uno')) return <Computer size={30} className="text-blue-500" />;
        if (lowerType.includes('monitor')) return <Monitor size={30} className="text-gray-500" />;
        if (lowerType.includes('impresora')) return <Printer size={30} className="text-gray-500" />;
        if (lowerType.includes('escaner')) return <Scan size={30} className="text-gray-500" />;
        if (lowerType.includes('telefono')) return <Phone size={30} className="text-gray-500" />;
        return <Package size={30} className="text-gray-500" />;
    };

    return (
        <div className="w-full space-y-6">
            <PageHeader title="🔍 Consulta de Activos y Periféricos" description="Busca un equipo por su número de serial para ver su información y los dispositivos asociados."/>
            
            <form onSubmit={_consultarInventario} className="flex gap-2">
                <Input
                    type="text"
                    value={serial}
                    onChange={(e) => setSerial(e.target.value)}
                    placeholder="Escanear o digitar Serial (Ej: 5N354Z2)"
                    className="h-11 text-base"
                />
                <Button type="submit" className="h-11" disabled={buscando}>
                    {buscando ? <Loader2 className="animate-spin mr-2"/> : <Search className="mr-2 h-4 w-4"/>}
                    Consultar
                </Button>
            </form>

            {mensaje && <p className="text-red-500 text-sm">{mensaje}</p>}
            {buscando && <div className="flex justify-center py-8"><Loader2 className="animate-spin h-8 w-8 text-primary"/></div>}

            {equipoPadre && (
                <div className="space-y-6 animate-in fade-in-50">
                    <Card className="bg-muted/50 border-border shadow-md">
                         <CardHeader>
                            <CardTitle className="flex items-center gap-3">
                                {getIconForDeviceType(equipoPadre.tipo)}
                                <span className="text-xl">{equipoPadre.tipo} - {equipoPadre.marca}</span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3 text-sm">
                            <p><strong>Serial:</strong> {equipoPadre.serial}</p>
                            <p><strong>Modelo:</strong> {equipoPadre.modelo}</p>
                            <div className="flex items-center gap-2 text-muted-foreground"><MapPin className="h-4 w-4"/><span>{equipoPadre.ubicacion || 'N/A'} - {equipoPadre.regional || 'N/A'}</span></div>
                            <div className="flex items-center gap-2 text-muted-foreground"><User className="h-4 w-4"/><span>{equipoPadre.usuarioAsignado || 'Sin asignar'}</span></div>
                        </CardContent>
                    </Card>

                    <div>
                        <h3 className="text-lg font-bold mb-2">🔌 Periféricos Conectados ({perifericos.length})</h3>
                        {perifericos.length === 0 ? (
                            <p className="text-muted-foreground text-sm italic">No tiene periféricos vinculados.</p>
                        ) : (
                            <div className="space-y-2">
                                {perifericos.map((p, index) => (
                                    <Card key={index}>
                                        <CardContent className="p-3 flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                {getIconForDeviceType(p.tipo)}
                                                <div>
                                                    <p className="font-semibold text-sm">{p.tipo} {p.marca}</p>
                                                    <p className="text-xs text-muted-foreground">Serial: {p.serial}</p>
                                                </div>
                                            </div>
                                            <Badge variant="outline">Conectado</Badge>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}


export default function InventarioPage() {
    return (
        <AppShell>
            <InventarioSearchPage />
        </AppShell>
    )
}
