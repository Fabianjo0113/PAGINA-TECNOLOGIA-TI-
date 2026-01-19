
"use client";

import React, { useState, useEffect } from 'react';
import type { InventarioEquipoData, ActaData, DispositivoAdicionalData, MantenimientoProgramadoData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format, differenceInDays, isValid } from 'date-fns';
import { Laptop, Monitor, Printer, Scan, Cpu, Server, Package, User, MapPin, Building, Calendar, ShieldCheck, Info, MemoryStick, History, Eye, QrCode, X, Bot, Loader2, FileText, Pencil, Mail, Copy, Check, HeartPulse, Barcode as BarcodeIcon, HardDrive } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { findActas, saveActa } from '@/lib/actions/actas';
import { analyzeEquipment } from '@/ai/flows/analyze-equipment-flow';
import { redactarSolicitudSoporte } from '@/ai/flows/redactar-solicitud-flow';
import Link from 'next/link';
import { es } from 'date-fns/locale';
import QRCode from 'qrcode.react';
import Barcode from 'react-barcode';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { ScrollArea } from "../ui/scroll-area";
import { InventarioForm } from '@/components/inventario-form';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion';
import { Skeleton } from '../ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { Input } from '../ui/input';
import { useRouter } from 'next/navigation';
import { updateInventarioEquipo, getInventarioHistory } from '@/lib/actions/inventory';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { DatePicker } from '../ui/date-picker';
import { Combobox } from '../ui/combobox';
import { regionalData, nomenclatureData, dependenciaOptions } from '@/lib/nomenclatura-data';
import { ActaForm } from '@/components/acta-form';
import { useLanguage } from '@/context/language-context';
import { saveMaintenanceVisit } from '@/lib/actions/maintenance-schedule';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '../ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MantenimientoProgramadoObjectSchema } from '@/lib/schema';
import { generarEtiquetaQR } from '@/lib/app-global';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';


interface ViewModeDisplayProps {
    item: Partial<InventarioEquipoData & { id: string }>;
    onSuccess: () => void;
    onClose: () => void;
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

const SpecCard = ({ title, children, className }: { title: string, children: React.ReactNode, className?: string }) => (
    <div className={cn("border rounded-lg p-3 bg-card shadow-sm", className)}>
        <h5 className="text-xs font-bold text-primary mb-2 uppercase">{title}</h5>
        <div className="text-xs space-y-1 text-muted-foreground">{children}</div>
    </div>
);

const SpecInfo = ({ label, value }: { label: React.ReactNode, value: React.ReactNode }) => (
    <p><strong className="font-medium text-foreground">{label}:</strong> <span dangerouslySetInnerHTML={{ __html: value as string }} /></p>
);

const PeripheralItem = ({ device }: { device: DispositivoAdicionalData }) => {
    const DeviceIcon = getIconForDeviceType(device.tipo);
    return (
        <div className="item-periferico">
            <div className="icono-tipo">
                <DeviceIcon />
            </div>
            <div className="flex-1">
                <p className="font-bold text-sm">{device.tipo}</p>
                <p className="text-xs text-muted-foreground">S/N: {device.serial || 'N/A'} | Placa: {device.placa || 'N/A'}</p>
            </div>
        </div>
    );
};

const TimelineEvent = ({ fecha, tipo_evento, descripcion }: { fecha: string | null, tipo_evento: string, descripcion: string }) => {
    return (
        <div className="relative pl-8 mb-6 border-l-2 border-border">
            <div className="absolute -left-[5px] top-1 w-2.5 h-2.5 bg-primary rounded-full"></div>
            <p className="text-xs text-muted-foreground">{fecha ? format(new Date(fecha), 'dd MMM yyyy, HH:mm', { locale: es }) : 'Fecha no disponible'}</p>
            <h4 className="font-semibold text-sm">{tipo_evento || 'Movimiento'}</h4>
            <p className="text-sm text-muted-foreground">{descripcion}</p>
        </div>
    );
};

export function ViewModeDisplay({ item, onSuccess, onClose }: ViewModeDisplayProps) {
    const { t } = useLanguage();
    const router = useRouter();
    const [isEditing, setIsEditing] = useState(false);
    const { toast } = useToast();
    const [isActaFormOpen, setIsActaFormOpen] = useState(false);
    const [actaInitialData, setActaInitialData] = useState<Partial<ActaData> | null>(null);
    const [isSavingActa, setIsSavingActa] = useState(false);
    const [view, setView] = useState<'details' | 'history'>('details');
    const [history, setHistory] = useState<any[]>([]);
    const [loadingHistory, setLoadingHistory] = useState(false);

    const fetchHistory = async () => {
        if (!item?.id) return;
        setLoadingHistory(true);
        try {
            const [historyData, actasData] = await Promise.all([
                getInventarioHistory(item.id),
                findActas(item.serial || item.placa || item.id)
            ]);
    
            const actasAsHistory = actasData.map(acta => ({
                id: acta.id,
                fecha: acta.fechaMantenimiento || acta.fechaCreacion,
                tipo_evento: "MANTENIMIENTO",
                descripcion: `Acta ${acta.consecutivo} generada.`,
                usuario_admin: acta.firmaEntregaNombre
            }));
    
            const combined = [...historyData, ...actasAsHistory].sort((a,b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
            setHistory(combined);
        } catch(e) {
            console.error(e);
            toast({ title: "Error al cargar historial", description: "No se pudo obtener el historial completo.", variant: "destructive"});
        } finally {
            setLoadingHistory(false);
        }
    };

    const handleViewHistory = () => {
        fetchHistory();
        setView('history');
    };
    
    // --- Lógica de Datos a Prueba de Fallos ---
    const dato = (valor: any) => valor ? valor : '<span class="text-gray-400 italic">---</span>';
    
    const placa = item.placa || item.activoFijo || '';
    
    // --- Cálculo del Estado Real ---
    let estadoReal = item.estado;
    if (!estadoReal || estadoReal === 'NO DEFINIDO') {
        estadoReal = item.usuarioAsignado && item.usuarioAsignado !== 'sin_asignar' ? 'ASIGNADO' : 'EN BODEGA';
    }
    const colorEstado = (estadoReal === 'ASIGNADO' || estadoReal === 'OPERATIVO' || estadoReal === 'Activo') ? '#4caf50' : '#ff9800';

    
    const activarModoEdicion = () => {
        setIsEditing(true);
    };
    
    const handleFormSuccess = () => {
        setIsEditing(false); 
        onSuccess(); 
    };

    const handleCreateActaClick = () => {
        router.push(`/crear-acta?inventarioId=${item.id}`);
        onClose();
    };
    
    const handleSaveActa = async (data: ActaData, status: 'Borrador' | 'Finalizado') => {
        setIsSavingActa(true);
        const result = await saveActa(data);
        setIsSavingActa(false);
        if(result.id) {
            toast({ title: `Acta ${status === 'Borrador' ? 'guardada como borrador' : 'finalizada'}`, description: 'El acta se ha creado exitosamente.' });
            setIsActaFormOpen(false);
            onSuccess(); // Refresh parent
        } else {
            toast({ title: "Error", description: result.error || 'No se pudo guardar el acta.', variant: 'destructive' });
        }
    };

    if (isEditing) {
        return (
            <div className="h-full flex flex-col bg-background">
              <div className="p-6 border-b bg-muted/30">
                  <h2 className="text-xl font-bold">Modo Edición</h2>
                  <p className="text-sm text-muted-foreground">{item.nombreEquipo || item.nombre}</p>
              </div>
              <ScrollArea className="flex-grow">
                   <InventarioForm initialData={item} onSuccess={handleFormSuccess} onCancel={() => setIsEditing(false)} />
              </ScrollArea>
          </div>
        );
    }
    
    return (
        <div className="h-full flex flex-col bg-background">
            <div className="modal-header-pro">
                <Badge style={{ borderColor: colorEstado, backgroundColor: `${colorEstado}20`, color: colorEstado }} className="badge-estado-lg">
                    <span style={{width:'8px', height:'8px', background:colorEstado, borderRadius:'50%', display:'inline-block', marginRight:'5px'}}></span>
                    {estadoReal}
                </Badge>
                <h2 className="modal-title-main">{item.nombreEquipo || item.nombre}</h2>
                <p className="modal-subtitle">PLACA: {placa} | S/N: {item.serial || 'N/A'}</p>
            </div>

            <ScrollArea className="flex-grow">
                <Tabs defaultValue="details" value={view} onValueChange={(v) => setView(v as any)} className="p-6">
                    <TabsList className="mb-4">
                        <TabsTrigger value="details">Detalles</TabsTrigger>
                        <TabsTrigger value="history" onClick={handleViewHistory}>Historial</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="details" className="m-0">
                       <div className="space-y-6">
                            <div className="user-card-pro">
                                <div className="avatar-circle">{(item.usuarioAsignado || 'S/A').split(" ").map(n=>n[0]).slice(0,2).join("").toUpperCase()}</div>
                                <div>
                                    <div className="text-xs text-muted-foreground uppercase font-bold">Usuario Responsable</div>
                                    <div className="text-base font-bold text-foreground mt-1">{dato(item.usuarioAsignado)}</div>
                                    <div className="text-xs text-muted-foreground flex flex-wrap gap-x-2">
                                        <span className="flex items-center gap-1"><Mail className="h-3 w-3" /> {dato(item.email)}</span>
                                        <span className="flex items-center gap-1">|</span>
                                        <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {dato(item.ubicacion)}</span>
                                        <span className="flex items-center gap-1">|</span>
                                        <span className="flex items-center gap-1">🆔 C.C. {dato(item.cedula)}</span>
                                    </div>
                                </div>
                            </div>
                    
                            <h4 className="font-semibold text-primary border-b pb-2">⚙️ Ficha Técnica Completa</h4>
                            
                             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                <SpecCard title="Hardware">
                                    <SpecInfo label="Marca" value={dato(item.marca)} />
                                    <SpecInfo label="Modelo" value={dato(item.modelo)} />
                                    <SpecInfo label="Serial" value={dato(item.serial)} />
                                    <SpecInfo label="Placa Inv." value={dato(placa)} />
                                    <SpecInfo label="Tipo" value={dato(item.tipo)} />
                                </SpecCard>
                                
                                <SpecCard title="Capacidad">
                                    <SpecInfo label="CPU" value={dato(item.processorType)} />
                                    <SpecInfo label="RAM" value={dato(item.memoria)} />
                                    <SpecInfo label="Disco" value={dato(item.discoDuro)} />
                                    <SpecInfo label="Sistema Op." value={dato(item.sistemaOperativo)} />
                                </SpecCard>

                                <SpecCard title="Red">
                                    <SpecInfo label="IP" value={dato(item.ip)} />
                                    <SpecInfo label="MAC" value={dato(item.macAddress)} />
                                    <SpecInfo label="Dominio" value={'---'} />
                                    <SpecInfo label="AnyDesk" value={'---'} />
                                </SpecCard>
                                
                                <SpecCard title="Auditoría" className="bg-yellow-100/50 border-yellow-200">
                                    <SpecInfo label="Último Login" value={item.ultimoLogin ? dato(format(new Date(item.ultimoLogin), 'PPP', { locale: es })) : '---'} />
                                    <SpecInfo label="Último Arranque" value={item.ultimoArranque ? dato(format(new Date(item.ultimoArranque), 'PPP', { locale: es })) : '---'} />
                                    <SpecInfo label="Último Escaneo" value={item.ultimoEscaneo ? dato(format(new Date(item.ultimoEscaneo), 'PPP', { locale: es })) : '---'} />
                                    <SpecInfo label="Fecha Instalación" value={item.fechaInstalacion ? dato(format(new Date(item.fechaInstalacion), 'PPP', { locale: es })) : '---'} />
                                </SpecCard>
                                
                                <SpecCard title="Seguridad / Móvil" className="bg-blue-100/50 border-blue-200">
                                    <SpecInfo label="IMEI" value={'---'} />
                                    <SpecInfo label="PIN" value={'---'} />
                                    <SpecInfo label="Eq. Asociado" value={'---'} />
                                    <SpecInfo label="Email Asoc." value={'---'} />
                                </SpecCard>

                                <SpecCard title="Administrativo">
                                    <SpecInfo label="F. Compra" value={item.fechaCompra ? dato(format(new Date(item.fechaCompra), 'PPP', { locale: es })) : '---'} />
                                    <SpecInfo label="Garantía" value={'---'} />
                                    <SpecInfo label="Vence" value={item.fechaGarantia ? dato(format(new Date(item.fechaGarantia), 'PPP', { locale: es })) : '---'} />
                                </SpecCard>
                            </div>
                    
                            <div className="bg-card border p-3 rounded-lg">
                                <strong className="text-xs font-bold text-muted-foreground">📝 OBSERVACIONES</strong>
                                <p className="text-sm mt-1">{item.observaciones || "Sin observaciones registradas."}</p>
                            </div>
                    
                            <div>
                                <h4 className="font-semibold text-primary border-b pb-2 mb-2">🖱️ Periféricos Conectados</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {item.dispositivosAdicionales && item.dispositivosAdicionales.length > 0 ? (
                                        item.dispositivosAdicionales.map((device, index) => (
                                            <PeripheralItem key={index} device={device} />
                                        ))
                                    ) : (
                                        <p className="text-muted-foreground text-sm col-span-full text-center py-4">No hay periféricos vinculados.</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </TabsContent>
                    
                    <TabsContent value="history">
                      <div>
                        {loadingHistory ? (
                            <div className="flex justify-center p-8"><Loader2 className="h-6 w-6 animate-spin"/></div>
                        ) : (
                            history.length > 0 ? (
                                history.map(evento => (
                                    <TimelineEvent 
                                        key={evento.id}
                                        fecha={evento.fecha}
                                        tipo_evento={evento.tipo_evento}
                                        descripcion={evento.descripcion}
                                    />
                                ))
                            ) : (
                                <p className="text-center text-muted-foreground p-8">No hay movimientos registrados.</p>
                            )
                        )}
                      </div>
                    </TabsContent>
                </Tabs>
            </ScrollArea>
            
            <div className="modal-footer">
                <Button variant="ghost" onClick={onClose}>Cerrar</Button>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={activarModoEdicion}>
                        <Pencil className="mr-2 h-4 w-4"/> Editar
                    </Button>
                    <Button onClick={handleCreateActaClick}>
                        <FileText className="mr-2 h-4 w-4"/> Crear Acta
                    </Button>
                </div>
            </div>

             <Dialog open={isActaFormOpen} onOpenChange={setIsActaFormOpen}>
                <DialogContent className="max-w-5xl">
                    <DialogHeader>
                        <DialogTitle>Nueva Acta de Mantenimiento</DialogTitle>
                        <DialogDescription>Diligencia la información para el equipo seleccionado.</DialogDescription>
                    </DialogHeader>
                    <ActaForm
                        initialData={actaInitialData || {}}
                        onSaveDraft={handleSaveActa}
                        onFinalize={handleSaveActa}
                        isLoading={isSavingActa}
                    />
                </DialogContent>
              </Dialog>
        </div>
    );
}

    