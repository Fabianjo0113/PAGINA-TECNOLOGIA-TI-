
"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import type { InventarioEquipoData, ActaData, DispositivoAdicionalData, MantenimientoProgramadoData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format, differenceInDays, isValid } from 'date-fns';
import { Laptop, Monitor, Printer, Scan, Cpu, Server, Package, User, MapPin, Building, Calendar, ShieldCheck, Info, MemoryStick, History, Eye, QrCode, X, Bot, Loader2, FileText, Pencil, Mail, Copy, Check, HeartPulse, Barcode as BarcodeIcon, RotateCw, Plus, Keyboard, Mouse, Settings, Trash2, Wrench, PlusCircle, ArrowLeftRight, ClipboardList, File, Download, Camera, Upload, HardDrive, Shield, Globe, Link as LinkIcon } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { findActas, saveActa } from '@/lib/actions/actas';
import { analyzeEquipment } from '@/ai/flows/analyze-equipment-flow';
import { redactarSolicitudSoporte } from '@/ai/flows/redactar-solicitud-flow';
import Link from 'next/link';
import { es } from 'date-fns/locale';
import QRCode from 'qrcode.react';
import Barcode from 'react-barcode';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter as ShadcnAlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ScrollArea } from '@/components/ui/scroll-area';
import { InventarioForm } from '@/components/inventario-form';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from "@/hooks/use-toast";
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useRouter } from 'next/navigation';
import { updateInventarioEquipo, getInventarioHistory } from '@/lib/actions/inventory';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DatePicker } from '../ui/date-picker';
import { Combobox } from '../ui/combobox';
import { regionalData, nomenclatureData, dependenciaOptions } from '@/lib/nomenclatura-data';
import { ActaForm } from '@/components/acta-form';
import { useLanguage } from '@/context/language-context';
import { saveMaintenanceVisit } from '@/lib/actions/maintenance-schedule';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MantenimientoProgramadoObjectSchema } from '@/lib/schema';
import { imprimirSticker, mostrarNotificacion, imprimirStickerPeriferico, imprimirTodoLote } from '@/lib/app-global';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/use-auth';
import Image from 'next/image';
import { storage, db } from '@/lib/firebase';
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { doc, updateDoc, Timestamp } from "firebase/firestore";
import { SubirEvidencia } from '../subir-evidencia';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { useInventory } from '@/contexts/inventory-context';


interface ViewModeDisplayProps {
    item: Partial<InventarioEquipoData & { id: string }>;
    onSuccess: () => void;
    onClose?: () => void;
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

const SpecItem = ({ label, value, colSpan = 1 }: { label: string, value: React.ReactNode, colSpan?: number }) => (
    <div className={cn(colSpan === 2 && 'full-width')}>
        <span className="text-xs text-gray-400 uppercase tracking-wider">{label}</span>
        <p className="text-sm font-medium text-gray-800 truncate" title={String(value)}>{value || 'N/A'}</p>
    </div>
);

const PeripheralItem = ({ device, onPrintClick }: { device: InventarioEquipoData, onPrintClick: () => void }) => {
    const DeviceIcon = getIconForDeviceType(device.tipo);
    return (
        <Card className="item-periferico group relative flex-row items-center gap-3 p-3">
             <Button
                size="icon"
                variant="outline"
                className="absolute top-1.5 right-1.5 h-7 w-7 rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity z-10 bg-background"
                onClick={(e) => { e.stopPropagation(); onPrintClick(); }}
                title="Imprimir sticker para este periférico"
            >
                <Printer className="h-4 w-4" />
            </Button>
            <div className="icono-tipo">
                <DeviceIcon />
            </div>
            <div className="flex-1">
                <p className="font-bold text-sm">{device.tipo}</p>
                <p className="text-xs text-muted-foreground">{device.modelo || ''} | S/N: {device.serial || 'N/A'}</p>
                <p className="text-[10px] text-gray-400">Placa: {device.placa || 'N/A'}</p>
            </div>
        </Card>
    );
};

const getEventStyle = (eventType?: string, description?: string) => {
    const type = eventType?.toUpperCase() || "";
    const desc = description?.toUpperCase() || "";

    if (desc.includes("BAJA")) return { icon: <Trash2 className="h-4 w-4"/>, color: 'text-red-600' };
    if (desc.includes("BODEGA")) return { icon: <Package className="h-4 w-4"/>, color: 'text-gray-600' };
    if (desc.includes("MANTENIMIENTO")) return { icon: <Wrench className="h-4 w-4"/>, color: 'text-orange-600' };
    if (desc.includes("REASIGNACIÓN") || desc.includes("CAMBIO DE DUEÑO")) return { icon: <User className="h-4 w-4"/>, color: 'text-green-600' };
    if (desc.includes("NUEVO") || desc.includes("ALTA") || type.includes("CREACIÓN") || type.includes("GESTIÓN DE PERIFÉRICO")) return { icon: <PlusCircle className="h-4 w-4"/>, color: 'text-blue-600' };

    return { icon: <Pencil className="h-4 w-4"/>, color: 'text-blue-600' };
};

const TimelineEvent = ({ evento }: { evento: any }) => {
    const { t } = useLanguage();
    const style = getEventStyle(evento.tipo_evento, evento.descripcion);
    const usuario = evento.usuario_cambio || evento.usuario_admin || 'Sistema';
    const tipoEventoKey = (evento.tipo_evento || '').toLowerCase().replace(/ /g, '_');
    const tipoEventoTraducido = t(tipoEventoKey as any, evento.tipo_evento);

    return (
        <div className="flex gap-4 items-start py-4">
            <div className={cn("flex-shrink-0 mt-1", style.color)}>
                {React.cloneElement(style.icon, { className: "h-5 w-5" })}
            </div>
            <div className="flex-grow">
                <p className="text-xs text-muted-foreground font-semibold">{evento.fecha ? format(new Date(evento.fecha), 'dd MMM yyyy, HH:mm', { locale: es }) : 'Fecha no disponible'} | Por: {usuario}</p>
                <h4 className={cn("text-sm font-bold mt-0.5", style.color)}>{tipoEventoTraducido}</h4>
                <p className="text-sm text-foreground mt-1">{evento.descripcion}</p>
            </div>
        </div>
    );
};

const GestionEstado = ({ item, onSuccess }: { item: Partial<InventarioEquipoData & { id: string }>, onSuccess: () => void }) => {
    const { user } = useAuth();
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(false);
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [action, setAction] = useState<{ status: string, description: string } | null>(null);

    const handleUpdateStatus = async () => {
        if (!item.id || !action || !user?.uid) return;
        
        setIsLoading(true);
        const result = await updateInventarioEquipo(item.id, { estado: action.status }, user.uid, action.description, { tipo_evento: 'CAMBIO DE ESTADO' });
        setIsLoading(false);
        setIsAlertOpen(false);

        if (result.success) {
            toast({ title: "Estado Actualizado", description: `El equipo ahora está: ${action.status}.` });
            onSuccess();
        } else {
            toast({ title: "Error", description: result.error, variant: "destructive" });
        }
    };
    
    const openConfirmation = (status: string, description: string) => {
        setAction({ status, description });
        setIsAlertOpen(true);
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Gestión de Estado</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" onClick={() => openConfirmation('En Bodega', 'El equipo fue devuelto a bodega.')}>📦 En Bodega</Button>
                <Button variant="outline" size="sm" onClick={() => openConfirmation('En Reparación', 'El equipo fue enviado a reparación.')}>🛠️ En Reparación</Button>
                <Button variant="outline" size="sm" onClick={() => openConfirmation('Asignado', 'El equipo fue asignado a un usuario.')}>👤 Asignado</Button>
                <Button variant="destructive" size="sm" onClick={() => openConfirmation('De Baja', 'El equipo fue dado de baja de forma permanente.')}>🗑️ De Baja</Button>
            </CardContent>
            <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>¿Confirmar cambio de estado?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Esto cambiará el estado del equipo a <strong>{action?.status}</strong> y registrará la acción en el historial.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <ShadcnAlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleUpdateStatus} disabled={isLoading}>
                            {isLoading && <Loader2 className="animate-spin mr-2 h-4 w-4"/>}
                            Confirmar
                        </AlertDialogAction>
                    </ShadcnAlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </Card>
    );
};


const dato = (valor: any) => valor || 'N/A';

export function ViewModeDisplay({ item, onSuccess, onClose }: ViewModeDisplayProps) {
    const { user, userProfile } = useAuth();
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
    const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

    const [gestionState, setGestionState] = useState({
        isOpen: false,
        action: '1',
        detail: '',
    });
    const [isConfirmingGestion, setIsConfirmingGestion] = useState(false);
    
    const { products: allInventory } = useInventory();

    const childDevices = useMemo(() => {
        if (!item?.id) return [];
        return allInventory.filter(p => p.padreId === item.id);
    }, [allInventory, item?.id]);
    
    const handleUploadSuccess = () => {
        onSuccess();
    };

    const formatDate = (dateValue: any) => {
        if (!dateValue) return 'Fecha no disponible';
        if (dateValue.seconds) { // Handle Firestore Timestamp
            return format(new Date(dateValue.seconds * 1000), 'dd MMM yyyy', { locale: es });
        }
        if (isValid(new Date(dateValue))) {
            return format(new Date(dateValue), 'dd MMM yyyy', { locale: es });
        }
        return 'Fecha inválida';
    };
    
    useEffect(() => {
        if (item.id) {
            setView('details');
        }
    }, [item.id]);

    const handleCreateActaClick = () => {
        setActaInitialData({
            nombreUsuario: item.usuarioAsignado,
            cedula: item.cedula,
            cargo: item.cargo,
            sede: item.ubicacion,
            equipos: [{
                tipo: item.tipo || '',
                marca: item.marca || '',
                modelo: item.modelo || '',
                serial: item.serial || '',
                placa: item.placa || '',
            }, ...(childDevices || [])],
        });
        setIsActaFormOpen(true);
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
            toast({ title: "Error", description: result.error || 'No se pudo guardar el acta.', variant: "destructive" });
        }
    };
    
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
    
            const combined = [...historyData, ...actasAsHistory].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
            setHistory(combined);
        } catch(e) {
            console.error(e);
            toast({ title: "Error al cargar historial", description: "No se pudo obtener el historial completo.", variant: "destructive"});
        } finally {
            setLoadingHistory(false);
        }
    };

    const handleViewHistory = () => {
        if (view !== 'history') {
            fetchHistory();
            setView('history');
        }
    };
    
    const activarModoEdicion = () => {
        setIsEditing(true);
    };
    
    const handleFormSuccess = () => {
        setIsEditing(false); 
        onSuccess(); 
    };

    if (isEditing) {
      return (
        <div className="h-full flex flex-col bg-background">
              <div className="p-6 border-b bg-muted/30">
                  <h2 className="text-xl font-bold">Modo Edición</h2>
                  <p className="text-sm text-muted-foreground">{item.nombreEquipo || item.nombre}</p>
              </div>
              <ScrollArea className="flex-grow">
                   <InventarioForm initialData={item} onSuccess={handleFormSuccess} onCancel={() => setIsEditing(false)} userId={user?.uid} />
              </ScrollArea>
          </div>
        );
    }
    
    return (
        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
             <div className="modal-header-fixed">
                <div>
                    <h2 className="text-xl font-bold text-gray-900">{item.nombreEquipo || 'Sin Nombre'}</h2>
                    <p className="text-sm text-gray-500">{item.tipo} | {item.modelo}</p>
                </div>
                <button onClick={onClose} className="text-gray-500 hover:text-gray-800">&times;</button>
            </div>
             <div className="modal-body-scroll">
                 <div className="info-card" style={{display:'flex', gap:'20px', alignItems:'center'}}>
                    <div style={{width:'100px', height:'100px', background:'#eee', borderRadius:'8px', overflow:'hidden', flexShrink:0}}>
                        {item.fotoUrl ? <Image src={item.fotoUrl} alt="Foto del equipo" width={100} height={100} style={{width:'100%', height:'100%', objectFit:'cover'}} /> : <div style={{display:'flex',justifyContent:'center',alignItems:'center',height:'100%',fontSize:'40px'}}>📷</div>}
                    </div>
                    <div style={{flex:1}}>
                        <div style={{fontWeight:'bold', color:'#333', marginBottom:'5px'}}>Evidencia Fotográfica</div>
                        <div style={{fontSize:'12px', color:'#666', marginBottom:'10px'}}>Última actualización: {formatDate(item.fechaEvidencia)}</div>
                        <SubirEvidencia activoId={item.id!} initialFotoUrl={item.fotoUrl} onUploadSuccess={onSuccess}/>
                    </div>
               </div>

               <div className="info-card">
                    <h3>👤 Asignación y Ubicación</h3>
                    <div className="data-grid">
                        <SpecItem label="Usuario Asignado" value={dato(item.usuarioAsignado)} colSpan={2} />
                        <SpecItem label="Cédula" value={dato(item.cedula)} />
                        <SpecItem label="Área/Dependencia" value={dato(item.area)} />
                        <SpecItem label="Regional" value={dato(item.regional)} />
                        <SpecItem label="Sede/Municipio" value={dato(item.ubicacion)} />
                        {item.padreId && (
                            <SpecItem label="Vinculado a Equipo" value={item.padreId} colSpan={2} />
                        )}
                    </div>
                </div>

                <div className="info-card">
                    <h3>⚙️ Ficha Técnica</h3>
                    <div className="data-grid">
                        <SpecItem label="Placa" value={<b>{dato(item.placa)}</b>} />
                        <SpecItem label="Serial" value={<b>{dato(item.serial)}</b>} />
                        <SpecItem label="Sistema Operativo" value={dato(item.sistemaOperativo)} />
                        <SpecItem label="Procesador" value={dato(item.processorType)} />
                        <SpecItem label="Memoria RAM" value={dato(item.memoria)} />
                        <SpecItem label="Disco Duro" value={dato(item.discoDuro)} />
                        <SpecItem label="Activo Fijo" value={dato(item.activoFijo)} />
                    </div>
                </div>
                
                <div className="info-card">
                    <h3>📅 Fechas de Control</h3>
                    <div className="data-grid">
                        <SpecItem label="Compra" value={formatDate(item.fechaCompra)} />
                        <SpecItem label="Venc. Garantía" value={formatDate(item.fechaGarantia)} />
                    </div>
                </div>

                 <GestionEstado item={item} onSuccess={onSuccess} />
                
                <div className="info-card">
                    <h3>🔗 Dispositivos Vinculados</h3>
                    <div className="accesorios-grid">
                        {childDevices && childDevices.length > 0 ? (
                            childDevices.map((device, index) => (
                                <PeripheralItem key={index} device={device} onPrintClick={() => imprimirStickerPeriferico(device.tipo || '', device.marca || '', device.serial || '', item.id || '')} />
                            ))
                        ) : (
                            <p className="text-muted-foreground text-sm py-4 text-center col-span-2">No hay dispositivos vinculados a este equipo.</p>
                        )}
                    </div>
                </div>

                <div className="info-card">
                    <h3><Info /> Observaciones</h3>
                    <p className="text-sm text-muted-foreground mt-1">{dato(item.observaciones)}</p>
                </div>
                
                <div className="info-card">
                    <h3><History /> Historial de Mantenimientos</h3>
                    <div className="divide-y">
                        {loadingHistory ? (
                            <div className="flex justify-center p-8"><Loader2 className="h-6 w-6 animate-spin"/></div>
                        ) : history.length > 0 ? (
                            history.map((evento, index) => (
                                <TimelineEvent key={evento.id || index} evento={evento} />
                            ))
                        ) : (
                            <div className="text-center text-muted-foreground p-8">
                                <div className="font-sans text-4xl mb-2">📭</div>
                                <p>No hay movimientos registrados aún para este activo.</p>
                                <Button variant="link" onClick={handleViewHistory}>Cargar historial</Button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
             <div className="modal-footer-fixed">
                <Button variant="secondary" onClick={onClose}>Cerrar</Button>
                <div className="flex items-center gap-2">
                    <Button variant="secondary" onClick={handleCreateActaClick}><FileText className="mr-2 h-4 w-4"/> Acta</Button>
                    <Button onClick={activarModoEdicion} className="btn-primary"><Pencil className="mr-2 h-4 w-4"/> Editar</Button>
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
