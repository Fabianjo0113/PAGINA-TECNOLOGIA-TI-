

"use client";

import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import type { InventarioEquipoData } from '@/lib/schema';
import { cn } from '@/lib/utils';
import { Laptop, Monitor, Printer, Scan, Cpu, Server, Package, User, MapPin, MoreHorizontal, Link as LinkIcon, Image as ImageIcon } from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import NextImage from 'next/image';
import { SubirEvidencia } from '@/components/subir-evidencia';
import { useInventory } from '@/contexts/inventory-context';

interface EquipoCardProps {
    equipo: InventarioEquipoData;
    onSelect: () => void;
}

const getIconForDeviceType = (type?: string) => {
    if (!type) return Package;
    const lowerType = type.toLowerCase();
    if (lowerType.includes('laptop') || lowerType.includes('portatil')) return Laptop;
    if (lowerType.includes('escritorio') || lowerType.includes('todo en uno') || lowerType.includes('monitor')) return Monitor;
    if (lowerType.includes('impresora')) return Printer;
    if (lowerType.includes('escaner')) return Scan;
    if (lowerType.includes('servidor')) return Server;
    if (lowerType.includes('cpu')) return Cpu;
    return Package;
};

// Based on the user's request, this will determine the badge color
const obtenerClaseEstado = (estado?: string): string => {
    if (!estado) return 'bg-gray-400';
    const e = estado.toUpperCase();
    if (e === 'ASIGNADO' || e === 'ACTIVO') return 'bg-green-500';
    if (e.includes('BODEGA')) return 'bg-gray-500';
    if (e.includes('DIAGNÓSTICO') || e.includes('REPARACIÓN')) return 'bg-yellow-500';
    if (e.includes('TRÁNSITO')) return 'bg-blue-500';
    if (e.includes('BAJA') || e.includes('HURTADO')) return 'bg-red-500';
    return 'bg-slate-500'; // Default for other states
};


export function EquipoCard({ equipo, onSelect }: EquipoCardProps) {
    const DeviceIcon = getIconForDeviceType(equipo.tipo);
    const displayName = equipo.nombreEquipo || equipo.nombre;
    const imageUrl = equipo.fotoUrl;
    const estado = equipo.estado || 'Indefinido';
    const { refreshProducts } = useInventory();

    return (
        <Card onClick={onSelect} className="overflow-hidden flex flex-col h-full cursor-pointer group hover:border-primary transition-colors">
            <CardHeader className="p-0">
                <div className="aspect-square bg-muted flex items-center justify-center relative">
                    {imageUrl ? (
                        <NextImage 
                            src={imageUrl} 
                            alt={displayName || 'Imagen del equipo'} 
                            fill 
                            className="object-cover group-hover:scale-105 transition-transform"
                        />
                    ) : (
                        <DeviceIcon className="w-12 h-12 text-muted-foreground/50" />
                    )}
                    <Badge className={cn("absolute top-2 right-2 border-none text-white text-[10px] px-1.5 py-0.5 h-auto", obtenerClaseEstado(estado))}>
                        {estado}
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="p-3 flex-grow">
                <h3 className="font-bold text-sm text-foreground truncate group-hover:text-primary">{displayName || "Sin Nombre"}</h3>
                <p className="text-xs text-gray-500">Serial: {equipo.serial || 'N/A'}</p>
                <p className="text-[10px] text-gray-400 mt-0.5">ID: {equipo.placa || equipo.activoFijo || 'N/A'}</p>
            </CardContent>
             <CardFooter className="p-3 pt-0 flex-col items-start gap-2">
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground w-full">
                    <User className="h-3 w-3" />
                    <span className="truncate">{equipo.usuarioAsignado || 'Sin asignar'}</span>
                </div>
                <div className="w-full mt-1" onClick={(e) => e.stopPropagation()}>
                    <SubirEvidencia 
                        activoId={equipo.id!} 
                        initialFotoUrl={equipo.fotoUrl}
                        onUploadSuccess={refreshProducts} 
                    />
                </div>
            </CardFooter>
        </Card>
    );
}
