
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

const statusColors: Record<string, string> = {
  'Activo': 'bg-green-100 text-green-800 border-green-200',
  'En bodega': 'bg-blue-100 text-blue-800 border-blue-200',
  'En reparación': 'bg-yellow-100 text-yellow-800 border-yellow-200',
  'Baja': 'bg-red-100 text-red-800 border-red-200',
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
                    <Badge variant="outline" className={cn("text-xs", statusColors[equipo.estado || ''] || 'bg-gray-100')}>
                        {equipo.estado}
                    </Badge>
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
