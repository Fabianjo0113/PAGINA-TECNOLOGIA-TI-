
"use client";

import { Card } from '@/components/ui/card';
import type { InventarioEquipoData } from '@/lib/schema';
import { cn } from '@/lib/utils';
import { Laptop, Monitor, Printer, Scan, Cpu, Server, Package, User, MapPin, MoreHorizontal, Link as LinkIcon } from 'lucide-react';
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

export function EquipoCard({ equipo, onSelect }: EquipoCardProps) {
    const DeviceIcon = getIconForDeviceType(equipo.tipo);
    const displayName = equipo.nombreEquipo || equipo.nombre;

    const numPerifericos = equipo.dispositivosAdicionales?.length || 0;
    const textoAccesorios = numPerifericos > 0 ? `${numPerifericos} Accesorios` : "Solo Equipo";
    const claseBadge = numPerifericos > 0 ? "badge-info" : "badge-warning";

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
                <span className={cn("badge-estado", claseBadge)}>
                    <LinkIcon className="h-3 w-3 mr-1.5" /> {textoAccesorios}
                </span>
                
                <button className="btn-ver" onClick={(e) => { e.stopPropagation(); onSelect(); }}>Ver Combo Completo</button>
            </div>
        </div>
    );
}
