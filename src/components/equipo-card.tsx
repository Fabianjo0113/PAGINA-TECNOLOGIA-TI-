
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { InventarioEquipoData } from '@/lib/schema';
import { cn } from '@/lib/utils';
import { Laptop, Monitor, Printer, Scan, Cpu, Server, Package, User, MapPin, MoreHorizontal, Eye } from 'lucide-react';
import { Button } from './ui/button';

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
    if (!status) return "bg-gray-400";
    const s = status.toLowerCase();
    if (s.includes("activo")) return "bg-green-500";
    if (s.includes("falla") || s.includes("baja")) return "bg-red-500";
    if (s.includes("reparacion") || s.includes("mantenimiento")) return "bg-yellow-500";
    return "bg-gray-400";
};

export function EquipoCard({ equipo, onSelect }: EquipoCardProps) {
    const DeviceIcon = getIconForDeviceType(equipo.tipo);
    const statusClass = getStatusClass(equipo.estado);
    const displayName = equipo.nombreEquipo || equipo.nombre;

    return (
        <div className="card-standard group" onClick={onSelect}>
            <div className="flex flex-col flex-grow">
                <div className="card-header-custom p-3 flex justify-between items-start">
                    <div className="icono-container bg-primary/10 text-primary p-2 rounded-full">
                        <DeviceIcon className="h-6 w-6" /> 
                    </div>
                    <div className="menu-acciones">
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground">
                            <MoreHorizontal className="h-4 w-4" />
                        </Button>
                    </div>
                </div>

                <div className="card-body-custom px-3 pb-3 flex-grow">
                    <h3 className="equipo-nombre font-bold text-sm text-foreground truncate group-hover:text-primary transition-colors">
                        {displayName || "Sin Nombre"}
                    </h3>
                    <p className="equipo-serial text-xs text-muted-foreground font-mono">
                        S/N: {equipo.serial || 'N/A'}
                    </p>
                    
                    <div className="info-extra mt-2 pt-2 border-t border-dashed space-y-1 text-xs">
                        <span className="flex items-center gap-1.5 text-muted-foreground">
                            <User className="h-3 w-3" /> 
                            {equipo.usuarioAsignado || 'Sin asignar'}
                        </span>
                        <span className="flex items-center gap-1.5 text-muted-foreground">
                            <MapPin className="h-3 w-3" />
                            {equipo.ubicacion || 'Sin ubicación'}
                        </span>
                    </div>
                </div>

                <div className="card-footer-custom p-3 flex justify-between items-center bg-muted/50 border-t">
                    <Badge variant="secondary" className={cn("text-xs", statusClass, "text-white")}>
                        {equipo.estado}
                    </Badge>
                    
                    <Button variant="outline" size="xs" onClick={onSelect}>
                        Ver Detalles
                    </Button>
                </div>
            </div>
        </div>
    );
}

    