
"use client";

import React, { useState, useEffect } from 'react';
import type { InventarioEquipoData, ActaData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Laptop, Monitor, Printer, Scan, Cpu, Server, Package, Pencil, User, MapPin, Building, Calendar, ShieldCheck, Info, MemoryStick, History, Eye, QrCode, X, Bot, Loader2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { findActas } from '@/lib/actions';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import Link from 'next/link';
import { es } from 'date-fns/locale';
import QRCode from 'qrcode.react';
import Barcode from 'react-barcode';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { ScrollArea } from './ui/scroll-area';
import { InventarioForm } from './inventario-form';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import { analyzeEquipment } from '@/ai/flows/analyze-equipment-flow';

interface ViewModeDisplayProps {
    item: Partial<InventarioEquipoData & { id: string }>;
    onSuccess: () => void;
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

export function ViewModeDisplay({ item, onSuccess }: ViewModeDisplayProps) {
    const DeviceIcon = getIconForDeviceType(item.tipo);
    const [maintenanceHistory, setMaintenanceHistory] = useState<ActaData[]>([]);
    const [loadingHistory, setLoadingHistory] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [aiAnalysis, setAiAnalysis] = useState<string>('');
    const [loadingAnalysis, setLoadingAnalysis] = useState(true);
    
    useEffect(() => {
        async function fetchDetails() {
            if (item.serial) {
                setLoadingHistory(true);
                const history = await findActas(item.serial);
                setMaintenanceHistory(history as ActaData[]);
                setLoadingHistory(false);
            }
            
            setLoadingAnalysis(true);
            try {
                const analysis = await analyzeEquipment({
                    nombre: item.nombreEquipo,
                    serial: item.serial,
                    sede: item.ubicacion,
                    area: item.area,
                    usuario: item.usuarioAsignado
                });
                setAiAnalysis(analysis);
            } catch (error) {
                console.error("AI Analysis failed:", error);
                setAiAnalysis("No se pudo generar el análisis en este momento.");
            } finally {
                setLoadingAnalysis(false);
            }
        }
        fetchDetails();
    }, [item]);


    const formatDate = (date: any) => {
        if (!date) return null;
        try {
            return format(new Date(date), 'dd/MM/yyyy');
        } catch {
            return "Fecha inválida";
        }
    };
    
    const qrValue = item.id ? `${window.location.origin}/inventario/${item.id}` : 'No ID';

    const handleSuccess = () => {
        setIsEditing(false); 
        onSuccess(); 
    }

    if (isEditing) {
        return (
            <div className="flex flex-col h-full bg-background rounded-lg">
                <header className="p-6 border-b">
                    <div className="flex justify-between items-center">
                        <h2 className="text-xl font-bold">Editando Equipo</h2>
                        <Button variant="ghost" size="icon" onClick={() => setIsEditing(false)}>
                            <X className="h-5 w-5" />
                        </Button>
                    </div>
                </header>
                <ScrollArea className="flex-grow">
                    <div className="p-6">
                        <InventarioForm
                            initialData={item as InventarioEquipoData & { id: string }}
                            onSuccess={handleSuccess}
                            onCancel={() => setIsEditing(false)}
                        />
                    </div>
                </ScrollArea>
            </div>
        )
    }

    return (
        <div className="flex flex-col h-full bg-transparent">
            <header className="sticky top-0 bg-background/80 backdrop-blur-sm z-10 p-4 border-b">
                <div className="flex items-start gap-4">
                    <div className="p-3 bg-muted rounded-md border">
                        <DeviceIcon className="h-8 w-8 text-primary" />
                    </div>
                    <div className="flex-1">
                        <h2 className="text-xl font-bold">{item.nombreEquipo}</h2>
                        <div className="flex items-center gap-2">
                            <Badge variant="outline">{item.tipo}</Badge>
                            <Badge variant={item.estado === 'Activo' ? 'default' : 'destructive'} className={item.estado === 'Activo' ? 'bg-green-100 text-green-700' : ''}>{item.estado}</Badge>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <Dialog>
                            <DialogTrigger asChild>
                                <Button variant="outline" size="icon">
                                    <QrCode className="h-4 w-4" />
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-md">
                                <DialogHeader>
                                    <DialogTitle className="text-center">Códigos de Identificación</DialogTitle>
                                </DialogHeader>
                                <div className="flex flex-col items-center justify-center p-4 gap-6">
                                    <QRCode value={qrValue} size={256} level="H" />
                                    {item.serial && (
                                        <div className="flex flex-col items-center">
                                            <Barcode value={item.serial} height={50} width={1.5} fontSize={12} />
                                            <p className="text-xs text-muted-foreground mt-1">Serial: {item.serial}</p>
                                        </div>
                                    )}
                                </div>
                                <p className="text-xs text-center text-muted-foreground break-all">{qrValue}</p>
                            </DialogContent>
                        </Dialog>
                        <Button onClick={() => setIsEditing(true)} size="icon">
                            <Pencil className="h-4 w-4"/>
                        </Button>
                    </div>
                </div>
            </header>
             <ScrollArea className="flex-grow">
                <div className="p-4 space-y-4">
                   <div className="grid grid-cols-2 gap-4">
                        <div className="bg-white p-3 border rounded-lg">
                          <p className="text-gray-500 text-xs uppercase">Serial</p>
                          <p className="font-semibold">{item.serial || 'N/A'}</p>
                        </div>
                        <div className="bg-white p-3 border rounded-lg">
                          <p className="text-gray-500 text-xs uppercase">Sede</p>
                          <p className="font-semibold">{item.ubicacion || 'N/A'}</p>
                        </div>
                    </div>
                    
                    <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-r-lg">
                        <div className="flex items-center mb-2">
                          <Bot className="text-blue-800 h-5 w-5 mr-2"/>
                          <h4 className="font-bold text-blue-800 text-sm">Análisis del Asistente</h4>
                        </div>
                        {loadingAnalysis ? (
                            <div className="flex items-center gap-2 text-sm text-blue-900 italic">
                                <Loader2 className="h-4 w-4 animate-spin"/>
                                <span>Analizando...</span>
                            </div>
                        ) : (
                            <p className="text-sm text-blue-900 italic">
                                {aiAnalysis}
                            </p>
                        )}
                    </div>

                    <Accordion type="single" collapsible className="w-full" defaultValue="item-1">
                        <AccordionItem value="item-1">
                            <AccordionTrigger>Asignación y Ubicación</AccordionTrigger>
                            <AccordionContent className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 text-sm pt-4">
                                <InfoRow label="Usuario Asignado" value={item.usuarioAsignado} icon={User} className="md:col-span-2" />
                                <InfoRow label="Cédula" value={item.cedula} />
                                <InfoRow label="Regional" value={item.regional} icon={MapPin}/>
                                <InfoRow label="Ubicación / Sede" value={item.ubicacion} icon={Building} />
                                <InfoRow label="Área / Dependencia" value={item.area} />
                            </AccordionContent>
                        </AccordionItem>
                        {item.dispositivosAdicionales && item.dispositivosAdicionales.length > 0 && (
                            <AccordionItem value="item-2">
                                <AccordionTrigger>Dispositivos Adicionales</AccordionTrigger>
                                <AccordionContent className="pt-4 space-y-3">
                                    {item.dispositivosAdicionales.map((device, index) => {
                                        const DeviceIcon = getIconForDeviceType(device.tipo);
                                        return (
                                            <div key={index} className="p-3 border rounded-md bg-muted/50">
                                                <div className="flex items-center gap-2 font-semibold mb-2">
                                                    <DeviceIcon className="h-4 w-4 text-primary" />
                                                    <span>{device.tipo || 'Dispositivo'}</span>
                                                </div>
                                                <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-1 text-xs">
                                                    <InfoRow label="Marca" value={device.marca} />
                                                    <InfoRow label="Modelo" value={device.modelo} />
                                                    <InfoRow label="Serial" value={device.serial} />
                                                    <InfoRow label="Placa" value={device.placa} />
                                                </div>
                                            </div>
                                        )
                                    })}
                                </AccordionContent>
                            </AccordionItem>
                        )}
                         <AccordionItem value="item-3">
                            <AccordionTrigger>Especificaciones y Fechas</AccordionTrigger>
                             <AccordionContent className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 text-sm pt-4">
                                <InfoRow label="Sistema Operativo" value={item.sistemaOperativo} />
                                <InfoRow label="Procesador" value={item.processorType} icon={Cpu}/>
                                <InfoRow label="Memoria RAM" value={item.memoria} icon={MemoryStick} />
                                <InfoRow label="Dirección IP" value={item.ip} />
                                <InfoRow label="Fecha de Compra" value={formatDate(item.fechaCompra)} icon={Calendar}/>
                                <InfoRow label="Vencimiento Garantía" value={formatDate(item.fechaGarantia)} icon={ShieldCheck}/>
                                <InfoRow label="Observaciones" value={item.observaciones} icon={Info} fullWidth />
                                <InfoRow label="Notas Internas" value={item.notas} fullWidth />
                            </AccordionContent>
                         </AccordionItem>
                    </Accordion>
                    
                    <div>
                        <h3 className="font-semibold text-lg mt-6 mb-2 flex items-center gap-2"><History className="h-5 w-5"/> Historial de Mantenimientos</h3>
                        {loadingHistory ? (
                            <p>Cargando historial...</p>
                        ) : maintenanceHistory.length > 0 ? (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Acta</TableHead>
                                        <TableHead>Fecha</TableHead>
                                        <TableHead>Técnico</TableHead>
                                        <TableHead className="text-right">Acción</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {maintenanceHistory.map(acta => (
                                        <TableRow key={acta.id}>
                                            <TableCell>{acta.consecutivo}</TableCell>
                                            <TableCell>{acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento), 'dd/MM/yyyy', { locale: es }) : 'N/A'}</TableCell>
                                            <TableCell>{acta.firmaEntregaNombre}</TableCell>
                                            <TableCell className="text-right"><Button variant="outline" size="sm" asChild><Link href={`/actas/${acta.id}`}><Eye className="h-4 w-4"/></Link></Button></TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        ) : (
                            <p className="text-sm text-muted-foreground">No se ha encontrado historial de mantenimiento para este equipo.</p>
                        )}
                    </div>
                </div>
            </ScrollArea>
        </div>
    )
}
