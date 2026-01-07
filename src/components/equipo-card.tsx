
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
    if (s.includes("reparacion") || s.includes("mantenimiento")) return "status-mantenimiento";
    return "status-n_a";
};

export function EquipoCard({ equipo, onSelect }: EquipoCardProps) {
    const DeviceIcon = getIconForDeviceType(equipo.tipo);
    const statusClass = getStatusClass(equipo.estado);
    const displayName = equipo.nombreEquipo || equipo.nombre;

    return (
        <div className="card-standard" onClick={onSelect}>
            <div className={cn("card-status-bar", statusClass)}></div>
            <div className="card-body-standard">
                <div className="card-info-user">
                    <div className="avatar-circle"><DeviceIcon className="h-5 w-5"/></div>
                    <div>
                        <h4 className="card-user-name">{displayName || "Sin Nombre"}</h4>
                        <span className="card-user-role">{equipo.usuarioAsignado || 'Sin asignar'}</span>
                    </div>
                </div>
                 <div className="card-info-route">
                    <div className="card-route-path">S/N: {equipo.serial || 'N/A'}</div>
                    <div className="card-route-date">{equipo.ubicacion}</div>
                </div>
                 <div className="card-status-badge">{equipo.estado}</div>
            </div>
        </div>
    );
}

    