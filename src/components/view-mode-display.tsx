
"use client";

import React, { useState } from 'react';
import type { InventarioEquipoData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Laptop, Monitor, Printer, Scan, Cpu, Server, Package, Pencil, User, MapPin, Building, Calendar, ShieldCheck, Info, Settings, MemoryStick } from 'lucide-react';

interface ViewModeDisplayProps {
    item: Partial<InventarioEquipoData>;
    onModeChange?: (mode: 'edit') => void;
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

const InfoRow = ({ label, value, icon: Icon, fullWidth = false, className }: { label: string, value: React.ReactNode, icon?: React.ElementType, fullWidth?: boolean, className?: string }) => (
    <div className={cn("flex flex-col space-y-1", fullWidth && "md:col-span-full", className)}>
        <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
            {Icon && <Icon className="h-3.5 w-3.5" />}
            {label}
        </span>
        <span className="text-sm text-foreground break-words">{value || <span className="italic text-muted-foreground">No especificado</span>}</span>
    </div>
);

export function ViewModeDisplay({ item, onModeChange }: ViewModeDisplayProps) {
    const DeviceIcon = getIconForDeviceType(item.tipo);
    const [activeTab, setActiveTab] = useState('general');

    const formatDate = (date: any) => {
        if (!date) return null;
        try {
            return format(new Date(date), 'dd/MM/yyyy');
        } catch {
            return "Fecha inválida";
        }
    };
    
    const renderContent = () => {
        switch(activeTab) {
            case 'general':
                return (
                    <Card>
                        <CardHeader><CardTitle className="text-base">Información del Equipo</CardTitle></CardHeader>
                        <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-x-6 gap-y-4 text-sm">
                            <InfoRow label="Serial" value={item.serial} />
                            <InfoRow label="Placa" value={item.placa} />
                            <InfoRow label="Marca" value={item.marca} />
                            <InfoRow label="Modelo" value={item.modelo} />
                        </CardContent>
                    </Card>
                );
            case 'asignacion':
                return (
                    <Card>
                        <CardHeader><CardTitle className="text-base">Asignación y Ubicación</CardTitle></CardHeader>
                        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4 text-sm">
                            <InfoRow label="Usuario Asignado" value={item.usuarioAsignado} icon={User} className="md:col-span-2" />
                            <InfoRow label="Cédula" value={item.cedula} />
                            <InfoRow label="Regional" value={item.regional} icon={MapPin}/>
                            <InfoRow label="Ubicación / Sede" value={item.ubicacion} icon={Building} />
                            <InfoRow label="Área / Dependencia" value={item.area} />
                        </CardContent>
                    </Card>
                );
            case 'dispositivos':
                 if (!item.dispositivosAdicionales || item.dispositivosAdicionales.length === 0) {
                    return <Card><CardHeader><CardTitle>Dispositivos Adicionales</CardTitle></CardHeader><CardContent><p className="text-muted-foreground text-sm">Este equipo no tiene dispositivos adicionales registrados.</p></CardContent></Card>
                 }
                return (
                    <Card>
                        <CardHeader><CardTitle className="text-base">Dispositivos Adicionales</CardTitle></CardHeader>
                        <CardContent className="space-y-4">
                            {item.dispositivosAdicionales.map((device, index) => {
                                const DeviceIcon = getIconForDeviceType(device.tipo);
                                return (
                                    <div key={index} className="p-4 border rounded-lg bg-muted/50">
                                        <div className="flex items-center gap-3 font-semibold mb-3">
                                            <DeviceIcon className="h-5 w-5 text-primary" />
                                            <span className="text-lg">{device.tipo || 'Dispositivo'}</span>
                                        </div>
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-2 text-sm">
                                            <InfoRow label="Marca" value={device.marca} />
                                            <InfoRow label="Modelo" value={device.modelo} />
                                            <InfoRow label="Serial" value={device.serial} />
                                            <InfoRow label="Placa" value={device.placa} />
                                        </div>
                                    </div>
                                )
                            })}
                        </CardContent>
                    </Card>
                );
            case 'especificaciones':
                 return (
                    <Card>
                        <CardHeader><CardTitle className="text-base">Especificaciones y Fechas</CardTitle></CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-4 text-sm">
                                <InfoRow label="Sistema Operativo" value={item.sistemaOperativo} />
                                <InfoRow label="Procesador" value={item.processorType} icon={Cpu}/>
                                <InfoRow label="Memoria RAM" value={item.memoria} icon={MemoryStick} />
                                <InfoRow label="Dirección IP" value={item.ip} />
                                <InfoRow label="Fecha de Compra" value={formatDate(item.fechaCompra)} icon={Calendar}/>
                                <InfoRow label="Vencimiento Garantía" value={formatDate(item.fechaGarantia)} icon={ShieldCheck}/>
                            </div>
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-4 text-sm">
                                <InfoRow label="Observaciones" value={item.observaciones} icon={Info} className="lg:col-span-1"/>
                                <InfoRow label="Notas Internas" value={item.notas} className="lg:col-span-1"/>
                            </div>
                        </CardContent>
                    </Card>
                 );
            default:
                return null;
        }
    }
    
    const navItems = [
        { id: 'general', label: 'Info. General', icon: Package },
        { id: 'asignacion', label: 'Asignación', icon: User },
        { id: 'dispositivos', label: 'Dispositivos', icon: Cpu },
        { id: 'especificaciones', label: 'Especificaciones', icon: Settings }
    ];

    return (
        <div className="space-y-4">
            <header className="flex items-start gap-4">
                 <Avatar className="h-16 w-16 rounded-md border bg-muted">
                    <AvatarFallback className="rounded-md bg-primary/10 text-primary">
                        <DeviceIcon className="h-8 w-8" />
                    </AvatarFallback>
                </Avatar>
                <div>
                    <h2 className="text-2xl font-bold">{item.nombreEquipo}</h2>
                    <div className="flex items-center gap-2">
                        <Badge variant="outline">{item.tipo}</Badge>
                        <Badge variant="secondary">{item.estado}</Badge>
                    </div>
                </div>
                 {onModeChange && (
                    <Button onClick={() => onModeChange('edit')} size="sm" className="ml-auto">
                        <Pencil className="mr-2 h-4 w-4"/>
                        Editar
                    </Button>
                )}
            </header>
            <Separator />
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <aside className="md:col-span-1">
                     <nav className="flex flex-col gap-2">
                        {navItems.map(navItem => (
                            <Button
                                key={navItem.id}
                                variant={activeTab === navItem.id ? 'secondary' : 'ghost'}
                                className="justify-start gap-2"
                                onClick={() => setActiveTab(navItem.id)}
                            >
                                <navItem.icon className="h-4 w-4" />
                                {navItem.label}
                            </Button>
                        ))}
                    </nav>
                </aside>
                <main className="md:col-span-3">
                    {renderContent()}
                </main>
            </div>
        </div>
    )
}
