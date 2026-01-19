

"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { InventarioEquipoData, ActaData, DispositivoAdicionalData, MantenimientoProgramadoData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format, differenceInDays, isValid } from 'date-fns';
import { Laptop, Monitor, Printer, Scan, Cpu, Server, Package, User, MapPin, Building, Calendar, ShieldCheck, Info, MemoryStick, History, Eye, QrCode, X, Bot, Loader2, FileText, Pencil, Mail, Copy, Check, HeartPulse, Barcode as BarcodeIcon, RotateCw, Plus, Keyboard, Mouse, Settings, Trash2, Wrench, PlusCircle, ArrowLeftRight, ClipboardList } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { findActas, saveActa } from '@/lib/actions/actas';
import { analyzeEquipment } from '@/ai/flows/analyze-equipment-flow';
import { redactarSolicitudSoporte } from '@/ai/flows/redactar-solicitud-flow';
import Link from 'next/link';
import { es } from 'date-fns/locale';
import QRCode from 'qrcode.react';
import Barcode from 'react-barcode';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area";
import { InventarioForm } from '@/components/inventario-form';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import { Skeleton } from './ui/skeleton';
import { useToast } from "@/hooks/use-toast";
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { Input } from './ui/input';
import { useRouter } from 'next/navigation';
import { updateInventarioEquipo, getInventarioHistory } from '@/lib/actions/inventory';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { DatePicker } from './ui/date-picker';
import { Combobox } from './ui/combobox';
import { regionalData, nomenclatureData, dependenciaOptions } from '@/lib/nomenclatura-data';
import { ActaForm } from '@/components/acta-form';
import { useLanguage } from '@/context/language-context';
import { saveMaintenanceVisit } from '@/lib/actions/maintenance-schedule';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from './ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MantenimientoProgramadoObjectSchema } from '@/lib/schema';
import { generarEtiquetaQR } from '@/lib/app-global';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

function obtenerTextoDestino(opcion: string) {
    if (opcion === "1") return "REUBICACIÓN / NUEVO USUARIO";
    if (opcion === "2") return "PROVEEDOR DE MANTENIMIENTO";
    if (opcion === "3") return "LABORATORIO TI (REPUESTOS)";
    if (opcion === "4") return "ALMACÉN / BODEGA TI";
    if (opcion === "5") return "DISPOSICIÓN FINAL (RAEE)";
    return "OTRO";
}


function generarActaMovimiento(datosActa: any) {
    // 1. CONFIGURACIÓN CORPORATIVA (Ajusta aquí tu logo)
    const EMPRESA = "MUTUAL SER EPS"; // O el nombre exacto de tu empresa
    const LOGO_URL = "https://i.ibb.co/VWKHwtkh/logo-mutualser.png"; // ⚠️ CAMBIA ESTO por la URL de tu logo real
    const FECHA = new Date().toLocaleString();
    
    // 2. CREAR VENTANA DE IMPRESIÓN
    const ventana = window.open('', 'PRINT', 'height=800,width=1000');
    if (!ventana) return;

    ventana.document.write(`
        <html>
        <head>
            <title>Acta de Movimiento - ${datosActa.serial}</title>
            <style>
                body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; font-size: 12px; color: #333; margin: 0; padding: 20px; }
                
                /* ENCABEZADO TIPO ISO */
                .header-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; border: 1px solid #333; }
                .header-table td { padding: 10px; border: 1px solid #333; text-align: center; }
                .titulo-doc { font-size: 16px; font-weight: bold; text-transform: uppercase; }
                .codigo-iso { font-size: 10px; color: #666; }

                /* SECCIONES */
                .section-title { 
                    background-color: #0d47a1; /* Azul Corporativo */
                    color: white; 
                    padding: 5px 10px; 
                    font-weight: bold; 
                    text-transform: uppercase; 
                    font-size: 11px;
                    margin-top: 15px;
                    border-radius: 4px 4px 0 0;
                }
                
                .info-table { width: 100%; border-collapse: collapse; border: 1px solid #ccc; margin-bottom: 10px; }
                .info-table td, .info-table th { padding: 6px 10px; border: 1px solid #ccc; text-align: left; vertical-align: top; }
                .label { font-weight: bold; background-color: #f4f6f9; width: 25%; color: #444; }

                /* FIRMAS */
                .firmas-container { display: flex; justify-content: space-between; margin-top: 60px; page-break-inside: avoid; }
                .firma-box { width: 45%; border-top: 1px solid #333; text-align: center; padding-top: 10px; }
                
                /* PIE DE PÁGINA */
                .footer { margin-top: 30px; font-size: 9px; color: #777; text-align: center; border-top: 1px solid #eee; padding-top: 10px; }

                /* MODO IMPRESIÓN */
                @media print {
                    @page { margin: 1cm; size: A4; }
                    body { -webkit-print-color-adjust: exact; }
                    .no-print { display: none; }
                }
            </style>
        </head>
        <body>
            
            <table class="header-table">
                <tr>
                    <td width="20%"><img src="${LOGO_URL}" style="max-height: 50px; max-width: 100%;"></td>
                    <td width="60%">
                        <div class="titulo-doc">ACTA DE MOVIMIENTO DE ACTIVOS TI</div>
                        <div style="font-size:11px; margin-top:5px;">GERENCIA DE TECNOLOGÍA</div>
                    </td>
                    <td width="20%">
                        <div class="codigo-iso">CÓDIGO: TI-F-004</div>
                        <div class="codigo-iso">VERSIÓN: 2.0</div>
                        <div class="codigo-iso">FECHA: ${new Date().toLocaleDateString()}</div>
                    </td>
                </tr>
            </table>

            <p style="text-align: justify; margin-bottom: 15px;">
                Por medio del presente documento se deja constancia del movimiento, estado y custodia del activo tecnológico descrito a continuación, siguiendo los lineamientos de la política de inventarios de <b>${EMPRESA}</b>.
            </p>

            <div class="section-title">1. DETALLE DEL MOVIMIENTO</div>
            <table class="info-table">
                <tr>
                    <td class="label">TIPO DE MOVIMIENTO:</td>
                    <td style="font-weight:bold; color:#d32f2f;">${datosActa.tipoMovimiento}</td>
                    <td class="label">FECHA Y HORA:</td>
                    <td>${FECHA}</td>
                </tr>
                <tr>
                    <td class="label">ORIGEN / CUSTODIO ANTERIOR:</td>
                    <td>${datosActa.origen}</td>
                    <td class="label">DESTINO / NUEVO CUSTODIO:</td>
                    <td>${datosActa.destino}</td>
                </tr>
                <tr>
                    <td class="label">MOTIVO / OBSERVACIÓN:</td>
                    <td colspan="3">${datosActa.motivo}</td>
                </tr>
            </table>

            <div class="section-title">2. IDENTIFICACIÓN DEL ACTIVO</div>
            <table class="info-table">
                <tr>
                    <td class="label">TIPO DE DISPOSITIVO:</td>
                    <td>${datosActa.tipoEquipo}</td>
                    <td class="label">PLACA DE INVENTARIO:</td>
                    <td>${datosActa.placa}</td>
                </tr>
                <tr>
                    <td class="label">MARCA:</td>
                    <td>${datosActa.marca || 'GENÉRICO'}</td>
                    <td class="label">MODELO:</td>
                    <td>${datosActa.modelo || 'N/A'}</td>
                </tr>
                <tr>
                    <td class="label">NÚMERO DE SERIAL:</td>
                    <td colspan="3" style="font-family: monospace; font-size: 14px; font-weight: bold;">${datosActa.serial}</td>
                </tr>
            </table>

            <div class="section-title">3. COMPROMISO Y DECLARACIÓN</div>
            <div style="border: 1px solid #ccc; padding: 10px; font-size: 11px; background: #fff;">
                <p style="margin:0;">
                    El receptor declara recibir el equipo anteriormente descrito. 
                    Si el destino es <b>MANTENIMIENTO/LABORATORIO</b>, el técnico responsable asume la custodia temporal.
                    Si el destino es <b>BAJA/BODEGA</b>, el área de almacén certifica el ingreso físico del activo.
                </p>
            </div>

            <div class="firmas-container">
                <div class="firma-box">
                    <b>ENTREGADO POR (TI / USUARIO)</b><br><br><br>
                    ____________________________________<br>
                    Nombre: ${datosActa.usuarioEntrega}<br>
                    Cargo: Responsable de Activo
                </div>
                <div class="firma-box">
                    <b>RECIBIDO POR (TÉCNICO / BODEGA / USUARIO)</b><br><br><br>
                    ____________________________________<br>
                    Nombre: ____________________________<br>
                    Fecha: ____/____/______
                </div>
            </div>

            <div class="footer">
                Documento generado automáticamente por el Sistema de Gestión de Inventarios - ${EMPRESA} | Página 1 de 1
            </div>

            <script>
                // Imprimir automáticamente al abrir
                window.onload = function() { window.print(); window.close(); }
            </script>
        </body>
        </html>
    `);

    ventana.document.close(); // Necesario para que termine de cargar
    ventana.focus();
}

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
            <span className="text-right truncate" dangerouslySetInnerHTML={{ __html: content as string }} />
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

    if (desc.includes("BAJA") || type.includes("BAJA")) return { icon: <Trash2 className="h-4 w-4"/>, className: 'evt-baja' };
    if (desc.includes("BODEGA") || desc.includes("SALIDA")) return { icon: <Package className="h-4 w-4"/>, className: 'evt-bodega' };
    if (desc.includes("MANTENIMIENTO") || type.includes("MANTENIMIENTO")) return { icon: <Wrench className="h-4 w-4"/>, className: 'evt-mto' };
    if (desc.includes("NUEVO") || desc.includes("ALTA") || type.includes("CREACIÓN")) return { icon: <PlusCircle className="h-4 w-4"/>, className: 'evt-nuevo' };
    if (desc.includes('REUBICACIÓN') || desc.includes('REASIGNACIÓN')) return { icon: <ArrowLeftRight className="h-4 w-4"/>, className: ''}; 
    if (desc.includes('CAMBIO')) return { icon: <Pencil className="h-4 w-4"/>, className: ''};

    return { icon: <Pencil className="h-4 w-4"/>, className: '' };
};

const TimelineEvent = ({ evento }: { evento: any }) => {
    const style = getEventStyle(evento.tipo_evento, evento.descripcion);
    const usuario = evento.usuario_cambio || evento.usuario_admin || 'Sistema';

    return (
        <div className={cn("timeline-item", style.className)}>
            <div className="timeline-icon">{style.icon}</div>
            <div className="timeline-content">
                <p className="timeline-date">{evento.fecha ? format(new Date(evento.fecha), 'dd MMM yyyy, HH:mm', { locale: es }) : 'Fecha no disponible'} | Por: {usuario}</p>
                <h4 className="timeline-title">{evento.tipo_evento || 'Movimiento'}</h4>
                <p className="timeline-desc">{evento.descripcion}</p>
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
    
    useEffect(() => {
        // Reset to details view whenever the item changes
        setView('details');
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

        if (confirm("✅ El movimiento fue registrado con éxito.\n\n¿Deseas GENERAR EL ACTA DE MOVIMIENTO (PDF) para firmar?")) {
            const datosParaPDF = {
                tipoMovimiento: "TRASLADO / " + (ruta === "5" ? "BAJA DE ACTIVO" : "REASIGNACIÓN"),
                fecha: new Date().toLocaleString(),
                origen: `Equipo: ${placaVieja} (Usuario: ${item.usuarioAsignado})`,
                destino: obtenerTextoDestino(ruta!),
                motivo: motivo + " | " + traza,
                tipoEquipo: tipo,
                placa: placaVieja,
                serial: serialViejo,
                marca: marcaVieja || 'VER FICHA',
                modelo: modeloViejo || 'VER FICHA',
                usuarioEntrega: "Área de Tecnología"
            };
            generarActaMovimiento(datosParaPDF);
        }
    }, [actualizarPeriferico, toast, item.usuarioAsignado]);

    const gestionarCicloVidaPrincipal = async (idActivo?: string, serial?: string, responsableActual?: string) => {
        if (!idActivo) return;
    
        const menu = `
        🏢 GESTIÓN DE CICLO DE VIDA DEL EQUIPO PRINCIPAL
        Activo: ${idActivo} | Usuario: ${responsableActual}
        
        Selecciona el nuevo destino de este equipo:
    
        1️⃣ REASIGNACIÓN DIRECTA
           -> Pasa a otro usuario inmediatamente (Ej: Cambio de dueño).
    
        2️⃣ RETORNO A BODEGA (Stock)
           -> El usuario recibe uno nuevo (o se va), y este equipo queda libre.
           -> (Estado cambia a EN BODEGA).
    
        3️⃣ ENVIAR A MANTENIMIENTO
           -> El equipo presenta fallas y sale a reparación.
           -> (Estado cambia a EN MANTENIMIENTO).
    
        4️⃣ BAJA DEFINITIVA / OBSOLETO ♻️
           -> El equipo ya no sirve o es muy viejo.
           -> (Estado cambia a DE BAJA).
        `;
    
        const opcion = prompt(menu);
        if (!opcion) return;
    
        let nuevosDatos: Partial<InventarioEquipoData> = {};
        let traza = "";
        let tipoMovimientoTexto = "";
        let destinoTexto = "";
    
        switch (opcion) {
            case "1": // REASIGNACIÓN
                const nuevoUser = prompt("Nombre del NUEVO Responsable:") || "Sin Asignar";
                const nuevaCedula = prompt("Cédula del Nuevo Responsable:") || "";
                const nuevaUbi = prompt("Nueva Sede/Ubicación:") || "";
                
                nuevosDatos = {
                    usuarioAsignado: nuevoUser,
                    cedula: nuevaCedula,
                    ubicacion: nuevaUbi,
                    estado: "Activo"
                };
                traza = `🔄 REASIGNACIÓN DE USUARIO: De ${responsableActual} a ${nuevoUser}.`;
                tipoMovimientoTexto = "REASIGNACIÓN DE ACTIVO";
                destinoTexto = nuevoUser + " (" + nuevaUbi + ")";
                break;
    
            case "2": // BODEGA
                const motivoStock = prompt("¿Por qué ingresa a bodega? (Ej: Usuario recibió equipo nuevo):") || "Devolución";
                
                nuevosDatos = {
                    usuarioAsignado: "ALMACÉN TI / BODEGA",
                    cedula: "N/A",
                    area: "Stock Tecnología",
                    estado: "En bodega"
                };
                traza = `📦 INGRESO A BODEGA: El equipo queda libre. Motivo: ${motivoStock}.`;
                tipoMovimientoTexto = "DEVOLUCIÓN A STOCK";
                destinoTexto = "BODEGA DE TECNOLOGÍA";
                break;
    
            case "3": // MANTENIMIENTO
                const falla = prompt("Descripción de la falla o motivo:") || "Preventivo";
                
                nuevosDatos = {
                    estado: "En reparación"
                };
                traza = `🛠️ ENTRADA A MANTENIMIENTO: ${falla}.`;
                tipoMovimientoTexto = "SALIDA A MANTENIMIENTO";
                destinoTexto = "TALLER / PROVEEDOR";
                break;
    
            case "4": // BAJA
                const concepto = prompt("Concepto técnico de la baja:") || "Obsolescencia";
                
                nuevosDatos = {
                    usuarioAsignado: "DISPOSICIÓN FINAL",
                    estado: "Baja",
                    ubicacion: "Almacén RAEE"
                };
                traza = `♻️ BAJA DE ACTIVO: Retiro definitivo del inventario. Concepto: ${concepto}.`;
                tipoMovimientoTexto = "BAJA DEFINITIVA";
                destinoTexto = "GESTOR DE RESIDUOS / DONACIÓN";
                break;
    
            default:
                toast({title: "Opción no válida.", variant: 'destructive'});
                return;
        }
    
        if(!confirm(`⚠️ ¿Seguro que deseas aplicar este cambio?\n\n${traza}`)) return;
    
        try {
            const result = await updateInventarioEquipo(idActivo, nuevosDatos, traza, { estado_nuevo: nuevosDatos.estado || "No cambia" });

            if (!result.success) {
                throw new Error(result.error);
            }
    
            toast({title: "✅ Estado del equipo actualizado correctamente."});
    
            if(confirm("¿Deseas generar el ACTA DE NOVEDAD (PDF)?")) {
                generarActaMovimiento({
                    tipoMovimiento: tipoMovimientoTexto,
                    origen: responsableActual,
                    destino: destinoTexto,
                    motivo: traza,
                    tipoEquipo: "EQUIPO DE CÓMPUTO",
                    placa: item.placa || item.activoFijo,
                    serial: serial,
                    marca: item.marca || "VER FICHA", 
                    modelo: item.modelo || "VER FICHA",
                    usuarioEntrega: "Tecnología"
                });
            }
            onSuccess();
    
        } catch (e: any) {
            console.error(e);
            toast({title: "Error al actualizar el equipo.", variant: 'destructive'});
        }
    }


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
        if (!estado) return 'bg-gray-100 text-gray-800';
        const e = estado.toUpperCase();
        if (e === 'ASIGNADO' || e === 'ACTIVO') return 'bg-green-100 text-green-700';
        if (e.includes('BODEGA') || e.includes('STOCK')) return 'bg-gray-100 text-gray-800';
        if (e.includes('MANTENIMIENTO') || e.includes('REPARACION') || e.includes('EN REPARACIÓN')) return 'bg-yellow-100 text-yellow-800';
        if (e.includes('BAJA') || e.includes('DAÑO') || e.includes('FALLA')) return 'bg-red-100 text-red-700';
        return 'bg-blue-100 text-blue-800';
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
           <div className="bg-white p-5 rounded-t-lg mb-5 border-b border-gray-200 shadow-sm relative">
                <Badge className={cn(obtenerClaseEstado(estadoReal), "mb-2.5")}>{estadoReal || 'SIN ESTADO'}</Badge>
                <Button 
                    onClick={() => gestionarCicloVidaPrincipal(item.id, item.serial, item.usuarioAsignado)}
                    className="absolute top-5 right-5 bg-slate-800 hover:bg-slate-700 text-white font-bold py-2 px-4 rounded-lg shadow-md flex items-center gap-2 h-auto z-10">
                    <Settings className="h-4 w-4" /> GESTIONAR ESTADO
                </Button>
                <h2 className="text-2xl font-bold my-1 text-slate-800">{item.nombreEquipo || 'Sin Nombre'}</h2>
                <p className="text-gray-500">{item.tipo || 'Equipo'} | <span dangerouslySetInnerHTML={{__html: `${dato(item.marca)} ${dato(item.modelo)}`}} /></p>
            </div>

            <ScrollArea className="flex-grow">
                <div className="p-6 pt-0">
                    <Tabs defaultValue="details" value={view} onValueChange={(v) => {
                        if (v === 'history') {
                            handleViewHistory();
                        } else {
                            setView(v as 'details');
                        }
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
                        <TabsContent value="history" className="m-0 pt-6">
                            <div className="timeline-container">{loadingHistory ? (<div className="flex justify-center p-8"><Loader2 className="h-6 w-6 animate-spin"/></div>) : (history.length > 0 ? (history.map(evento => (<TimelineEvent key={evento.id} evento={evento} />))) : (<p className="text-center text-muted-foreground p-8">No hay movimientos registrados.</p>))}</div>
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
        </div>
    );
}

    