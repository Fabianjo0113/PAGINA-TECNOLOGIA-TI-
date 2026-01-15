
"use client";

import React, { useState, useEffect } from 'react';
import type { InventarioEquipoData, ActaData, DispositivoAdicionalData, MantenimientoProgramadoData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format, differenceInDays, isValid } from 'date-fns';
import { Laptop, Monitor, Printer, Scan, Cpu, Server, Package, User, MapPin, Building, Calendar, ShieldCheck, Info, MemoryStick, History, Eye, QrCode, X, Bot, Loader2, FileText, Pencil, Mail, Copy, Check, HeartPulse, Barcode as BarcodeIcon, ArrowLeft } from 'lucide-react';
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
import { updateInventarioEquipo } from '@/lib/actions/inventory';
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

export function ViewModeDisplay({ item, onSuccess, onClose }: ViewModeDisplayProps) {
    const { t } = useLanguage();
    const router = useRouter();
    const [isEditing, setIsEditing] = useState(false);
    const { toast } = useToast();
    const [isActaFormOpen, setIsActaFormOpen] = useState(false);
    const [actaInitialData, setActaInitialData] = useState<Partial<ActaData> | null>(null);
    const [isSavingActa, setIsSavingActa] = useState(false);
    const [view, setView] = useState<'details' | 'history'>('details');
    const [history, setHistory] = useState<ActaData[]>([]);
    const [loadingHistory, setLoadingHistory] = useState(false);
    
    // --- Lógica de Datos a Prueba de Fallos ---
    const procesador = item.processorType || (item as any).processor || 'N/A';
    const ram = item.memoria || (item as any).memory || 'N/A';
    const disco = (item as any).especificaciones?.disco || 'N/A'; // Assuming 'disco' might be in a nested object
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

    const fetchHistory = async () => {
        if (!item.serial) return;
        setLoadingHistory(true);
        const actas = await findActas(item.serial);
        setHistory(actas);
        setLoadingHistory(false);
    };

    const handleViewHistory = () => {
        fetchHistory();
        setView('history');
    };
    
    const activarModoEdicion = () => {
        setIsEditing(true);
    };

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
        if (result.id) {
            toast({ title: `Acta ${status === 'Borrador' ? 'guardada como borrador' : 'finalizada'}`, description: 'El acta se ha creado exitosamente.' });
            setIsActaFormOpen(false);
            onSuccess(); // Refresh parent data
        } else {
            toast({ title: "Error", description: result.error || 'No se pudo guardar el acta.', variant: 'destructive' });
        }
    };
    
    const handleFormSuccess = () => {
        setIsEditing(false); 
        onSuccess(); 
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
                    <h2 className="modal-title-main">{item.tipo} {item.marca} {item.modelo}</h2>
                    <p className="modal-subtitle">PLACA: {placa} | S/N: {item.serial || 'N/A'}</p>
                </div>
                <div className="badge-estado-lg" style={{ borderColor: colorEstado, backgroundColor: `${colorEstado}33` }}>
                    <span style={{width:'8px', height:'8px', background:colorEstado, borderRadius:'50%', display:'inline-block', marginRight:'5px'}}></span>
                    {estadoReal}
                </div>
                <button onClick={onClose} className="btn-close-white">&times;</button>
            </div>
            <ScrollArea className="max-h-[70vh]">
                <div className="modal-body" style={{ padding: '25px' }}>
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
                        <div style={{ padding: '10px' }}>
                            <Button onClick={() => setView('details')} variant="ghost" className="mb-4">
                                <ArrowLeft className="mr-2 h-4 w-4" /> Volver al equipo
                            </Button>
                            <h3 className="text-lg font-semibold mb-4">📜 Historial del Activo</h3>
                            {loadingHistory ? <div className="flex justify-center p-8"><Loader2 className="h-6 w-6 animate-spin"/></div> : (
                                <div className="timeline space-y-4">
                                    {history.length > 0 ? history.map(acta => (
                                        <div key={acta.id} className="evento-timeline p-3 border-l-2 border-primary pl-4">
                                            <div className="fecha text-xs font-bold text-primary">{acta.fechaCreacion ? format(new Date(acta.fechaCreacion as string), 'dd MMM yyyy', {locale: es}) : 'Fecha no disponible'}</div>
                                            <div className="contenido mt-1">
                                                <strong className="text-sm">Mantenimiento Preventivo ({acta.consecutivo})</strong>
                                                <p className="text-xs text-muted-foreground">Realizado por: {acta.firmaEntregaNombre}</p>
                                            </div>
                                        </div>
                                    )) : (
                                        <div className="text-center text-muted-foreground p-8">No se encontró historial de mantenimiento.</div>
                                    )}
                                     <div className="evento-timeline p-3 border-l-2 border-gray-300 pl-4">
                                        <div className="fecha text-xs font-bold text-gray-500">{item.createdAt ? format(new Date(item.createdAt), 'dd MMM yyyy', {locale: es}) : 'Fecha no disponible'}</div>
                                        <div className="contenido mt-1">
                                            <strong className="text-sm">Registro Inicial en Inventario</strong>
                                            <p className="text-xs text-muted-foreground">El equipo fue añadido al sistema.</p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                </div>
            </ScrollArea>
             <div className="modal-footer" style={{ padding: '15px 25px', background:'#f8f9fa', borderTop:'1px solid #eee', display:'flex', justifyContent:'flex-end', gap:'10px' }}>
                <Button variant="secondary" onClick={handleViewHistory}>📜 Historial</Button>
                <Button onClick={activarModoEdicion}>✏️ Editar</Button>
                <Button onClick={handleCreateActaClick} className="bg-[#2ecc71] text-white hover:bg-[#27ae60]">🖨️ Acta</Button>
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
