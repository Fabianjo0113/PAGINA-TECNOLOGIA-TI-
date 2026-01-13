
"use client";

import { Card } from '@/components/ui/card';
import type { InventarioEquipoData } from '@/lib/schema';
import { cn } from '@/lib/utils';
import { Laptop, Monitor, Printer, Scan, Cpu, Server, Package, User, MapPin, MoreHorizontal } from 'lucide-react';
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

const getStatusBadgeClass = (status?: string): string => {
    if (!status) return "badge-disponible";
    const s = status.toLowerCase();
    if (s.includes("activo")) return "badge-activo";
    if (s.includes("bodega")) return "badge-disponible";
    if (s.includes("falla") || s.includes("baja")) return "badge-falla";
    if (s.includes("reparacion") || s.includes("mantenimiento")) return "badge-reparacion";
    return "badge-disponible";
};

export function EquipoCard({ equipo, onSelect }: EquipoCardProps) {
    const DeviceIcon = getIconForDeviceType(equipo.tipo);
    const statusClass = getStatusBadgeClass(equipo.estado);
    const displayName = equipo.nombreEquipo || equipo.nombre;

    return (
        <div className="card-equipo" onClick={onSelect}>
            <div className="card-header-custom">
                <div className="icono-container">
                    <DeviceIcon className="h-5 w-5" /> 
                </div>
                <div className="menu-acciones">
                     <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground">
                        <MoreHorizontal className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            <div className="card-body-custom">
                <h3 className="equipo-nombre">
                    {displayName || "Sin Nombre"}
                </h3>
                <p className="equipo-serial">
                    S/N: {equipo.serial || 'N/A'}
                </p>
                
                <div className="info-extra">
                    <span><User className="h-3 w-3 text-slate-400" /> {equipo.usuarioAsignado || 'Sin asignar'}</span>
                    <span><MapPin className="h-3 w-3 text-slate-400" /> {equipo.ubicacion || 'Sin ubicación'}</span>
                </div>
            </div>

            <div className="card-footer-custom">
                <span className={cn("badge-estado", statusClass)}>
                    {equipo.estado || 'Disponible'}
                </span>
                
                <button className="btn-ver" onClick={onSelect}>Ver Detalles</button>
            </div>
        </div>
    );
}
