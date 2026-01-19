
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import type { InventarioEquipoData, ActaData, DispositivoAdicionalData, MantenimientoProgramadoData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format, differenceInDays, isValid } from 'date-fns';
import { Laptop, Monitor, Printer, Scan, Cpu, Server, Package, User, MapPin, Building, Calendar, ShieldCheck, Info, MemoryStick, History, Eye, QrCode, X, Bot, Loader2, FileText, Pencil, Mail, Copy, Check, HeartPulse, Barcode as BarcodeIcon, RotateCw, Plus, Keyboard, Mouse, Settings, Trash2, Wrench, PlusCircle, ArrowLeftRight, ClipboardList, UserCheck } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { findActas, saveActa } from '@/lib/actions/actas';
import { analyzeEquipment } from '@/ai/flows/analyze-equipment-flow';
import { redactarSolicitudSoporte } from '@/ai/flows/redactar-solicitud-flow';
import Link from 'next/link';
import { es } from 'date-fns/locale';
import QRCode from 'qrcode.react';
import Barcode from 'react-barcode';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { ScrollArea } from '@/components/ui/scroll-area';
import { InventarioForm } from '@/components/inventario-form';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useRouter } from 'next/navigation';
import { updateInventarioEquipo, getInventarioHistory } from '@/lib/actions/inventory';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker';
import { Combobox } from '@/components/ui/combobox';
import { regionalData, nomenclatureData, dependenciaOptions } from '@/lib/nomenclatura-data';
import { ActaForm } from '@/components/acta-form';
import { useLanguage } from '@/context/language-context';
import { saveMaintenanceVisit } from '@/lib/actions/maintenance-schedule';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MantenimientoProgramadoObjectSchema } from '@/lib/schema';
import { generarEtiquetaQR } from '@/lib/app-global';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle, AlertDialogFooter as ShadcnAlertDialogFooter } from '@/components/ui/alert-dialog';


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
    if (lowerType.includes('teclado')) return Keyboard;
    if (lowerType.includes('mouse')) return Mouse;
    return Package;
};

const SpecCard = ({ title, children, className }: { title: string, children: React.ReactNode, className?: string }) => (
    <div className={cn("border rounded-lg p-3 bg-card shadow-sm", className)}>
        <h5 className="text-xs font-bold text-primary mb-2 uppercase">{title}</h5>
        <div className="text-xs space-y-1 text-muted-foreground">{children}</div>
    </div>
);

const SpecInfo = ({ label, value }: { label: React.ReactNode, value: React.ReactNode }) => {
    const content = value || '<span class="text-gray-400 italic">---</span>';
    return (
        <div className="flex justify-between items-center text-xs">
            <strong className="font-medium text-foreground">{label}:</strong>
            <span className="text-right truncate" dangerouslySetInnerHTML={{__html: content as string }} />
        </div>
    );
};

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

const getEventStyle = (eventType?: string, description?: string) => {
    const type = eventType?.toUpperCase() || "";
    const desc = description?.toUpperCase() || "";

    if (desc.includes("BAJA")) return { icon: <Trash2 className="h-4 w-4"/>, color: 'text-red-600' };
    if (desc.includes("BODEGA")) return { icon: <Package className="h-4 w-4"/>, color: 'text-gray-600' };
    if (desc.includes("MANTENIMIENTO")) return { icon: <Wrench className="h-4 w-4"/>, color: 'text-orange-600' };
    if (desc.includes("REASIGNACIÓN")) return { icon: <UserCheck className="h-4 w-4"/>, color: 'text-green-600' };
    if (desc.includes("NUEVO") || desc.includes("ALTA") || type.includes("CREACIÓN")) return { icon: <PlusCircle className="h-4 w-4"/>, color: 'text-blue-600' };

    return { icon: <Pencil className="h-4 w-4"/>, color: 'text-blue-600' };
};

const TimelineEvent = ({ evento }: { evento: any }) => {
    const style = getEventStyle(evento.tipo_evento, evento.descripcion);
    const usuario = evento.usuario_cambio || evento.usuario_admin || 'Sistema';

    return (
        <div className="flex gap-4 items-start py-4">
            <div className={cn("flex-shrink-0 mt-1", style.color)}>
                {React.cloneElement(style.icon, { className: "h-5 w-5" })}
            </div>
            <div className="flex-grow">
                <p className="text-xs text-muted-foreground font-semibold">{evento.fecha ? format(new Date(evento.fecha), 'dd MMM yyyy, HH:mm', { locale: es }) : 'Fecha no disponible'} | Por: {usuario}</p>
                <h4 className={cn("text-sm font-bold mt-0.5", style.color)}>{evento.tipo_evento || 'Movimiento'}</h4>
                <p className="text-sm text-foreground mt-1">{evento.descripcion}</p>
            </div>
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

    const [gestionState, setGestionState] = useState({
        isOpen: false,
        action: '1',
        detail: '',
    });
    const [isConfirmingGestion, setIsConfirmingGestion] = useState(false);
    
    useEffect(() => {
        if (item.id) {
            setView('details');
        }
    }, [item.id]);

    const actualizarPeriferico = useCallback(async (idEquipo: string, tipoDestino: string, nuevoObjeto: DispositivoAdicionalData | null, mensajeHistorial: string) => {
        if (!item.id) return;
        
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
            mensajeHistorial,
            {
                tipo_periferico: tipoDestino,
                accion: accion
            }
        );

        if (result.success) {
            toast({ title: "Cambio realizado", description: "El periférico ha sido gestionado y se ha guardado la traza en el historial."});
            onSuccess();
        } else {
            toast({ title: "Error", description: result.error || "Error al gestionar el periférico.", variant: "destructive" });
        }
    }, [item.id, item.dispositivosAdicionales, onSuccess, toast]);

    const gestionarCicloVidaPrincipal = useCallback(async (idActivo: string, serial: string, responsableActual: string) => {
      console.log("🛠️ Iniciando gestión para:", idActivo);
      let opcion = prompt(`
    🏢 GESTIÓN DE CICLO DE VIDA
    ---------------------------
    Activo: ${idActivo}
    
    Escribe SOLO el número de la opción:

    1  ->  REASIGNAR (Cambio de Usuario)
    2  ->  ENVIAR A BODEGA (Stock)
    3  ->  ENVIAR A MANTENIMIENTO
    4  ->  BAJA DEFINITIVA
      `);
    
      if (opcion === null) return;
      opcion = opcion.trim();
    
      console.log("Opción elegida:", opcion);
    
      let nuevosDatos: Partial<InventarioEquipoData> = {};
      let traza = "";
    
      switch (opcion) {
        case "1":
          const nuevoUser = prompt("Nombre del Nuevo Responsable:");
          if (!nuevoUser) return;
          const nuevaSede = prompt("Nueva Sede:") || "";
          nuevosDatos = { usuarioAsignado: nuevoUser, ubicacion: nuevaSede, estado: "ASIGNADO" };
          traza = `🔄 REASIGNACIÓN: De ${responsableActual} a ${nuevoUser}`;
          break;
        case "2":
          const motivoBodega = prompt("Motivo de ingreso a Bodega:") || "Devolución";
          nuevosDatos = { usuarioAsignado: "BODEGA TI", area: "Almacén", estado: "EN BODEGA" };
          traza = `📦 ENTRADA A BODEGA: ${motivoBodega}`;
          break;
        case "3":
          const falla = prompt("Falla del equipo:") || "Revisión";
          nuevosDatos = { estado: "EN MANTENIMIENTO" };
          traza = `🛠️ MANTENIMIENTO: ${falla}`;
          break;
        case "4":
          const motivoBaja = prompt("Motivo de la baja:") || "Obsoleto";
          nuevosDatos = { estado: "DE BAJA", usuarioAsignado: "DISPOSICIÓN FINAL" };
          traza = `♻️ BAJA DEFINITIVA: ${motivoBaja}`;
          break;
        default:
          alert("⚠️ Opción '" + opcion + "' no es válida. Escribe solo 1, 2, 3 o 4.");
          return;
      }
    
      if (!confirm(`¿Confirmar cambio?\n\n${traza}`)) return;
    
      try {
        const result = await updateInventarioEquipo(idActivo, nuevosDatos, traza, { estado_nuevo: nuevosDatos.estado });
        if (!result.success) throw new Error(result.error);
        alert("✅ ¡Cambio Exitoso!");
        onSuccess(); // Refresh data
      } catch (error: any) {
        alert("❌ Error en la operación: " + error.message);
        console.error(error);
      }
    }, [onSuccess]);
    
    const gestionarPeriferico = useCallback(async (idEquipo: string, tipo: string, serialViejo: string, placaVieja: string, marcaVieja: string, modeloViejo: string, tieneEquipo: boolean) => {
        if (!tieneEquipo) {
            const serialNuevo = prompt(`🆕 INSTALACIÓN NUEVA\n\nIngresa el SERIAL del nuevo ${tipo}:`);
            if (!serialNuevo) return;
            const placaNueva = prompt(`Ingresa la PLACA/ID (Opcional):`) || "S/P";
            const modeloNuevo = prompt(`Ingresa el MODELO:`) || "";
            await actualizarPeriferico(idEquipo, tipo, 
                { tipo, serial: serialNuevo, placa: placaNueva, modelo: modeloNuevo, estado: 'ASIGNADO' }, 
                `🟢 ALTA DE ACTIVO: Se instaló un nuevo ${tipo} (S/N: ${serialNuevo}).`
            );
            return;
        }

        const menu = `
    📋 GESTIÓN DE CICLO DE VIDA: ${tipo.toUpperCase()}
    Serial: ${serialViejo} | Placa: ${placaVieja}
    
    Escribe el número de la ruta a seguir:

    1️⃣ REUBICACIÓN (Cambio de Usuario/Sede)
       -> Se mueve a otro lugar sin pasar por bodega.

    2️⃣ MANTENIMIENTO / GARANTÍA
       -> Sale a reparación externa o interna.

    3️⃣ LABORATORIO DE APROVECHAMIENTO 🧪
       -> Se retira para usar sus partes como repuestos.

    4️⃣ RETORNO A BODEGA (Stock)
       -> Está funcional y se guarda para luego.

    5️⃣ BAJA DEFINITIVA (RAEE) ♻️
       -> Obsoleto, dañado sin arreglo o robado.
    `;

        const ruta = prompt(menu);
        if (!ruta) return;

        let nuevoItem: DispositivoAdicionalData | null = null;
        let traza = "";
        let motivo = "";

        switch (ruta) {
            case "1":
                const nuevoDestino = prompt("¿A qué Área, Sede o Persona se traslada?") || "Sin especificar";
                traza = `🔄 REUBICACIÓN: El activo salió de este equipo. Nuevo destino: ${nuevoDestino}.`;
                motivo = `Reubicado a: ${nuevoDestino}`;
                break;
            case "2":
                const ticket = prompt("Número de Ticket o Proveedor:") || "Interno";
                const falla = prompt("Describe la falla:") || "Revisión general";
                traza = `🛠️ ENVIADO A MANTENIMIENTO: Proveedor/Ticket: ${ticket}. Falla: ${falla}.`;
                motivo = `Mantenimiento. Falla: ${falla}`;
                break;
            case "3":
                const uso = prompt("¿Qué componentes se van a aprovechar? (Ej: Disco, Fuente)") || "General";
                traza = `🧪 LABORATORIO DE APROVECHAMIENTO: El equipo se retira para canibalización/repuestos. Partes útiles: ${uso}.`;
                motivo = `Laboratorio. Partes: ${uso}`;
                break;
            case "4":
                const estadoFisico = prompt("¿En qué estado ingresa a bodega? (Bueno, Regular, Malo)") || "Bueno";
                traza = `📦 RETORNO A BODEGA: Activo disponible en stock. Estado: ${estadoFisico}.`;
                motivo = `Retorno a bodega. Estado: ${estadoFisico}`;
                break;
            case "5":
                const causa = prompt("Causa de la baja (Obsoleto, Daño Irreparable, Robo):") || "Obsolescencia";
                const actaBaja = prompt("¿Número de Acta de Baja? (Opcional):") || "Pendiente";
                traza = `♻️ BAJA DEFINITIVA: Activo dado de baja del inventario. Causa: ${causa}. Acta: ${actaBaja}.`;
                motivo = `Baja. Causa: ${causa}`;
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
            traza += ` || 📥 SE INSTALÓ REEMPLAZO: Serial ${serialNew}.`;
        }
        
        await actualizarPeriferico(idEquipo, tipo, nuevoItem, traza);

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
        if (view !== 'history') {
            fetchHistory();
            setView('history');
        }
    };
    
    const dato = (valor: any) => valor ? String(valor) : '<span class="text-gray-400 italic">---</span>';
    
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
        if (e.includes('MANTENIMIENTO') || e.includes('EN REPARACIÓN') || e.includes('EN REPARACION')) return 'badge-warning'; // Amarillo
        if (e.includes('BAJA')) return 'badge-danger'; // Rojo
        return 'badge-info'; // Azul por defecto para otros estados
    };

    const activarModoEdicion = () => {
        setIsEditing(true);
    };
    
    const handleFormSuccess = () => {
        setIsEditing(false); 
        onSuccess(); 
    };

    const handleCreateActaClick = () => {
        router.push(`/crear-acta?inventarioId=${item.id}`);
        if(onClose) onClose();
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
    
    const executeGestionCicloVida = async () => {
        const idActivo = item.id;
        const responsableActual = item.usuarioAsignado;
        if (!idActivo) return;

        let nuevosDatos: Partial<InventarioEquipoData> = {};
        let traza = "";

        switch (gestionState.action) {
            case "1": // REASIGNACIÓN
                nuevosDatos = { usuarioAsignado: gestionState.detail, estado: "ASIGNADO" };
                traza = `🔄 REASIGNACIÓN: De ${responsableActual} a ${gestionState.detail}.`;
                break;
            case "2": // BODEGA
                nuevosDatos = { usuarioAsignado: "BODEGA TI", area: "Almacén", estado: "EN BODEGA" };
                traza = `📦 ENTRADA A BODEGA: ${gestionState.detail || 'Disponible'}`;
                break;
            case "3": // MANTENIMIENTO
                nuevosDatos = { estado: "EN MANTENIMIENTO" };
                traza = `🛠️ MANTENIMIENTO: ${gestionState.detail}.`;
                break;
            case "4": // BAJA
                nuevosDatos = { estado: "DE BAJA", usuarioAsignado: "DISPOSICIÓN FINAL" };
                traza = `♻️ BAJA DEFINITIVA: ${gestionState.detail}.`;
                break;
        }

        try {
            const result = await updateInventarioEquipo(idActivo, nuevosDatos, traza, { estado_nuevo: nuevosDatos.estado });
            if (!result.success) throw new Error(result.error);
            toast({ title: "✅ ¡Cambio Exitoso!" });
            onSuccess();
        } catch (error: any) {
            toast({ title: "❌ Error al actualizar", description: error.message, variant: "destructive" });
        } finally {
            setIsConfirmingGestion(false);
            setGestionState(s => ({ ...s, isOpen: false }));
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
        <div className="modal-card">
           <div className="modal-header">
                <Badge className={cn(obtenerClaseEstado(estadoReal), "mb-2.5")}>{estadoReal || 'SIN ESTADO'}</Badge>
                 <Button
                    onClick={() => gestionarCicloVidaPrincipal(item.id, item.serial, item.usuarioAsignado)}
                    className="absolute top-5 right-5 bg-slate-800 hover:bg-slate-700 text-white font-bold py-2 px-4 rounded-lg shadow-md flex items-center gap-2 h-auto z-10">
                    <Settings className="h-4 w-4" /> GESTIONAR ESTADO
                </Button>
                <h2 id="mdlTitulo" className="text-2xl font-bold my-1 text-slate-800">{item.nombreEquipo || 'Sin Nombre'}</h2>
                <p className="text-gray-500">{item.tipo} | <span dangerouslySetInnerHTML={{__html: `${dato(item.marca)} ${dato(item.modelo)}`}} /></p>
            </div>

            <ScrollArea className="flex-grow">
                <div className="modal-body">
                    <Tabs defaultValue="details" value={view} onValueChange={(v) => {
                        if (v === 'history') { handleViewHistory(); } else { setView(v as 'details'); }
                    }}>
                         <TabsList className="w-full flex justify-start rounded-none bg-transparent p-0 border-b">
                            <TabsTrigger value="details" className="flex-none px-4 py-3 h-auto rounded-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:shadow-none data-[state=active]:font-bold bg-transparent text-muted-foreground">
                                <ClipboardList className="mr-2 h-4 w-4"/> Detalles
                            </TabsTrigger>
                            <TabsTrigger value="history" className="flex-none px-4 py-3 h-auto rounded-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:shadow-none data-[state=active]:font-bold bg-transparent text-muted-foreground">
                                <History className="mr-2 h-4 w-4"/> Historial
                            </TabsTrigger>
                        </TabsList>
                        
                        <TabsContent value="details" className="m-0 pt-6">
                            <div className="bg-slate-50 p-4 rounded-lg mb-5 border-l-4 border-blue-500">
                                <div className="text-xs font-bold text-gray-500 uppercase">Usuario Responsable</div>
                                <div className="text-lg font-bold text-gray-800 mt-0.5" dangerouslySetInnerHTML={{__html: dato(item.usuarioAsignado)}}/>
                                <div className="text-xs text-gray-600 flex flex-wrap gap-x-4 gap-y-1 mt-1">
                                    <span className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5"/> {dato(item.email)}</span>
                                    <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5"/> {dato(item.ubicacion)}</span>
                                    <span className="flex items-center gap-1.5">🆔 C.C. {dato(item.cedula)}</span>
                                </div>
                            </div>
                            <h4 className="font-semibold text-blue-700 border-b pb-2 mb-3">⚙️ Ficha Técnica Completa</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-5">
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
                                    <SpecInfo label="Dominio" value={dato(item.dominio || 'NO')} />
                                    <SpecInfo label="AnyDesk" value={dato(item.anydesk)} />
                                </SpecCard>
                                <SpecCard title="Auditoría" className="bg-yellow-100/50 border-yellow-200">
                                    <SpecInfo label="Último Login" value={item.ultimoLogin ? dato(format(new Date(item.ultimoLogin), 'PPP', { locale: es })) : '---'} />
                                    <SpecInfo label="Last Boot" value={item.ultimoArranque ? dato(format(new Date(item.ultimoArranque), 'PPP', { locale: es })) : '---'} />
                                    <SpecInfo label="Last Scan" value={item.ultimoEscaneo ? dato(format(new Date(item.ultimoEscaneo), 'PPP', { locale: es })) : '---'} />
                                    <SpecInfo label="Instalación" value={item.fechaInstalacion ? dato(format(new Date(item.fechaInstalacion), 'PPP', { locale: es })) : '---'} />
                                </SpecCard>
                                <SpecCard title="Seguridad / Móvil" className="bg-blue-100/50 border-blue-200">
                                    <SpecInfo label="IMEI" value={dato(item.imei)} />
                                    <SpecInfo label="PIN" value={dato(item.pin)} />
                                    <SpecInfo label="Eq. Asociado" value={dato(item.equipo_asociado)} />
                                    <SpecInfo label="Email Asoc." value={dato(item.correo_asociado)} />
                                </SpecCard>
                                <SpecCard title="Administrativo">
                                    <SpecInfo label="F. Compra" value={item.fechaCompra ? dato(format(new Date(item.fechaCompra), 'PPP', { locale: es })) : '---'} />
                                    <SpecInfo label="Garantía" value={dato(item.tipo_garantia)} />
                                    <SpecInfo label="Vence" value={item.fechaGarantia ? dato(format(new Date(item.fechaGarantia), 'PPP', { locale: es })) : '---'} />
                                </SpecCard>
                            </div>
                            <div className="bg-amber-50 p-3 rounded-lg border border-amber-200 mb-5">
                                <strong className="text-xs font-bold text-amber-800">📝 OBSERVACIONES</strong>
                                <p className="text-sm mt-1 text-amber-900" dangerouslySetInnerHTML={{ __html: dato(item.observaciones) }}/>
                            </div>
                            <div>
                                <h4 className="font-semibold text-blue-700 border-b pb-2 mb-4">🖱️ Gestión de Periféricos</h4>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                  {['Monitor', 'Impresora', 'Escaner', 'Teléfono IP', 'Teclado', 'Mouse'].map(tipo => {
                                      const dispositivo = item.dispositivosAdicionales?.find(p => p.tipo?.toUpperCase() === tipo.toUpperCase());
                                      const tieneEquipo = !!dispositivo;
                                      const Icono = getIconForDeviceType(tipo);
                                      const serial = dispositivo?.serial || '';
                                      const placa = dispositivo?.placa || '';
                                      const marca = dispositivo?.marca || '';
                                      const modelo = dispositivo?.modelo || '';
                                      
                                      return (
                                        <div key={tipo} className={cn("card-periferico", !tieneEquipo && "card-periferico-vacio")}>
                                            <Button 
                                                variant="ghost" 
                                                size="icon" 
                                                className={cn("btn-gestion-periferico", tieneEquipo ? "btn-editar" : "btn-agregar")} 
                                                title={tieneEquipo ? 'Cambiar o Dar de Baja' : 'Asignar Nuevo'} 
                                                onClick={(e) => { e.stopPropagation(); gestionarPeriferico(item.id!, tipo, serial, placa, marca, modelo, tieneEquipo); }}
                                            >
                                                {tieneEquipo ? <RotateCw className="h-3 w-3" /> : <Plus className="h-4 w-4" />}
                                            </Button>
                                            <div className="text-2xl text-primary/70 mb-1"><Icono/></div>
                                            <div className="font-bold uppercase text-xs text-foreground">{tipo}</div>
                                            <div className="text-xs text-muted-foreground mt-1 text-center" dangerouslySetInnerHTML={{ __html: tieneEquipo ? `S/N: <b>${dato(dispositivo?.serial)}</b><br>Placa: ${dato(dispositivo?.placa)}` : '<span class="italic">No asignado</span>' }} />
                                        </div>
                                      );
                                  })}
                                </div>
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
                {onClose && <Button variant="ghost" onClick={onClose}>Cerrar</Button>}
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
              <Dialog open={gestionState.isOpen} onOpenChange={(open) => setGestionState(s => ({...s, isOpen: open}))}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>⚙️ Gestión de Ciclo de Vida</DialogTitle>
                        <DialogDescription>Selecciona el nuevo destino para este activo.</DialogDescription>
                    </DialogHeader>
                    <div className="py-4 space-y-4">
                        <div className="space-y-1">
                            <Label>Acción a realizar:</Label>
                            <Select value={gestionState.action} onValueChange={(val) => setGestionState(s => ({...s, action: val, detail: ''}))}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="1">👤 Reasignar a Otra Persona</SelectItem>
                                    <SelectItem value="2">📦 Enviar a Bodega (Stock)</SelectItem>
                                    <SelectItem value="3">🛠️ Enviar a Mantenimiento</SelectItem>
                                    <SelectItem value="4">♻️ Baja Definitiva (Salida)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="gestion-detail">{
                                {
                                    '1': 'Nombre del Nuevo Responsable:',
                                    '2': '¿Por qué ingresa a Bodega?',
                                    '3': 'Falla o Motivo del Mantenimiento:',
                                    '4': 'Causa de la Baja:',
                                }[gestionState.action] || 'Detalle'
                            }</Label>
                            <Textarea 
                                id="gestion-detail"
                                value={gestionState.detail}
                                onChange={(e) => setGestionState(s => ({...s, detail: e.target.value}))}
                                placeholder={
                                     {
                                        '1': 'Ej: Juan Pérez',
                                        '2': 'Ej: Devolución de usuario, equipo sobrante...',
                                        '3': 'Ej: No enciende, pantalla azul...',
                                        '4': 'Ej: Obsoleto, Daño irreparable...',
                                    }[gestionState.action] || 'Escribe aquí...'
                                }
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setGestionState(s => ({...s, isOpen: false}))}>Cancelar</Button>
                        <Button onClick={() => setIsConfirmingGestion(true)}>✅ Aplicar Cambio</Button>
                    </DialogFooter>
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
        </div>
    );
}
