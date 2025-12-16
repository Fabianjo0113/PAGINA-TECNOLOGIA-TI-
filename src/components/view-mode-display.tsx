
"use client";

import React, { useState, useEffect } from 'react';
import type { InventarioEquipoData, ActaData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Laptop, Monitor, Printer, Scan, Cpu, Server, Package, User, MapPin, Building, Calendar, ShieldCheck, Info, MemoryStick, History, Eye, QrCode, X, Bot, Loader2, FileText, Pencil } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { findActas } from '@/lib/actions';
import Link from 'next/link';
import { es } from 'date-fns/locale';
import QRCode from 'qrcode.react';
import Barcode from 'react-barcode';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { ScrollArea } from './ui/scroll-area';
import { InventarioForm } from './inventario-form';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import { analyzeEquipment } from '@/ai/flows/analyze-equipment-flow';
import { Skeleton } from './ui/skeleton';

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
        <div className="flex flex-col h-full">
             <header className="p-4 border-b flex justify-between items-center bg-muted/30">
                <h2 className="text-lg font-semibold">Detalles del Equipo</h2>
                <div className="flex items-center gap-2">
                    <Dialog>
                        <DialogTrigger asChild>
                            <Button variant="outline" size="sm"><QrCode className="mr-2 h-4 w-4"/>Generar Códigos</Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader><DialogTitle>Códigos del Equipo</DialogTitle></DialogHeader>
                            <div className="flex flex-col items-center gap-6 py-4">
                                <QRCode value={qrValue} size={128} />
                                {item.serial && <Barcode value={item.serial} width={1.5} height={50} fontSize={14} />}
                            </div>
                        </DialogContent>
                    </Dialog>
                    <Button variant="default" size="sm" onClick={() => setIsEditing(true)}>
                        <Pencil className="h-3 w-3 mr-2" />
                        Editar
                    </Button>
                </div>
             </header>
             <ScrollArea className="flex-grow">
                <div className="p-4 space-y-4">
                    <div className="flex flex-col items-center p-6 rounded-xl">
                        <div className="p-3 bg-muted rounded-md border text-primary">
                            <DeviceIcon className="h-8 w-8" />
                        </div>
                        <h3 className="font-bold text-lg text-center mt-3">{item.nombreEquipo}</h3>
                        <div className="flex items-center gap-2 mt-1">
                            <Badge variant={item.estado === 'Activo' ? 'default' : 'destructive'} className={item.estado === 'Activo' ? 'bg-green-100 text-green-700' : ''}>{item.estado}</Badge>
                            <Badge variant="outline">{item.tipo}</Badge>
                        </div>
                    </div>
                    
                    <div className="ai-insight-card p-4">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="text-lg">✨</span>
                            <span className="text-xs font-bold text-primary uppercase tracking-wider">Análisis del Asistente</span>
                        </div>
                        {loadingAnalysis ? (
                            <div className="space-y-2">
                                <div className="h-3 w-full shimmer rounded"></div>
                                <div className="h-3 w-4/5 shimmer rounded"></div>
                            </div>
                        ) : (
                             <p className="text-sm text-foreground/90 leading-relaxed typing-text" style={{'--animation-duration': `${Math.max(1, aiAnalysis.length / 50)}s`} as React.CSSProperties}>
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
                         <AccordionItem value="item-4">
                            <AccordionTrigger>Historial de Mantenimientos</AccordionTrigger>
                            <AccordionContent className="pt-2">
                                {loadingHistory ? (
                                    <p>Cargando historial...</p>
                                ) : maintenanceHistory.length > 0 ? (
                                    <Table>
                                        <TableHeader><TableRow><TableHead>Acta</TableHead><TableHead>Fecha</TableHead><TableHead>Técnico</TableHead><TableHead className="text-right">Acción</TableHead></TableRow></TableHeader>
                                        <TableBody>
                                            {maintenanceHistory.map(acta => (
                                                <TableRow key={acta.id}><TableCell>{acta.consecutivo}</TableCell><TableCell>{acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento), 'dd/MM/yyyy', { locale: es }) : 'N/A'}</TableCell><TableCell>{acta.firmaEntregaNombre}</TableCell><TableCell className="text-right"><Button variant="ghost" size="icon" asChild><Link href={`/actas/${acta.id}`}><Eye className="h-4 w-4"/></Link></Button></TableCell></TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                ) : (
                                    <p className="text-sm text-muted-foreground p-4 text-center">No se ha encontrado historial de mantenimiento.</p>
                                )}
                            </AccordionContent>
                         </AccordionItem>
                    </Accordion>
                </div>
             </ScrollArea>
              <div className="p-4 border-t">
                  <Button className="w-full bg-primary hover:bg-primary/90">
                      <FileText className="mr-2 h-4 w-4" />
                      Generar Reporte Técnico
                  </Button>
              </div>
        </div>
    )
}
