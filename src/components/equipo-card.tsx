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
                <div className="aspect-[4/3] bg-muted flex items-center justify-center relative">
                    {imageUrl ? (
                        <NextImage 
                            src={imageUrl} 
                            alt={displayName || 'Imagen del equipo'} 
                            fill 
                            className="object-cover group-hover:scale-105 transition-transform"
                        />
                    ) : (
                        <DeviceIcon className="w-16 h-16 text-muted-foreground/30" />
                    )}
                    <Badge className={cn("absolute top-2 right-2 border-none text-white", obtenerClaseEstado(estado))}>
                        {estado}
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="p-4 flex-grow flex flex-col">
                <h3 className="font-bold text-base text-foreground truncate group-hover:text-primary mb-2">{displayName || "Sin Nombre"}</h3>
                
                <div className="flex justify-between text-xs text-muted-foreground">
                    <div className="flex items-baseline gap-1">
                        <span className="font-medium text-gray-500">S/N:</span>
                        <span className="font-mono truncate">{equipo.serial || 'N/A'}</span>
                    </div>
                    <div className="flex items-baseline gap-1">
                        <span className="font-medium text-gray-500">Placa:</span>
                        <span className="font-mono truncate">{equipo.placa || equipo.activoFijo || 'N/A'}</span>
                    </div>
                </div>
                
                <div className="flex-grow"></div>

                <div className="mt-3 pt-3 border-t border-dashed space-y-1.5">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground w-full">
                        <User className="h-4 w-4 shrink-0" />
                        <span className="truncate">{equipo.usuarioAsignado || 'Sin asignar'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground w-full">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">{equipo.ubicacion || 'Sin ubicación'}</span>
                    </div>
                </div>
            </CardContent>
             <CardFooter className="p-3 pt-0">
                <div className="w-full" onClick={(e) => e.stopPropagation()}>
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
