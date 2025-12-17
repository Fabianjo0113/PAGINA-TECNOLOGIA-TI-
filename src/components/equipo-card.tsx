
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { InventarioEquipoData } from '@/lib/schema';
import { cn } from '@/lib/utils';
import { Laptop, Monitor, Printer, Scan, Cpu, Server, Package, User, MapPin } from 'lucide-react';

interface EquipoCardProps {
    equipo: InventarioEquipoData;
    onSelect: () => void;
}

const getIconForDeviceType = (type?: string) => {
    if (!type) return Package;
    const lowerType = type.toLowerCase();
    if (lowerType.includes('laptop') || lowerType.includes('portatil')) return Laptop;
    if (lowerType.includes('escritorio') || lowerType.includes('todo en uno')) return Monitor;
    if (lowerType.includes('impresora')) return Printer;
    if (lowerType.includes('escaner')) return Scan;
    if (lowerType.includes('servidor')) return Server;
    if (lowerType.includes('cpu')) return Cpu;
    return Package;
};

const getStatusClass = (status?: string): string => {
    if (!status) return "status-n_a";
    const s = status.toLowerCase();
    if (s.includes("activo")) return "status-activo";
    if (s.includes("falla") || s.includes("baja")) return "status-falla";
    if (s.includes("mantenimiento") || s.includes("en reparación")) return "status-mantenimiento";
    return "status-n_a";
};

export function EquipoCard({ equipo, onSelect }: EquipoCardProps) {
    const DeviceIcon = getIconForDeviceType(equipo.tipo);

    return (
        <Card 
            className="flex flex-col h-full overflow-hidden transition-all duration-300 hover:shadow-lg hover:border-primary cursor-pointer group"
            onClick={onSelect}
        >
            <CardHeader className="p-4">
                <div className="flex justify-between items-start">
                    <div className="p-3 bg-muted rounded-md">
                        <DeviceIcon className="h-6 w-6 text-primary" />
                    </div>
                    <div className={cn("status-badge", getStatusClass(equipo.estado))}>
                        {equipo.estado}
                    </div>
                </div>
                <CardTitle className="text-base pt-2 line-clamp-2 group-hover:text-primary">{equipo.nombreEquipo}</CardTitle>
                <CardDescription className="text-xs">{equipo.tipo}</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0 text-xs text-muted-foreground flex-grow space-y-2">
                 <div className="flex items-start gap-2">
                    <User className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{equipo.usuarioAsignado || 'Sin asignar'}</span>
                </div>
                <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{equipo.ubicacion || 'Sin ubicación'}</span>
                </div>
            </CardContent>
        </Card>
    );
}
