
"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { InventarioEquipoData, ActaData, DispositivoAdicionalData, MantenimientoProgramadoData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format, differenceInDays, isValid } from 'date-fns';
import { Laptop, Monitor, Printer, Scan, Cpu, Server, Package, User, MapPin, Building, Calendar, ShieldCheck, Info, MemoryStick, History, Eye, QrCode, X, Bot, Loader2, FileText, Pencil, Mail, Copy, Check, HeartPulse, Barcode as BarcodeIcon, RotateCw, Plus, Keyboard, Mouse, Settings, Trash2, Wrench, PlusCircle, ArrowLeftRight, ClipboardList, File, Download, Camera, Upload, HardDrive, Shield, Globe } from 'lucide-react';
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


interface ViewModeDisplayProps {
    item: Partial<InventarioEquipoData & { id: string }>;
    onSuccess: () => void;
    onClose?: () => void;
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

const SpecItem = ({ label, value }: { label: string, value: React.ReactNode }) => (
    <div className="spec-item">
        <strong>{label}</strong>
        <span className="truncate">{value || 'N/A'}</span>
    </div>
);

const PeripheralItem = ({ device, onPrintClick }: { device: DispositivoAdicionalData, onPrintClick: () => void }) => {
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

const dato = (valor: any) => valor || 'N/A';

export function ViewModeDisplay({ item, onSuccess, onClose }: ViewModeDisplayProps) {
    const { userProfile, user } = useAuth();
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
            }, ...(item.dispositivosAdicionales || [])],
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
    
    const actualizarPeriferico = useCallback(async (idEquipo: string, tipoDestino: string, nuevoObjeto: DispositivoAdicionalData | null, mensajeHistorial: string, tipoEvento: string) => {
        if (!item.id || !user?.uid) return;
        
        let perifericos = [...(item.dispositivosAdicionales || [])];
        const index = perifericos.findIndex(p => p.tipo?.toUpperCase() === tipoDestino.toUpperCase());

        if (index > -1) {
            perifericos.splice(index, 1);
        }

        if (nuevoObjeto) {
            perifericos.push(nuevoObjeto);
        }

        const accion = nuevoObjeto ? "CAMBIO/INSTALACION" : "RETIRO";
        
        const result = await updateInventarioEquipo(
            idEquipo,
            { dispositivosAdicionales: perifericos },
            user.uid,
            mensajeHistorial,
            {
                tipo_periferico: tipoDestino,
                accion: accion,
                tipo_evento: tipoEvento
            }
        );

        if (result.success) {
            toast({ title: "Cambio realizado", description: "El periférico ha sido gestionado y se ha guardado la traza en el historial."});
            onSuccess();
        } else {
            toast({ title: "Error", description: result.error || "Error al gestionar el periférico.", variant: "destructive" });
        }
    }, [item.id, item.dispositivosAdicionales, onSuccess, toast, user]);

    const gestionarPeriferico = useCallback(async (idEquipo: string, tipo: string, serialViejo: string, placaVieja: string, marcaVieja: string, modeloViejo: string, tieneEquipo: boolean) => {
        if (!tieneEquipo) {
            const serialNuevo = prompt(`INSTALACIÓN NUEVA\n\nIngresa el SERIAL del nuevo ${tipo}:`);
            if (!serialNuevo) return;
            const placaNueva = prompt(`Ingresa la PLACA/ID (Opcional):`) || "S/P";
            const modeloNuevo = prompt(`Ingresa el MODELO:`) || "";
            await actualizarPeriferico(idEquipo, tipo, 
                { tipo, serial: serialNuevo, placa: placaNueva, modelo: modeloNuevo, estado: 'ASIGNADO' }, 
                `ALTA DE ACTIVO: Se instaló un nuevo ${tipo} (S/N: ${serialNuevo}).`,
                'ALTA DE ACTIVO'
            );
            return;
        }
    
        const menu = "GESTION DE CICLO DE VIDA: " + tipo.toUpperCase() + "\n" +
                 "Serial: " + serialViejo + " | Placa: " + placaVieja + "\n\n" +
                 "Escribe el número de la ruta a seguir:\n\n" +
                 "1. REUBICACION (Cambio de Usuario/Sede)\n" +
                 "   -> Se mueve a otro lugar sin pasar por bodega.\n\n" +
                 "2. MANTENIMIENTO / GARANTIA\n" +
                 "   -> Sale a reparación externa o interna.\n\n" +
                 "3. LABORATORIO DE APROVECHAMIENTO\n" +
                 "   -> Se retira para usar sus partes como repuestos.\n\n" +
                 "4. RETORNO A BODEGA (Stock)\n" +
                 "   -> Está funcional y se guarda para luego.\n\n" +
                 "5. BAJA DEFINITIVA (RAEE)\n" +
                 "   -> Obsoleto, dañado sin arreglo o robado.";

        const ruta = prompt(menu);
        if (!ruta) return;

        let nuevoItem: DispositivoAdicionalData | null = null;
        let traza = "";
        let tipoEventoTraza = "GESTIÓN DE PERIFÉRICO";
        let motivo = "";

        switch (ruta) {
            case "1":
                const nuevoDestino = prompt("¿A qué Área, Sede o Persona se traslada?") || "Sin especificar";
                traza = `REUBICACIÓN: El activo salió de este equipo. Nuevo destino: ${nuevoDestino}.`;
                motivo = `Reubicado a: ${nuevoDestino}`;
                tipoEventoTraza = 'REUBICACIÓN';
                break;
            case "2":
                const ticket = prompt("Número de Ticket o Proveedor:") || "Interno";
                const falla = prompt("Describe la falla:") || "Revisión general";
                traza = `ENVIADO A MANTENIMIENTO: Proveedor/Ticket: ${ticket}. Falla: ${falla}.`;
                motivo = `Mantenimiento. Falla: ${falla}`;
                tipoEventoTraza = 'ENVIADO A MANTENIMIENTO';
                break;
            case "3":
                const uso = prompt("¿Qué componentes se van a aprovechar? (Ej: Disco, Fuente)") || "General";
                traza = `LABORATORIO DE APROVECHAMIENTO: El equipo se retira para canibalización/repuestos. Partes útiles: ${uso}.`;
                motivo = `Laboratorio. Partes: ${uso}`;
                tipoEventoTraza = 'LABORATORIO DE APROVECHAMIENTO';
                break;
            case "4":
                const estadoFisico = prompt("¿En qué estado ingresa a bodega? (Bueno, Regular, Malo)") || "Bueno";
                traza = `RETORNO A BODEGA: Activo disponible en stock. Estado: ${estadoFisico}.`;
                motivo = `Retorno a bodega. Estado: ${estadoFisico}`;
                tipoEventoTraza = 'RETORNO A BODEGA';
                break;
            case "5":
                const causa = prompt("Causa de la baja (Obsoleto, Daño Irreparable, Robo):") || "Obsolescencia";
                const actaBaja = prompt("¿Número de Acta de Baja? (Opcional):") || "Pendiente";
                traza = `BAJA DEFINITIVA: Activo dado de baja del inventario. Causa: ${causa}. Acta: ${actaBaja}.`;
                motivo = `Baja. Causa: ${causa}`;
                tipoEventoTraza = 'BAJA DEFINITIVA';
                break;
            default:
                toast({ title: "Opción no válida", variant: "destructive" });
                return;
        }

        const reemplazo = confirm(`✅ Proceso registrado.\n\n¿Deseas ASIGNAR UN REEMPLAZO (Instalar otro ${tipo}) ahora mismo?`);
        if (reemplazo) {
            const serialNew = prompt("Ingresa el SERIAL del reemplazo:") || "N/A";
            const placaNew = prompt("Ingresa la PLACA del reemplazo:") || "S/P";
            nuevoItem = { tipo, serial: serialNew, placa: placaNew, estado: 'ASIGNADO' };
            traza += ` || SE INSTALÓ REEMPLAZO: Serial ${serialNew}.`;
        }
        
        await actualizarPeriferico(idEquipo, tipo, nuevoItem, traza, tipoEventoTraza);

    }, [actualizarPeriferico, toast, item.usuarioAsignado]);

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
    
    const handleImprimirLote = () => {
        if (item.id) {
            imprimirTodoLote(item);
        }
    };

    const executeGestionCicloVida = async () => {
        if (!gestionState.detail.trim()) {
            mostrarNotificacion("Por favor escribe el detalle o motivo.", "error");
            return;
        }
    
        setIsConfirmingGestion(false);
        mostrarNotificacion("Guardando cambios...", "info");
        
        const idActivo = item.id;
        const responsableActual = item.usuarioAsignado;
        if (!idActivo || !user?.uid) {
            mostrarNotificacion("ID del activo o de usuario no encontrado.", "error");
            return;
        };
    
        let nuevosDatos: Partial<InventarioEquipoData> = {};
        let traza = "";
    
        switch (gestionState.action) {
            case "1":
                nuevosDatos = { usuarioAsignado: gestionState.detail, estado: "ASIGNADO" };
                traza = `👤 TRASLADO: El equipo fue reasignado de ${responsableActual} a ${gestionState.detail}.`;
                break;
            case "2":
                nuevosDatos = { usuarioAsignado: "BODEGA TI", area: "Almacén", estado: "EN BODEGA" };
                traza = `📦 ENVÍO A BODEGA (TORRE): ${gestionState.detail}`;
                break;
            case "3":
                nuevosDatos = { estado: "EN MANTENIMIENTO" };
                traza = `🛠️ ENVÍO A MANTENIMIENTO (TORRE): ${gestionState.detail}`;
                break;
            case "4":
                nuevosDatos = { 
                    estado: "DE BAJA", 
                    usuarioAsignado: "DISPOSICIÓN FINAL" 
                };
                traza = `⛔ BAJA DE ACTIVO (TORRE): ${gestionState.detail}.`;
                break;
        }
    
        try {
            const result = await updateInventarioEquipo(idActivo, nuevosDatos, user.uid, traza, { tipo_evento: 'GESTIÓN DE TORRE', estado_nuevo: nuevosDatos.estado });
            if (!result.success) throw new Error(result.error);
            
            mostrarNotificacion("¡Cambio guardado correctamente!", "success");
            
            setTimeout(() => {
                onSuccess();
                setGestionState(s => ({ ...s, isOpen: false }));
            }, 1500);
    
        } catch (error: any) {
            mostrarNotificacion("Error: " + error.message, "error");
        }
    };

    
    const placa = item.placa || item.activoFijo || '';
    
    let estadoReal = item.estado;
    if (!estadoReal || estadoReal === 'NO DEFINIDO') {
        estadoReal = item.usuarioAsignado && item.usuarioAsignado !== 'sin_asignar' ? 'ASIGNADO' : 'EN BODEGA';
    }

    const obtenerClaseEstado = (estado?: string): string => {
        if (!estado) return 'badge-secondary'; // Gris por defecto
        const e = estado.toUpperCase();
        if (e === 'ASIGNADO' || e === 'ACTIVO') return 'badge-success'; // Verde
        if (e.includes('BODEGA')) return 'badge-secondary'; // Gris
        if (e.includes('MANTENIMIENTO') || e.includes('REPARACION') || e.includes('EN REPARACIÓN')) return 'badge-warning'; // Amarillo
        if (e.includes('BAJA') || e.includes('EN FALLA')) return 'badge-danger'; // Rojo
        return 'badge-info'; // Azul
    };

    const activarModoEdicion = () => {
        setIsEditing(true);
    };
    
    const handleFormSuccess = () => {
        setIsEditing(false); 
        onSuccess(); 
    };

    const handleUpdatePlaceholder = () => {
        const val = gestionState.action;
        let placeholder = '...';
        if (val === "1") placeholder = 'Nuevo Responsable';
        else if (val === "4") placeholder = '¿Por qué das de baja la Torre?';
        else placeholder = 'Motivo / Detalle';
        return placeholder;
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
            <div className="modal-header">
                <div>
                    <h2 id="mdlTitulo">{item.nombreEquipo || 'Sin Nombre'}</h2>
                    <small>{item.tipo} | {dato(item.marca)} {dato(item.modelo)}</small>
                </div>
                <button onClick={onClose} className="btn-close-white">&times;</button>
            </div>
            <ScrollArea className="flex-grow">
                <div className="modal-body">
                     <Tabs defaultValue="details" value={view} onValueChange={(v) => {
                        if (v === 'history') { handleViewHistory(); } else { setView(v as 'details'); }
                    }}>
                         <TabsList className="w-full grid grid-cols-2">
                            <TabsTrigger value="details"><ClipboardList className="mr-2 h-4 w-4"/> {t('details')}</TabsTrigger>
                            <TabsTrigger value="history"><History className="mr-2 h-4 w-4"/> {t('maintenance_history')}</TabsTrigger>
                        </TabsList>
                        
                        <TabsContent value="details" className="m-0 pt-6">
                            <div className="flex flex-col md:flex-row gap-8">
                                {/* Sidebar Navigation */}
                                <aside className="w-full md:w-1/4">
                                    <nav className="sticky top-6 flex flex-col space-y-2">
                                        <a href="#asignacion" className="text-sm font-medium text-muted-foreground hover:text-primary">Asignación y Ubicación</a>
                                        <a href="#especificaciones" className="text-sm font-medium text-muted-foreground hover:text-primary">Especificaciones Técnicas</a>
                                        <a href="#red" className="text-sm font-medium text-muted-foreground hover:text-primary">Red y Acceso Remoto</a>
                                        <a href="#fechas" className="text-sm font-medium text-muted-foreground hover:text-primary">Fechas Clave</a>
                                        <a href="#perifericos" className="text-sm font-medium text-muted-foreground hover:text-primary">Dispositivos Adicionales</a>
                                        <a href="#observaciones" className="text-sm font-medium text-muted-foreground hover:text-primary">Observaciones y Evidencia</a>
                                    </nav>
                                </aside>
                        
                                {/* Main Content */}
                                <main className="flex-1 space-y-8">
                                    <section id="asignacion" className="scroll-mt-20">
                                        <Card>
                                            <CardHeader><CardTitle className="flex items-center gap-2"><User /> Asignación y Ubicación</CardTitle></CardHeader>
                                            <CardContent className="specs-grid-pro">
                                                <SpecItem label="Usuario Asignado" value={dato(item.usuarioAsignado)} />
                                                <SpecItem label="Cédula" value={dato(item.cedula)} />
                                                <SpecItem label="Área/Dependencia" value={dato(item.area)} />
                                                <SpecItem label="Regional" value={dato(item.regional)} />
                                                <SpecItem label="Sede/Municipio" value={dato(item.ubicacion)} />
                                            </CardContent>
                                        </Card>
                                    </section>
                                    <section id="especificaciones" className="scroll-mt-20">
                                        <Card>
                                             <CardHeader><CardTitle className="flex items-center gap-2"><Cpu/> Especificaciones Técnicas</CardTitle></CardHeader>
                                             <CardContent className="specs-grid-pro">
                                                <SpecItem label="Sistema Operativo" value={dato(item.sistemaOperativo)} />
                                                <SpecItem label="Procesador" value={dato(item.processorType)} />
                                                <SpecItem label="Memoria RAM" value={dato(item.memoria)} />
                                                <SpecItem label="Disco Duro" value={dato(item.discoDuro)} />
                                                <SpecItem label="Dirección MAC" value={dato(item.macAddress)} />
                                                <SpecItem label="Activo Fijo" value={dato(item.activoFijo)} />
                                            </CardContent>
                                        </Card>
                                    </section>
                                    <section id="red" className="scroll-mt-20">
                                        <Card>
                                            <CardHeader><CardTitle className="flex items-center gap-2"><ShieldCheck /> Red y Acceso Remoto</CardTitle></CardHeader>
                                            <CardContent className="specs-grid-pro">
                                                <SpecItem label="Dirección IP" value={dato(item.ip)} />
                                                <SpecItem label="AnyDesk ID" value={dato(item.anydesk)} />
                                                <SpecItem label="Dominio" value={dato(item.dominio)} />
                                            </CardContent>
                                        </Card>
                                    </section>
                                     <section id="fechas" className="scroll-mt-20">
                                        <Card>
                                            <CardHeader><CardTitle className="flex items-center gap-2"><Calendar /> Fechas Clave</CardTitle></CardHeader>
                                            <CardContent className="space-y-2">
                                                <div className="flex justify-between items-center text-sm"><span className="text-muted-foreground">Compra:</span><span className="font-medium">{formatDate(item.fechaCompra)}</span></div>
                                                <div className="flex justify-between items-center text-sm"><span className="text-muted-foreground">Venc. Garantía:</span><span className="font-medium">{formatDate(item.fechaGarantia)}</span></div>
                                                <div className="flex justify-between items-center text-sm"><span className="text-muted-foreground">Instalación:</span><span className="font-medium">{formatDate(item.fechaInstalacion)}</span></div>
                                                <div className="flex justify-between items-center text-sm"><span className="text-muted-foreground">Última Evidencia:</span><span className="font-medium">{formatDate(item.fechaEvidencia)}</span></div>
                                                <div className="flex justify-between items-center text-sm"><span className="text-muted-foreground">Último Login:</span><span className="font-medium">{formatDate(item.ultimoLogin)}</span></div>
                                                <div className="flex justify-between items-center text-sm"><span className="text-muted-foreground">Último Arranque:</span><span className="font-medium">{formatDate(item.ultimoArranque)}</span></div>
                                                <div className="flex justify-between items-center text-sm"><span className="text-muted-foreground">Último Escaneo:</span><span className="font-medium">{formatDate(item.ultimoEscaneo)}</span></div>
                                            </CardContent>
                                        </Card>
                                    </section>
                                     <section id="perifericos" className="scroll-mt-20">
                                        <Card>
                                            <CardHeader><CardTitle className="flex items-center gap-2"><Package />Dispositivos Adicionales</CardTitle></CardHeader>
                                            <CardContent className="space-y-3">
                                                {item.dispositivosAdicionales && item.dispositivosAdicionales.length > 0 ? (
                                                    item.dispositivosAdicionales.map((device, index) => (
                                                        <PeripheralItem key={index} device={device} onPrintClick={() => imprimirStickerPeriferico(device.tipo || '', device.marca || '', device.serial || '', item.id || '')} />
                                                    ))
                                                ) : (
                                                    <p className="text-muted-foreground text-sm py-4 text-center">No hay dispositivos adicionales.</p>
                                                )}
                                            </CardContent>
                                        </Card>
                                    </section>
                                     <section id="observaciones" className="scroll-mt-20">
                                         <Card>
                                            <CardHeader><CardTitle className="flex items-center gap-2"><Info /> Observaciones</CardTitle></CardHeader>
                                            <CardContent>
                                               <p className="text-sm text-muted-foreground mt-1">{dato(item.observaciones)}</p>
                                            </CardContent>
                                         </Card>
                                        <Card className="mt-4">
                                            <CardHeader><CardTitle className="flex items-center gap-2"><Camera/>Evidencia Fotográfica</CardTitle></CardHeader>
                                            <CardContent>
                                                <SubirEvidencia activoId={item.id!} initialFotoUrl={item.fotoUrl} onUploadSuccess={onSuccess}/>
                                            </CardContent>
                                        </Card>
                                    </section>
                                </main>
                            </div>
                        </TabsContent>
                        <TabsContent value="history" className="m-0 pt-2">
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
                                        <small>Usa el botón "Gestionar Estado" para crear el primer registro.</small>
                                    </div>
                                )}
                            </div>
                        </TabsContent>
                    </Tabs>
                </div>
            </ScrollArea>
             <div className="modal-footer">
                <Button variant="ghost" onClick={onClose}>Cerrar</Button>
                <div className="flex items-center gap-2">
                    <Button 
                        onClick={() => setIsPrintModalOpen(true)}
                        style={{background:'#2c3e50', color:'white'}}
                        className="shadow-md font-bold"
                    >
                        <Printer className="mr-2 h-4 w-4"/> Imprimir Etiquetas
                    </Button>
                    <Button variant="outline" onClick={handleCreateActaClick}><FileText className="mr-2 h-4 w-4"/> Acta</Button>
                    <Button onClick={activarModoEdicion} className="btn-principal"><Pencil className="mr-2 h-4 w-4"/> Editar</Button>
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
              <Dialog open={gestionState.isOpen} onOpenChange={(open) => setGestionState(s => ({...s, isOpen: open}))}>
              <DialogContent className="sm:max-w-md p-0">
                <div style={{ background: 'rgba(255, 255, 255, 0.95)', width: '100%', padding: '30px', borderRadius: '16px', position: 'relative', fontFamily: "'Segoe UI', sans-serif" }}>
                    <Button variant="ghost" size="icon" className="absolute top-3 right-3 h-7 w-7" onClick={() => setGestionState(s => ({ ...s, isOpen: false }))}>
                        <X className="h-4 w-4"/>
                    </Button>
                    <h3 style={{ margin: '0 0 5px 0', color: '#111', fontSize: '16px' }}>Gestión de Activo</h3>
                    <p style={{ fontSize: '12px', color: '#888', marginBottom: '20px' }}>Torre / CPU Principal</p>
                    <div style={{ marginBottom: '15px' }}>
                        <Label style={{ fontSize: '11px', fontWeight: 700, color: '#555', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Acción</Label>
                        <Select value={gestionState.action} onValueChange={(val) => setGestionState(s => ({...s, action: val, detail: ''}))}>
                            <SelectTrigger className="w-full mt-1"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="1">Reasignar a Persona</SelectItem>
                                <SelectItem value="2">Enviar a Bodega</SelectItem>
                                <SelectItem value="3">Enviar a Mantenimiento</SelectItem>
                                <SelectItem value="4" className="text-destructive focus:text-destructive">Dar de Baja Definitiva</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div style={{ marginBottom: '20px' }}>
                        <Label id="lblDetalleCiclo" style={{ fontSize: '11px', fontWeight: 700, color: '#555', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Detalle</Label>
                        <Textarea id="txtDetalleCiclo" rows={2} style={{ width: '100%', padding: '10px', marginTop: '5px', border: '1px solid #eee', borderRadius: '8px', background: '#fafafa', fontSize: '13px', fontFamily: 'sans-serif', outline: 'none', resize: 'none' }} placeholder={handleUpdatePlaceholder()} value={gestionState.detail} onChange={(e) => setGestionState(s => ({...s, detail: e.target.value}))}/>
                    </div>
                    <Button onClick={() => setIsConfirmingGestion(true)} style={{ width: '100%', padding: '12px', background: '#111', color: 'white', border: 'none', borderRadius: '10px', fontSize: '13px', fontWeight: 600, cursor: 'pointer', transition: 'background 0.2s' }}>
                        Confirmar Cambio
                    </Button>
                </div>
            </DialogContent>
            </Dialog>

            <AlertDialog open={isConfirmingGestion} onOpenChange={setIsConfirmingGestion}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>¿Confirmar acción?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Estás a punto de cambiar el estado del equipo. Esta acción se registrará en el historial.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <ShadcnAlertDialogFooter>
                        <AlertDialogCancel>No, volver</AlertDialogCancel>
                        <AlertDialogAction onClick={executeGestionCicloVida}>Sí, confirmar</AlertDialogAction>
                    </ShadcnAlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            <Dialog open={isPrintModalOpen} onOpenChange={setIsPrintModalOpen}>
                <DialogContent className="sm:max-w-md" id="modalCentroImpresion">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Printer /> Centro de Etiquetas
                        </DialogTitle>
                        <DialogDescription id="lblPrintTitulo">
                            Activo: {item.placa || item.id}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-4 space-y-4 max-h-[60vh] overflow-y-auto" id="listaStickers">
                        {item.dispositivosAdicionales && item.dispositivosAdicionales.length > 0 && (
                            <div className="bg-green-50 border border-green-200 p-4 rounded-lg text-center">
                                <div className="font-bold text-green-800 mb-1">🚀 MODO RÁPIDO</div>
                                <p className="text-xs text-green-700 mb-2">Imprime la etiqueta de la Torre y todos sus accesorios en una sola tira.</p>
                                <Button onClick={() => imprimirTodoLote(item)} className="bg-green-600 hover:bg-green-700 text-white w-full">
                                    🖨️ IMPRIMIR KIT COMPLETO ({item.dispositivosAdicionales.length + 1} Etiquetas)
                                </Button>
                            </div>
                        )}
                        <div className="space-y-2">
                            <h4 className="text-xs font-bold text-muted-foreground uppercase">Impresión Individual</h4>
                            <div className="flex items-center justify-between bg-blue-50 border border-blue-200 p-3 rounded-lg">
                                <div className="flex items-center gap-3">
                                    <Monitor className="h-6 w-6 text-blue-600"/>
                                    <div>
                                        <div className="font-bold text-blue-800">Etiqueta Principal</div>
                                        <div className="text-xs text-blue-700">Incluye accesorios en QR</div>
                                    </div>
                                </div>
                                <Button variant="outline" size="sm" onClick={() => imprimirSticker(item)}>Imprimir</Button>
                            </div>
                            {(item.dispositivosAdicionales || []).map((p, index) => {
                                const Icon = getIconForDeviceType(p.tipo);
                                return (
                                    <div key={index} className="flex items-center justify-between bg-white border p-2 rounded-lg">
                                        <div className="flex items-center gap-3">
                                            <Icon className="h-5 w-5 text-muted-foreground"/>
                                            <div>
                                                <div className="font-semibold text-sm">{p.tipo}</div>
                                                <div className="text-xs text-muted-foreground">{p.marca} | S/N: {p.serial}</div>
                                            </div>
                                        </div>
                                        <Button variant="outline" size="sm" onClick={() => imprimirStickerPeriferico(p.tipo || '', p.marca || '', p.serial || '', item.id || '')}>Imprimir</Button>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
