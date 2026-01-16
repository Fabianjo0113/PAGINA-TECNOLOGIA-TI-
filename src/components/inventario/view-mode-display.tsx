

"use client";

import React, { useState, useEffect } from 'react';
import type { InventarioEquipoData, ActaData, DispositivoAdicionalData, MantenimientoProgramadoData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format, differenceInDays, isValid } from 'date-fns';
import { Laptop, Monitor, Printer, Scan, Cpu, Server, Package, User, MapPin, Building, Calendar, ShieldCheck, Info, MemoryStick, History, Eye, QrCode, X, Bot, Loader2, FileText, Pencil, Mail, Copy, Check, HeartPulse, Barcode as BarcodeIcon } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { findActas, saveActa } from '@/lib/actions/actas';
import { findPersonalByCedula } from '@/lib/actions/planta-personal';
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

const SpecItem = ({ label, value }: { label: string, value: React.ReactNode }) => (
    <div className="spec-item">
        <strong>{label}</strong>
        <span>{value || 'N/A'}</span>
    </div>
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
    const [isQrDialogOpen, setIsQrDialogOpen] = useState(false);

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
    const procesador = item.processorType || (item as any).processor || 'N/A';
    const ram = item.memoria || (item as any).memory || 'N/A';
    const disco = item.discoDuro || 'N/A';
    const so = item.sistemaOperativo || (item as any).sistema_operativo || 'N/A';
    const placa = item.placa || item.activoFijo || 'S/N';
    
    // --- Cálculo del Estado Real ---
    let estadoReal = item.estado;
    if (!estadoReal || estadoReal === 'NO DEFINIDO') {
        estadoReal = item.usuarioAsignado && item.usuarioAsignado !== 'sin_asignar' ? 'ASIGNADO' : 'EN BODEGA';
    }
    const colorEstado = (estadoReal === 'ASIGNADO' || estadoReal === 'OPERATIVO' || estadoReal === 'Activo') ? '#4caf50' : '#ff9800';

    // --- Iniciales para el Avatar ---
    const nombreResp = item.usuarioAsignado || "Sin Asignar";
    const iniciales = nombreResp.split(" ").map(n => n[0]).slice(0, 2).join("").toUpperCase() || "S/A";
    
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
            <div className="p-4">
                <InventarioForm initialData={item} onSuccess={handleFormSuccess} onCancel={() => setIsEditing(false)} />
            </div>
        );
    }
    
    return (
        <div className="modal-card">
            <div className="modal-header-pro">
              <div>
                  <h2 className="modal-title-main">{item.nombreEquipo || item.nombre}</h2>
                  <p className="modal-subtitle">PLACA: {placa} | S/N: {item.serial || 'N/A'}</p>
              </div>
              <div className="badge-estado-lg" style={{ borderColor: colorEstado, backgroundColor: `${colorEstado}33` }}>
                  <span style={{width:'8px', height:'8px', background:colorEstado, borderRadius:'50%', display:'inline-block', marginRight:'5px'}}></span>
                  {estadoReal}
              </div>
              <button onClick={onClose} className="btn-close-white">&times;</button>
          </div>
            <div className="modal-body">
                {view === 'details' && (
                    <>
                        <div className="user-card-pro">
                            <div className="avatar-circle">{iniciales}</div>
                            <div>
                                <div style={{ fontSize: '12px', color: '#666' }}>Responsable Actual</div>
                                <div style={{ fontWeight: 'bold', fontSize: '16px' }}>{nombreResp}</div>
                                <div style={{ fontSize: '13px', color: '#1976d2' }}>
                                    📍 {item.ubicacion || 'Ubicación no registrada'}
                                </div>
                            </div>
                        </div>
                        
                        <h4 style={{ marginBottom: '15px', color: '#444' }}>⚙️ Especificaciones</h4>
                        <div className="specs-grid-pro">
                            <SpecItem label="Procesador" value={procesador} />
                            <SpecItem label="Memoria RAM" value={ram} />
                            <SpecItem label="Disco Duro" value={disco} />
                            <SpecItem label="Sistema Op." value={so} />
                            <SpecItem label="IP Address" value={item.ip || "DHCP"} />
                        </div>

                        <hr style={{ border: 0, borderTop: '1px dashed #ddd', margin: '20px 0' }}/>

                        <h4 style={{ marginBottom: '15px', color: '#444' }}>🔗 Periféricos Conectados ({item.dispositivosAdicionales?.length || 0})</h4>
                        <div id="contenedorPerifericosGrid" className="accesorios-grid">
                            {item.dispositivosAdicionales && item.dispositivosAdicionales.length > 0 ? (
                                item.dispositivosAdicionales.map((device, index) => (
                                    <PeripheralItem key={index} device={device} />
                                ))
                            ) : (
                                <p className="text-muted-foreground text-sm col-span-full text-center py-4">No hay periféricos vinculados a este equipo.</p>
                            )}
                        </div>
                    </>
                )}

                {view === 'history' && (
                    <>
                        <Button onClick={() => setView('details')} variant="ghost" className="mb-4">
                            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Detalle
                        </Button>
                        <h3 className="text-lg font-semibold mb-4">📜 Historial del Activo</h3>
                        {loadingHistory ? (
                            <div className="flex justify-center p-8"><Loader2 className="h-6 w-6 animate-spin"/></div>
                        ) : (
                            <div className="p-4">
                                {history.length > 0 ? (
                                    history.map(evento => (
                                        <TimelineEvent 
                                            key={evento.id}
                                            fecha={evento.fecha}
                                            tipo_evento={evento.tipo_evento}
                                            descripcion={evento.descripcion}
                                        />
                                    ))
                                ) : (
                                    <p className="text-center text-muted-foreground p-8">No hay movimientos registrados para este equipo.</p>
                                )}
                            </div>
                        )}
                    </>
                )}
            </div>
             <div className="modal-footer" style={{ padding: '15px 25px', background:'#f8f9fa', display:'flex', justifyContent:'flex-end', gap:'10px' }}>
                <Button variant="secondary" onClick={() => setIsQrDialogOpen(true)} style={{ marginRight: 'auto', background: '#34495e', color: 'white' }}>
                    <QrCode className="mr-2 h-4 w-4" /> Ver QR
                </Button>
                <Button variant="secondary" onClick={handleViewHistory}>📜 Historial</Button>
                <Button onClick={activarModoEdicion} className="btn-principal" style={{ background:'#1976d2' }}>✏️ Editar</Button>
                <Button onClick={handleCreateActaClick} className="btn-accion-especial" style={{background:'#2ecc71', color:'white', border:'none', padding:'8px 15px', borderRadius:'5px'}}>📝 Ir a Acta</Button>
            </div>
            <Dialog open={isQrDialogOpen} onOpenChange={setIsQrDialogOpen}>
                <DialogContent>
                    <div id="printable-qr-area">
                        <DialogHeader className="text-center">
                            <DialogTitle>Identificación de Activo</DialogTitle>
                            <DialogDescription>
                                {item.modelo || 'Modelo no especificado'}
                            </DialogDescription>
                        </DialogHeader>
                        <div className="flex flex-col items-center justify-center p-4 gap-4">
                            <QRCode
                                value={`ACTIVO: ${placa}\nSERIAL: ${item.serial || 'N/A'}\nMODELO: ${item.modelo || 'N/A'}\nPROPIEDAD DE LA EMPRESA`}
                                size={180}
                                level="H"
                                includeMargin={true}
                            />
                            <div className="font-mono font-bold text-lg bg-muted p-2 rounded-md">
                                {item.placa || item.activoFijo || 'N/A'}
                            </div>
                        </div>
                    </div>
                    <DialogFooter className="print-hide">
                        <Button variant="outline" onClick={() => setIsQrDialogOpen(false)}>Cerrar</Button>
                        <Button onClick={() => {
                            toast({ title: '💡 Tip', description: "Configura tu impresora en tamaño 'Etiqueta' o '50x50mm' para que salga perfecto." });
                            window.print();
                        }}>
                            <Printer className="mr-2 h-4 w-4" /> Imprimir Sticker
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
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

