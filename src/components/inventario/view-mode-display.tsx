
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
import { analyzeEquipment } from '@/ai/flows/analyze-equipment-flow';
import { redactarSolicitudSoporte } from '@/ai/flows/redactar-solicitud-flow';
import Link from 'next/link';
import { es } from 'date-fns/locale';
import QRCode from 'qrcode.react';
import Barcode from 'react-barcode';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { ScrollArea } from '../ui/scroll-area';
import { InventarioForm } from '@/components/inventario-form';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion';
import { Skeleton } from '../ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { Input } from '../ui/input';
import { useRouter } from 'next/navigation';
import { updateInventarioEquipo } from '@/lib/actions/inventory';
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
    <div className="spec-box">
        <strong className="spec-label">{label}</strong>
        <span className="spec-value">{value || 'N/A'}</span>
    </div>
);

const PeripheralItem = ({ device }: { device: DispositivoAdicionalData }) => {
    const DeviceIcon = getIconForDeviceType(device.tipo);
    return (
        <div className="accesorio-mini-card">
            <div className="avatar-circle">
                <DeviceIcon className="h-5 w-5" />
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
    
    const estadoClasses = item.estado === 'Activo' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';


    return (
        <div className="modal-card">
            <div className="modal-header-pro">
                <div>
                  <h2 className="modal-title-main">{item.nombreEquipo || item.nombre}</h2>
                  <p className="modal-subtitle">S/N: {item.serial || 'N/A'}</p>
                </div>
                <div className={cn("badge-estado-lg", estadoClasses)}>
                    {item.estado}
                </div>
            </div>
            <ScrollArea className="max-h-[70vh]">
                <div className="modal-body">
                    <div className="user-card-pro">
                        <div className="avatar-circle"><User className="h-6 w-6"/></div>
                        <div>
                            <p className="font-bold text-base">{item.usuarioAsignado || 'Sin Asignar'}</p>
                            <p className="text-sm text-gray-600">{item.ubicacion} - {item.regional}</p>
                        </div>
                    </div>
                    
                    <div className="seccion-principal">
                        <h4>🖥️ Equipo Principal</h4>
                        <div className="specs-grid-pro" id="mdlSpecs">
                            <SpecItem label="Tipo" value={item.tipo} />
                            <SpecItem label="Marca" value={item.marca} />
                            <SpecItem label="Modelo" value={item.modelo} />
                            <SpecItem label="Placa" value={item.placa} />
                             <SpecItem label="Procesador" value={item.processorType} />
                             <SpecItem label="Memoria RAM" value={item.memoria} />
                             <SpecItem label="S.O." value={item.sistemaOperativo} />
                        </div>
                    </div>

                    <hr className="my-4"/>

                    <div className="seccion-perifericos">
                        <h4>🔗 Accesorios Conectados (Combo)</h4>
                        <div id="listaPerifericos" className="accesorios-grid">
                            {item.dispositivosAdicionales && item.dispositivosAdicionales.length > 0 ? (
                                item.dispositivosAdicionales.map((device, index) => (
                                    <PeripheralItem key={index} device={device} />
                                ))
                            ) : (
                                <p className="text-muted-foreground text-sm col-span-full text-center py-4">No hay accesorios vinculados a este equipo.</p>
                            )}
                        </div>
                    </div>
                </div>
            </ScrollArea>
            <div className="modal-footer">
                <Button variant="secondary" onClick={handleCreateActaClick}><FileText className="mr-2 h-4 w-4"/> Crear Acta</Button>
                <Button onClick={() => setIsEditing(true)}><Pencil className="mr-2 h-4 w-4"/> Editar Equipo</Button>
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
