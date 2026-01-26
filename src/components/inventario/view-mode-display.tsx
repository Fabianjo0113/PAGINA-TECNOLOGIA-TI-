
"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import type { InventarioEquipoData, ActaData, DispositivoAdicionalData, MantenimientoProgramadoData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format, differenceInDays, isValid } from 'date-fns';
import { Laptop, Monitor, Printer, Scan, Cpu, Server, Package, User, MapPin, Building, Calendar, ShieldCheck, Info, MemoryStick, History, Eye, QrCode, X, Bot, Loader2, FileText, Pencil, Mail, Copy, Check, HeartPulse, Barcode as BarcodeIcon, RotateCw, Plus, Keyboard, Mouse, Settings, Trash2, Wrench, PlusCircle, ArrowLeftRight, ClipboardList, File, Download, Camera, Upload, HardDrive, Shield, Globe, Link as LinkIcon, Save } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { findActas, saveActa } from '@/lib/actions/actas';
import { analyzeEquipment } from '@/ai/flows/analyze-equipment-flow';
import { redactarSolicitudSoporte } from '@/ai/flows/redactar-solicitud-flow';
import Link from 'next/link';
import { es } from 'date-fns/locale';
import QRCode from 'qrcode.react';
import Barcode from 'react-barcode';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter as ShadcnAlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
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
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MantenimientoProgramadoObjectSchema, InventarioEquipoSchema, equipoEstados, sistemaOperativoOptions, processorOptions, memoryOptions, PartialInventarioEquipoSchema } from '@/lib/schema';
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
import { regions } from '@/lib/regional-data';


interface ViewModeDisplayProps {
    item: Partial<InventarioEquipoData &amp; { id: string }>;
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
    <div className={cn('flex flex-col', colSpan === 2 &amp;&amp; 'md:col-span-2')}>
        <span className="text-xs text-gray-400 uppercase tracking-wider">{label}</span>
        <p className="text-sm font-medium text-gray-800 truncate" title={String(value)}>{value || 'N/A'}</p>
    </div>
);

const PeripheralItem = ({ device, onManage }: { device: Partial<InventarioEquipoData>, onManage: () => void }) => {
    const DeviceIcon = getIconForDeviceType(device.tipo);
    return (
        <Card className="item-periferico group relative flex-row items-center gap-3 p-3 hover:shadow-md transition-shadow">
            <div className="icono-tipo">
                <DeviceIcon />
            </div>
            <div className="flex-1">
                <p className="font-bold text-sm">{device.tipo}</p>
                <p className="text-xs text-muted-foreground">{device.modelo || ''} | S/N: {device.serial || 'N/A'}</p>
                <p className="text-[10px] text-gray-400">Placa: {device.placa || 'N/A'}</p>
            </div>
             <Button
                size="sm"
                variant="outline"
                className="opacity-0 group-hover:opacity-100 transition-opacity h-8"
                onClick={(e) => { e.stopPropagation(); onManage(); }}
            >
                <Settings className="h-4 w-4" />
            </Button>
        </Card>
    );
};

const getEventStyle = (eventType?: string, description?: string) => {
    const type = eventType?.toUpperCase() || "";
    const desc = description?.toUpperCase() || "";

    if (desc.includes("BAJA")) return { icon: <Trash2 />, color: 'text-red-600' };
    if (desc.includes("BODEGA")) return { icon: <Package />, color: 'text-gray-600' };
    if (desc.includes("MANTENIMIENTO")) return { icon: <Wrench />, color: 'text-orange-600' };
    if (desc.includes("REASIGNACIÓN") || desc.includes("CAMBIO DE DUEÑO")) return { icon: <User />, color: 'text-green-600' };
    if (desc.includes("NUEVO") || desc.includes("ALTA") || type.includes("CREACIÓN") || type.includes("GESTIÓN DE PERIFÉRICO") || type.includes("DESVINCULACIÓN")) return { icon: <PlusCircle />, color: 'text-blue-600' };

    return { icon: <Pencil />, color: 'text-blue-600' };
};

const TimelineEvent = ({ evento, isLast }: { evento: any, isLast: boolean }) => {
    const { t } = useLanguage();
    const style = getEventStyle(evento.tipo_evento, evento.descripcion);
    const usuario = evento.usuario_cambio || evento.usuario_admin || 'Sistema';
    const tipoEventoKey = (evento.tipo_evento || '').toLowerCase().replace(/ /g, '_');
    const tipoEventoTraducido = t(tipoEventoKey as any, evento.tipo_evento);

    return (
        <div className="relative pl-8">
            {!isLast &amp;&amp; <div className="absolute left-[7px] top-4 -bottom-4 w-0.5 bg-border"></div>}
            <div className="absolute left-0 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-background">
                 <div className={cn("flex h-4 w-4 items-center justify-center rounded-full", style.color.replace('text-', 'bg-') + '/20')}>
                    {React.cloneElement(style.icon, { className: cn("h-4 w-4 p-0.5", style.color) })}
                 </div>
            </div>
            <div className="pl-4">
                <div className="flex justify-between items-center">
                    <h4 className="text-sm font-bold text-foreground">{tipoEventoTraducido}</h4>
                    <p className="text-xs text-muted-foreground">{evento.fecha ? format(new Date(evento.fecha), 'dd MMM yyyy, HH:mm', { locale: es }) : 'Fecha no disponible'}</p>
                </div>
                 <p className="text-xs text-muted-foreground mt-1">Por: {usuario}</p>
                <p className="text-sm text-foreground mt-2">{evento.descripcion}</p>
            </div>
        </div>
    );
};

const dato = (valor: any) => valor || 'N/A';

export function ViewModeDisplay({ item, onSuccess, onClose }: ViewModeDisplayProps) {
    const { user } = useAuth();
    const { t } = useLanguage();
    const { toast } = useToast();
    const router = useRouter();
    const [editingSection, setEditingSection] = useState&lt;string | null&gt;(null);
    const [isSaving, setIsSaving] = useState(false);
    
    const [managingPeripheral, setManagingPeripheral] = useState&lt;(InventarioEquipoData &amp; { id: string }) | null&gt;(null);
    const [isPeripheralModalOpen, setIsPeripheralModalOpen] = useState(false);
    const [managementReason, setManagementReason] = useState('');
    const [managementAction, setManagementAction] = useState&lt;'unlink' | 'decommission' | null&gt;(null);


    const form = useForm&lt;InventarioEquipoData&gt;({
        resolver: zodResolver(PartialInventarioEquipoSchema),
    });

    const { control, getValues, setValue, trigger, reset, watch } = form;

    const { products: allInventory } = useInventory();
    
    const regionOptions = useMemo(() => regions.flatMap(region => region.subRegions ? region.subRegions.map(sub => ({ label: sub.name, value: sub.name })) : (region.slug !== 'general' ? [{ label: region.name, value: region.name }] : [])).sort((a,b) => a.label.localeCompare(b.label)), []);
    const municipioOptions = useMemo(() => [...new Set(regionalData.map(item => item.municipio.trim()))].sort().map(m => ({ label: m, value: m })), []);
    const osOptions = useMemo(() => sistemaOperativoOptions.map(o => ({label: o, value: o})), []);
    const procOptions = useMemo(() => processorOptions.map(o => ({label: o, value: o})), []);

    const isRealInventoryItem = (p: any): p is { id: string } => p &amp;&amp; p.id &amp;&amp; !String(p.id).includes('-embedded-');

     const handleEditPeripheral = () => {
        if (!managingPeripheral) return;

        if (isRealInventoryItem(managingPeripheral)) {
            router.push(`/inventario/${managingPeripheral.id}/edit`);
            if (onClose) onClose();
        } else {
            toast({
                title: "Editar desde Equipo Principal",
                description: "Para editar este accesorio, edita el equipo principal al que está conectado.",
                duration: 6000,
            });
        }
    };


    const handleEditClick = (sectionValue: string) => {
        const dataToSet: Partial&lt;InventarioEquipoData&gt; = {
            ...item,
            fechaCompra: item.fechaCompra &amp;&amp; isValid(new Date(item.fechaCompra as string)) ? new Date(item.fechaCompra as string) : undefined,
            fechaGarantia: item.fechaGarantia &amp;&amp; isValid(new Date(item.fechaGarantia as string)) ? new Date(item.fechaGarantia as string) : undefined,
        };
        reset(dataToSet as any);
        setEditingSection(sectionValue);
    };

    const allLinkedDevices = useMemo(() => {
        if (!item?.id) return [];
        const childrenFromPadreId = allInventory.filter(p => p.padreId === item.id);
        const childrenFromEmbeddedArray = (item.dispositivosAdicionales || []).map((d, index) => ({
            ...d,
            id: `${item.id}-embedded-${index}`, 
            nombreEquipo: `${d.tipo} ${d.marca || ''}`.trim(),
        }));
        const combined = [...childrenFromPadreId, ...childrenFromEmbeddedArray];
        const uniqueDevicesMap = new Map();
        combined.forEach(device => {
            const key = (device.serial &amp;&amp; !device.serial.startsWith('SN-')) ? device.serial : device.id;
            if (!uniqueDevicesMap.has(key)) {
                uniqueDevicesMap.set(key, device);
            }
        });
        return Array.from(uniqueDevicesMap.values());
    }, [allInventory, item.id, item.dispositivosAdicionales]);
    
    const handleSaveSection = async (sectionName: string, fieldNames: (keyof InventarioEquipoData)[]) => {
        setIsSaving(true);
        const isValid = await trigger(fieldNames, { shouldFocus: true });
        if (!isValid) {
            toast({ title: "Error de validación", description: "Revisa los campos marcados.", variant: "destructive" });
            setIsSaving(false);
            return;
        }

        const dataToUpdate = fieldNames.reduce((acc, key) => {
            acc[key as keyof typeof acc] = getValues(key);
            return acc;
        }, {} as Partial&lt;InventarioEquipoData&gt;);
        
        const result = await updateInventarioEquipo(item.id!, dataToUpdate, user!.uid, `Actualización de: ${sectionName}`);
        
        if (result.success) {
            toast({ title: "Guardado!", description: `La sección ${sectionName} ha sido actualizada.` });
            setEditingSection(null);
            onSuccess();
            loadHistory();
        } else {
            toast({ title: "Error", description: result.error, variant: "destructive" });
        }
        setIsSaving(false);
    };

    const handleStatusChange = async (nuevoEstado: string) => {
        setIsSaving(true);
        const result = await updateInventarioEquipo(item.id!, { estado: nuevoEstado }, user!.uid, `Cambio de estado a ${nuevoEstado}`);
        if(result.success) {
            toast({ title: "Estado Actualizado", description: `El equipo ahora está ${nuevoEstado}.`});
            onSuccess();
            loadHistory();
        } else {
            toast({ title: "Error", description: result.error, variant: "destructive" });
        }
        setIsSaving(false);
    };

    const handleCancelEdit = () => {
        reset(item as any);
        setEditingSection(null);
    }
    
    const handleSaveActa = async (data: ActaData, status: 'Borrador' | 'Finalizado') => {
        // Your logic to save the acta
    };
    
    const [isActaFormOpen, setIsActaFormOpen] = useState(false);
    const [actaInitialData, setActaInitialData] = useState&lt;Partial&lt;ActaData&gt; | null&gt;(null);
    const [isSavingActa, setIsSavingActa] = useState(false);
    const [history, setHistory] = useState&lt;any[]&gt;([]);
    const [historyLoading, setHistoryLoading] = useState(false);

    const loadHistory = useCallback(async () => {
        if (!item.id) return;
        setHistoryLoading(true);
        const historyData = await getInventarioHistory(item.id);
        setHistory(historyData);
        setHistoryLoading(false);
    }, [item.id]);

    useEffect(() => {
        if(item.id){
            loadHistory();
        }
    }, [item, loadHistory]);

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
    
    const handleManagePeripheral = (peripheral: any) => {
        setManagingPeripheral(peripheral);
        setIsPeripheralModalOpen(true);
        setManagementReason('');
    };

    const handleConfirmManagementAction = async () => {
        if (!managingPeripheral || !user || !managementAction) return;

        setIsSaving(true);
        let updateData: Partial&lt;InventarioEquipoData&gt;;
        let historyDesc: string;
        let successMessage: string;

        if (managementAction === 'unlink') {
            updateData = { padreId: null, estado: 'EN BODEGA' };
            historyDesc = `Desvinculado del equipo ${item.id}. Razón: ${managementReason || 'N/A'}`;
            successMessage = `El periférico "${managingPeripheral.nombreEquipo}" ha sido desvinculado.`;
        } else { // decommission
            updateData = { estado: 'DE BAJA' };
            historyDesc = `Equipo dado de baja. Razón: ${managementReason || 'N/A'}`;
            successMessage = `El periférico "${managingPeripheral.nombreEquipo}" ha sido dado de baja.`;
        }
        
        const result = await updateInventarioEquipo(managingPeripheral.id, updateData, user.uid, historyDesc);

        if (result.success) {
            toast({ title: 'Éxito', description: successMessage });
            onSuccess();
            loadHistory();
            setIsPeripheralModalOpen(false);
        } else {
            toast({ title: 'Error', description: result.error, variant: 'destructive' });
        }
        setIsSaving(false);
    };

    const accordionItems = [
        { 
            value: "asignacion", title: "Asignación y Ubicación", icon: User, 
            fields: ['usuarioAsignado', 'cedula', 'area', 'regional', 'ubicacion'] as (keyof InventarioEquipoData)[],
            renderView: () => (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <SpecItem label="Usuario Asignado" value={dato(item.usuarioAsignado)} />
                    <SpecItem label="Cédula" value={dato(item.cedula)} />
                    <SpecItem label="Área/Dependencia" value={dato(item.area)} />
                    <SpecItem label="Regional" value={dato(item.regional)} />
                    <SpecItem label="Sede/Municipio" value={dato(item.ubicacion)} colSpan={2}/>
                </div>
            ),
             renderEdit: () => (
                 <div className="space-y-4">
                    <FormField name="usuarioAsignado" control={control} render={({ field }) => (&lt;FormItem&gt;&lt;FormLabel className="text-xs"&gt;Usuario Asignado&lt;/FormLabel&gt;&lt;FormControl&gt;&lt;Input {...field} /&gt;&lt;/FormControl&gt;&lt;/FormItem&gt;)} />
                    <FormField name="cedula" control={control} render={({ field }) => (&lt;FormItem&gt;&lt;FormLabel className="text-xs"&gt;Cédula&lt;/FormLabel&gt;&lt;FormControl&gt;&lt;Input {...field} /&gt;&lt;/FormControl&gt;&lt;/FormItem&gt;)} />
                    <FormField name="area" control={control} render={({ field }) => {
                        const value = dependenciaOptions.find(o => o.value.toLowerCase() === (field.value || '').toLowerCase())?.value
                        return &lt;FormItem&gt;&lt;FormLabel className="text-xs"&gt;Área/Dependencia&lt;/FormLabel&gt;&lt;Combobox options={dependenciaOptions} value={value} onChange={field.onChange} placeholder="Seleccionar..." /&gt;&lt;/FormItem&gt;
                    }} />
                    <FormField name="regional" control={control} render={({ field }) => {
                        const value = regionOptions.find(o => o.value.toLowerCase() === (field.value || '').toLowerCase())?.value;
                        return &lt;FormItem&gt;&lt;FormLabel className="text-xs"&gt;Regional&lt;/FormLabel&gt;&lt;Combobox options={regionOptions} value={value} onChange={field.onChange} placeholder="Seleccionar..." /&gt;&lt;/FormItem&gt;
                    }} />
                    <FormField name="ubicacion" control={control} render={({ field }) => {
                        const value = municipioOptions.find(o => o.value.toLowerCase() === (field.value || '').toLowerCase())?.value;
                        return &lt;FormItem&gt;&lt;FormLabel className="text-xs"&gt;Sede/Municipio&lt;/FormLabel&gt;&lt;Combobox options={municipioOptions} value={value} onChange={field.onChange} useInternalSearch/&gt;&lt;/FormItem&gt;
                    }} />
                 </div>
            )
        },
        { 
            value: "ficha", title: "Ficha Técnica", icon: Cpu, 
            fields: ['placa', 'serial', 'sistemaOperativo', 'processorType', 'memoria', 'discoDuro'] as (keyof InventarioEquipoData)[],
            renderView: () => (
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <SpecItem label="Placa" value={&lt;b&gt;{dato(item.placa)}&lt;/b&gt;} />
                    <SpecItem label="Serial" value={&lt;b&gt;{dato(item.serial)}&lt;/b&gt;} />
                    <SpecItem label="Sistema Operativo" value={dato(item.sistemaOperativo)} />
                    <SpecItem label="Procesador" value={dato(item.processorType)} />
                    <SpecItem label="Memoria RAM" value={dato(item.memoria)} />
                    <SpecItem label="Disco Duro" value={dato(item.discoDuro)} />
                </div>
            ),
             renderEdit: () => (
                 <div className="space-y-4">
                    &lt;FormField name="placa" control={control} render={({ field }) => (&lt;FormItem&gt;&lt;FormLabel className="text-xs"&gt;Placa&lt;/FormLabel&gt;&lt;FormControl&gt;&lt;Input {...field} /&gt;&lt;/FormControl&gt;&lt;/FormItem&gt;)} /&gt;
                    &lt;FormField name="serial" control={control} render={({ field }) => (&lt;FormItem&gt;&lt;FormLabel className="text-xs"&gt;Serial&lt;/FormLabel&gt;&lt;FormControl&gt;&lt;Input {...field} /&gt;&lt;/FormControl&gt;&lt;/FormItem&gt;)} /&gt;
                    &lt;FormField name="sistemaOperativo" control={control} render={({ field }) => (&lt;FormItem&gt;&lt;FormLabel className="text-xs"&gt;Sistema Operativo&lt;/FormLabel&gt;&lt;Combobox options={osOptions} value={field.value || ''} onChange={field.onChange} placeholder="Seleccionar..." /&gt;&lt;/FormItem&gt;)} /&gt;
                    &lt;FormField name="processorType" control={control} render={({ field }) => (&lt;FormItem&gt;&lt;FormLabel className="text-xs"&gt;Procesador&lt;/FormLabel&gt;&lt;Combobox options={procOptions} value={field.value || ''} onChange={field.onChange} placeholder="Seleccionar..." /&gt;&lt;/FormItem&gt;)} /&gt;
                    &lt;FormField name="memoria" control={control} render={({ field }) => {
                        const value = memoryOptions.find(o => o.toLowerCase() === (field.value || '').toLowerCase());
                        return &lt;FormItem&gt;&lt;FormLabel className="text-xs"&gt;Memoria RAM&lt;/FormLabel&gt;
                            &lt;Select onValueChange={field.onChange} value={value}&gt;
                                &lt;FormControl&gt;&lt;SelectTrigger&gt;&lt;SelectValue placeholder="Seleccionar..." /&gt;&lt;/SelectTrigger&gt;&lt;/FormControl&gt;
                                &lt;SelectContent&gt;{memoryOptions.map(o => &lt;SelectItem key={o} value={o}&gt;{o}&lt;/SelectItem&gt;)}&lt;/SelectContent&gt;
                            &lt;/Select&gt;
                        &lt;/FormItem&gt;
                    }} /&gt;
                    &lt;FormField name="discoDuro" control={control} render={({ field }) => ( &lt;FormItem&gt;&lt;FormLabel className="text-xs"&gt;Disco Duro&lt;/FormLabel&gt;&lt;FormControl&gt;&lt;Input {...field} /&gt;&lt;/FormControl&gt;&lt;/FormItem&gt; )}/&gt;
                 </div>
            )
        },
        { 
            value: "control", title: "Fechas de Control", icon: Calendar,
            fields: ['fechaCompra', 'fechaGarantia'] as (keyof InventarioEquipoData)[],
            renderView: () => (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <SpecItem label="Fecha de Compra" value={item.fechaCompra ? format(new Date(item.fechaCompra), 'dd MMMM, yyyy', { locale: es }) : 'N/A'} />
                    <SpecItem label="Vencimiento Garantía" value={item.fechaGarantia ? format(new Date(item.fechaGarantia), 'dd MMMM, yyyy', { locale: es }) : 'N/A'} />
                </div>
            ),
            renderEdit: () => (
                <div className="space-y-4">
                    &lt;FormField name="fechaCompra" control={control} render={({ field }) => ( &lt;FormItem className="flex flex-col"&gt;&lt;FormLabel className="text-xs"&gt;Fecha de Compra&lt;/FormLabel&gt;&lt;DatePicker date={field.value || undefined} setDate={field.onChange} /&gt;&lt;/FormItem&gt; )} /&gt;
                    &lt;FormField name="fechaGarantia" control={control} render={({ field }) => ( &lt;FormItem className="flex flex-col"&gt;&lt;FormLabel className="text-xs"&gt;Vencimiento Garantía&lt;/FormLabel&gt;&lt;DatePicker date={field.value || undefined} setDate={field.onChange} /&gt;&lt;/FormItem&gt; )} /&gt;
                </div>
            )
        },
        { 
            value: "observaciones", title: "Observaciones", icon: Info, 
            fields: ['observaciones'] as (keyof InventarioEquipoData)[],
            renderView: () => &lt;p className="text-sm text-muted-foreground mt-1"&gt;{dato(item.observaciones)}&lt;/p&gt;,
            renderEdit: () => (
                &lt;FormField name="observaciones" control={control} render={({ field }) => (&lt;FormItem&gt;&lt;FormLabel className="text-xs"&gt;Observaciones&lt;/FormLabel&gt;&lt;FormControl&gt;&lt;Textarea {...field} rows={4} /&gt;&lt;/FormControl&gt;&lt;/FormItem&gt;)} /&gt;
            )
        },
    ];

    return (
        &lt;FormProvider {...form}&gt;
            &lt;div className="modal-content" onClick={(e) => e.stopPropagation()}&gt;
                 &lt;div className="modal-header-fixed"&gt;
                    &lt;div&gt;
                        &lt;h2 className="text-xl font-bold text-gray-900"&gt;{item.nombreEquipo || 'Sin Nombre'}&lt;/h2&gt;
                        &lt;p className="text-sm text-gray-500"&gt;{item.tipo} | {item.modelo}&lt;/p&gt;
                    &lt;/div&gt;
                    &lt;Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8"&gt;&lt;X className="h-5 w-5"/&gt;&lt;/Button&gt;
                &lt;/div&gt;
                 &lt;div className="modal-body-scroll"&gt;
                    &lt;Card&gt;
                        &lt;CardContent className="p-4 grid grid-cols-1 md:grid-cols-3 gap-6"&gt;
                            &lt;div className="md:col-span-1"&gt;
                                 &lt;SubirEvidencia activoId={item.id!} initialFotoUrl={item.fotoUrl} onUploadSuccess={onSuccess}/&gt;
                            &lt;/div&gt;
                             &lt;div className="md:col-span-2 space-y-4"&gt;
                                &lt;Card&gt;
                                    &lt;CardContent className="p-4 space-y-3"&gt;
                                        &lt;SpecItem label="Placa / Activo Fijo" value={&lt;b className="text-primary"&gt;{dato(item.placa || item.activoFijo)}&lt;/b&gt;} /&gt;
                                        &lt;SpecItem label="Serial" value={&lt;b&gt;{dato(item.serial)}&lt;/b&gt;} /&gt;
                                         &lt;SpecItem label="Estado Actual" value={&lt;Badge variant={item.estado === 'Activo' ? 'default' : 'destructive'} className={cn(item.estado === 'Activo' ? 'bg-green-100 text-green-700': 'bg-red-100 text-red-700' )}&gt;{item.estado}&lt;/Badge&gt;} /&gt;
                                    &lt;/CardContent&gt;
                                &lt;/Card&gt;
                                 &lt;Card&gt;
                                    &lt;CardContent className="p-4 space-y-3"&gt;
                                        &lt;SpecItem label="Usuario Asignado" value={dato(item.usuarioAsignado)} /&gt;
                                        &lt;SpecItem label="Ubicación" value={dato(item.ubicacion)} /&gt;
                                    &lt;/CardContent&gt;
                                &lt;/Card&gt;
                             &lt;/div&gt;
                        &lt;/CardContent&gt;
                    &lt;/Card&gt;
                     &lt;Accordion type="multiple" defaultValue={["asignacion", "ficha", "control", "vinculacion", "estado", "historial"]}&gt;
                        {accordionItems.map(accItem => (
                            &lt;AccordionItem value={accItem.value} key={accItem.value} className="bg-card border rounded-lg mb-4"&gt;
                                &lt;AccordionTrigger className="p-4 text-sm font-semibold hover:no-underline"&gt;
                                    &lt;div className="flex items-center gap-2"&gt;
                                        &lt;accItem.icon className="h-4 w-4 text-primary" /&gt;
                                        {accItem.title}
                                    &lt;/div&gt;
                                     {editingSection !== accItem.value &amp;&amp; (
                                        &lt;Button size="icon" variant="ghost" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); handleEditClick(accItem.value); }}&gt;
                                            &lt;Pencil className="h-4 w-4" /&gt;
                                        &lt;/Button&gt;
                                    )}
                                &lt;/AccordionTrigger&gt;
                                &lt;AccordionContent className="p-4 pt-0"&gt;
                                    {editingSection === accItem.value ? (
                                        &lt;div className="space-y-4"&gt;
                                            {accItem.renderEdit()}
                                            &lt;div className="flex justify-end gap-2 pt-2"&gt;
                                                &lt;Button type="button" variant="ghost" onClick={handleCancelEdit}&gt;Cancelar&lt;/Button&gt;
                                                &lt;Button type="button" onClick={() => handleSaveSection(accItem.title, accItem.fields)} disabled={isSaving}&gt;
                                                    {isSaving ? &lt;Loader2 className="mr-2 h-4 w-4 animate-spin"/&gt; : &lt;Save className="mr-2 h-4 w-4"/&gt;}
                                                    Guardar
                                                &lt;/Button&gt;
                                            &lt;/div&gt;
                                        &lt;/div&gt;
                                    ) : accItem.renderView()}
                                &lt;/AccordionContent&gt;
                            &lt;/AccordionItem&gt;
                        ))}

                         &lt;AccordionItem value="estado" className="bg-card border rounded-lg mb-4"&gt;
                            &lt;AccordionTrigger className="p-4 text-sm font-semibold hover:no-underline"&gt;
                                &lt;div className="flex items-center gap-2"&gt;&lt;ShieldCheck className="h-4 w-4 text-primary"/&gt;Gestión de Estado&lt;/div&gt;
                            &lt;/AccordionTrigger&gt;
                            &lt;AccordionContent className="p-4 pt-0"&gt;
                                &lt;div className="grid grid-cols-2 gap-2 mt-2"&gt;
                                    {['EN BODEGA', 'EN REPARACIÓN', 'ASIGNADO', 'DE BAJA'].map(estado => (
                                        &lt;Button key={estado} variant={item.estado === estado ? 'default' : 'outline'} size="sm" onClick={() => handleStatusChange(estado)} disabled={isSaving}&gt;
                                            {estado}
                                        &lt;/Button&gt;
                                    ))}
                                &lt;/div&gt;
                            &lt;/AccordionContent&gt;
                        &lt;/AccordionItem&gt;

                        &lt;AccordionItem value="vinculacion" className="bg-card border rounded-lg mb-4"&gt;
                            &lt;AccordionTrigger className="p-4 text-sm font-semibold hover:no-underline"&gt;
                                &lt;div className="flex items-center gap-2"&gt;&lt;LinkIcon className="h-4 w-4 text-primary"/&gt;Accesorios Conectados (Combo)&lt;/div&gt;
                            &lt;/AccordionTrigger&gt;
                            &lt;AccordionContent className="p-4 pt-0"&gt;
                                &lt;div id="listaPerifericos" className="lista-accesorios mt-2 grid grid-cols-1 gap-2"&gt;
                                {allLinkedDevices &amp;&amp; allLinkedDevices.length &gt; 0 ? (
                                    allLinkedDevices.map((device, index) => (
                                        &lt;PeripheralItem key={index} device={device as InventarioEquipoData} onManage={() => handleManagePeripheral(device as any)} /&gt;
                                    ))
                                ) : (
                                    &lt;p className="text-muted-foreground text-sm"&gt;No hay dispositivos adicionales registrados.&lt;/p&gt;
                                )}
                                &lt;/div&gt;
                            &lt;/AccordionContent&gt;
                        &lt;/AccordionItem&gt;

                         &lt;AccordionItem value="historial" className="bg-card border rounded-lg mb-4"&gt;
                            &lt;AccordionTrigger className="p-4 text-sm font-semibold hover:no-underline"&gt;
                                &lt;div className="flex items-center gap-2"&gt;&lt;History className="h-4 w-4 text-primary"/&gt;Historial de Cambios&lt;/div&gt;
                            &lt;/AccordionTrigger&gt;
                             &lt;AccordionContent className="p-4 pt-0"&gt;
                                &lt;div className="relative mt-2"&gt;
                                    {historyLoading ? (
                                        &lt;div className="absolute inset-0 flex items-center justify-center bg-white/50"&gt;&lt;Loader2 className="h-6 w-6 animate-spin"/&gt;&lt;/div&gt;
                                    ) : (
                                        &lt;div className="space-y-6 pt-2"&gt;
                                            {history.length &gt; 0 ? (
                                                history.map((evento, index) => &lt;TimelineEvent key={evento.id} evento={evento} isLast={index === history.length - 1} /&gt;)
                                            ) : (
                                                &lt;div className="text-center py-6 text-sm text-muted-foreground"&gt;📭 No hay movimientos registrados aún.&lt;/div&gt;
                                            )}
                                        &lt;/div&gt;
                                    )}
                                    &lt;Button variant="link" size="sm" onClick={loadHistory} className="mt-2"&gt;Refrescar historial&lt;/Button&gt;
                                &lt;/div&gt;
                            &lt;/AccordionContent&gt;
                        &lt;/AccordionItem&gt;
                    &lt;/Accordion&gt;
                &lt;/div&gt;
                 &lt;div className="modal-footer-fixed"&gt;
                    &lt;Button variant="secondary" onClick={() => imprimirSticker(item)}&gt;Generar Etiqueta&lt;/Button&gt;
                    &lt;Button variant="outline" onClick={onClose}&gt;Cerrar&lt;/Button&gt;
                    &lt;Button onClick={handleCreateActaClick}&gt;&lt;FileText className="mr-2 h-4 w-4"/&gt; Crear Acta&lt;/Button&gt;
                &lt;/div&gt;
            &lt;/div&gt;
            &lt;Dialog open={isActaFormOpen} onOpenChange={setIsActaFormOpen}&gt;
                &lt;DialogContent className="max-w-5xl"&gt;
                    &lt;DialogHeader&gt;
                        &lt;DialogTitle&gt;Nueva Acta de Mantenimiento&lt;/DialogTitle&gt;
                        &lt;DialogDescription&gt;Diligencia la información para el equipo seleccionado.&lt;/DialogDescription&gt;
                    &lt;/DialogHeader&gt;
                    &lt;ActaForm
                        initialData={actaInitialData || {}}
                        onSaveDraft={handleSaveActa}
                        onFinalize={handleSaveActa}
                        isLoading={isSavingActa}
                    /&gt;
                &lt;/DialogContent&gt;
              &lt;/Dialog&gt;
            &lt;AlertDialog open={isPeripheralModalOpen} onOpenChange={setIsPeripheralModalOpen}&gt;
                &lt;AlertDialogContent&gt;
                    &lt;AlertDialogHeader&gt;
                        &lt;AlertDialogTitle&gt;Gestionar Periférico: {managingPeripheral?.nombreEquipo}&lt;/AlertDialogTitle&gt;
                        &lt;AlertDialogDescription&gt;Selecciona una acción para este accesorio.&lt;/AlertDialogDescription&gt;
                    &lt;/AlertDialogHeader&gt;
            
                    &lt;div 
                        className="bg-muted/50 border-dashed border p-4 rounded-lg flex items-center gap-4 hover:bg-muted transition-colors cursor-pointer"
                        onClick={handleEditPeripheral}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleEditPeripheral() }}
                        tabIndex={0}
                        role="button"
                    &gt;
                        &lt;Pencil className="h-5 w-5 shrink-0 text-primary" /&gt;
                        &lt;div&gt;
                            &lt;p className="font-semibold"&gt;Editar Información&lt;/p&gt;
                            &lt;p className="text-xs text-muted-foreground"&gt;Actualiza los detalles de este periférico (serial, placa, etc.).&lt;/p&gt;
                        &lt;/div&gt;
                    &lt;/div&gt;
                    
                    &lt;div className="space-y-2 pt-2"&gt;
                        &lt;Label htmlFor="management-reason" className="font-semibold"&gt;Observaciones / Motivo&lt;/Label&gt;
                        &lt;Textarea 
                            id="management-reason" 
                            value={managementReason} 
                            onChange={(e) => setManagementReason(e.target.value)} 
                            placeholder="Ej: Retirado por no uso, se cambia por modelo nuevo..."
                        /&gt;
                        &lt;p className="text-xs text-muted-foreground"&gt;Este motivo es requerido para desvincular o dar de baja el equipo.&lt;/p&gt;
                    &lt;/div&gt;
            
                    &lt;ShadcnAlertDialogFooter className="pt-4"&gt;
                        &lt;AlertDialogCancel onClick={() => setIsPeripheralModalOpen(false)}&gt;Cancelar&lt;/AlertDialogCancel&gt;
                        
                        &lt;AlertDialog&gt;
                             &lt;AlertDialogTrigger asChild&gt;
                                 &lt;Button variant="destructive" disabled={isSaving || !managementReason.trim()}&gt;
                                   &lt;Trash2 className="mr-2 h-4 w-4"/&gt; Dar de Baja
                                &lt;/Button&gt;
                            &lt;/AlertDialogTrigger&gt;
                            &lt;AlertDialogContent&gt;
                                &lt;AlertDialogHeader&gt;
                                    &lt;AlertDialogTitle&gt;¿Confirmar Baja Definitiva?&lt;/AlertDialogTitle&gt;
                                    &lt;AlertDialogDescription&gt;
                                        Esta acción marcará el equipo como "DE BAJA" y no se podrá revertir fácilmente.
                                        &lt;br/&gt;&lt;br/&gt;
                                        &lt;strong&gt;Motivo:&lt;/strong&gt; "{managementReason}"
                                    &lt;/AlertDialogDescription&gt;
                                &lt;/AlertDialogHeader&gt;
                                &lt;ShadcnAlertDialogFooter&gt;
                                    &lt;AlertDialogCancel&gt;No, cancelar&lt;/AlertDialogCancel&gt;
                                    &lt;AlertDialogAction onClick={() => { setManagementAction('decommission'); handleConfirmManagementAction(); }}&gt;
                                        Sí, dar de baja
                                    &lt;/AlertDialogAction&gt;
                                &lt;/ShadcnAlertDialogFooter&gt;
                            &lt;/AlertDialogContent&gt;
                        &lt;/AlertDialog&gt;
            
                        &lt;Button onClick={() => { setManagementAction('unlink'); handleConfirmManagementAction(); }} disabled={isSaving || !managementReason.trim()}&gt;
                           {isSaving &amp;&amp; managementAction === 'unlink' ? &lt;Loader2 className="mr-2 h-4 w-4 animate-spin"/&gt; : &lt;LinkIcon className="mr-2 h-4 w-4"/&gt;}
                           Desvincular y Enviar a Bodega
                        &lt;/Button&gt;
                    &lt;/ShadcnAlertDialogFooter&gt;
                &lt;/AlertDialogContent&gt;
            &lt;/AlertDialog&gt;
        &lt;/FormProvider&gt;
    );
}
