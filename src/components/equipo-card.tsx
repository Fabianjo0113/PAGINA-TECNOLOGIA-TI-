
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
        <div className="card-interactiva" onClick={onSelect}>
            <h3 style={{ color: 'var(--azul-mutualser)' }}>{equipo.nombreEquipo}</h3>
            <p>Asignado a: {equipo.usuarioAsignado || 'N/A'}</p>
            <span className="btn-mutualser">Ver Detalles</span>
        </div>
    );
}
