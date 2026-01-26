
"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { MantenimientoProgramadoObjectSchema, InventarioEquipoSchema, PartialInventarioEquipoSchema, equipoMarcas, equipoEstados, sistemaOperativoOptions, processorOptions, memoryOptions } from '@/lib/schema';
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
import { Separator } from '../ui/separator';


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
    <div className={cn('flex flex-col', colSpan === 2 && 'md:col-span-2')}>
        <span className="text-xs text-gray-400 uppercase tracking-wider">{label}</span>
        <p className="text-sm font-medium text-gray-800 truncate" title={String(value)}>{value || 'N/A'}</p>
    </div>
);

const PeripheralItem = ({ device, onManage }: { device: Partial<InventarioEquipoData>, onManage: () => void }) => {
    const DeviceIcon = getIconForDeviceType(device.tipo);
    return (
        <Card role="button" tabIndex={0} className="cursor-pointer hover:bg-muted p-3">
            <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                    <DeviceIcon className="h-5 w-5 text-primary"/>
                </div>
                <div>
                    <h4 className="font-semibold text-sm">{device.tipo}</h4>
                    <p className="text-xs text-muted-foreground">{device.modelo || ''} | S/N: {device.serial || 'N/A'}</p>
                </div>
                 <Button
                    size="sm"
                    variant="ghost"
                    className="ml-auto h-8 w-8 p-0"
                    onClick={(e) => { e.stopPropagation(); onManage(); }}
                >
                    <Settings className="h-4 w-4" />
                </Button>
            </div>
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
            {!isLast && <div className="absolute left-[7px] top-4 -bottom-4 w-0.5 bg-border"></div>}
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
    const [editingSection, setEditingSection] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    
    const [managingPeripheral, setManagingPeripheral] = useState<(InventarioEquipoData & { id: string }) | null>(null);
    const [isPeripheralModalOpen, setIsPeripheralModalOpen] = useState(false);
    const [managementReason, setManagementReason] = useState('');
    const [managementAction, setManagementAction] = useState<'unlink' | 'decommission' | null>(null);
    const [managementView, setManagementView] = useState<'actions' | 'confirm'>('actions');


    const form = useForm<InventarioEquipoData>({
        resolver: zodResolver(InventarioEquipoSchema),
    });

    const { control, getValues, setValue, trigger, reset, watch } = form;

    const { products: allInventory } = useInventory();
    
    const regionOptions = useMemo(() => regions.flatMap(region => region.subRegions ? region.subRegions.map(sub => ({ label: sub.name, value: sub.name })) : (region.slug !== 'general' ? [{ label: region.name, value: region.name }] : [])).sort((a,b) => a.label.localeCompare(b.label)), []);
    const municipioOptions = useMemo(() => [...new Set(regionalData.map(item => item.municipio.trim()))].sort().map(m => ({ label: m, value: m })), []);
    const osOptions = useMemo(() => sistemaOperativoOptions.map(o => ({label: o, value: o})), []);
    const procOptions = useMemo(() => processorOptions.map(o => ({label: o, value: o})), []);
    const tiposOptions = useMemo(() => equipoTipos.map(o => ({label:o, value: o})), []);
    const brandsOptions = useMemo(() => equipoMarcas.map(o => ({label:o, value: o})), []);
    const modelsOptions = useMemo(() => [] as { label: string; value: string }[], []); // This would be dynamic

    const isRealInventoryItem = (p: any): p is { id: string } => p && p.id && !String(p.id).includes('-embedded-');

    const handleEditClick = (sectionValue: string) => {
        const dataToSet: Partial<InventarioEquipoData> = {
            ...item,
            fechaCompra: item.fechaCompra && isValid(new Date(item.fechaCompra as string)) ? new Date(item.fechaCompra as string) : undefined,
            fechaGarantia: item.fechaGarantia && isValid(new Date(item.fechaGarantia as string)) ? new Date(item.fechaGarantia as string) : undefined,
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
            const key = (device.serial && !device.serial.startsWith('SN-')) ? device.serial : device.id;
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
        }, {} as Partial<InventarioEquipoData>);
        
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
    const [actaInitialData, setActaInitialData] = useState<Partial<ActaData> | null>(null);
    const [isSavingActa, setIsSavingActa] = useState(false);
    const [history, setHistory] = useState<any[]>([]);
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
        setManagementView('actions');
    };
    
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
    
    const handleOpenConfirmation = (action: 'unlink' | 'decommission') => {
        if (!managementReason.trim()) {
            toast({ title: "Motivo Requerido", description: "Por favor, especifica el motivo de la acción.", variant: "destructive" });
            return;
        }
        setManagementAction(action);
        setManagementView('confirm');
    };
    
    const handleConfirmManagementAction = async () => {
        if (!managingPeripheral || !user || !managementAction) return;

        setIsSaving(true);
        let successMessage: string = '';
        let historyDesc: string = '';
        let result;

        if (isRealInventoryItem(managingPeripheral)) {
            let updateData: Partial<InventarioEquipoData>;
            if (managementAction === 'unlink') {
                updateData = { padreId: null, estado: 'EN BODEGA' };
                historyDesc = `Desvinculado del equipo ${item.id}. Razón: ${managementReason}`;
                successMessage = `El periférico "${managingPeripheral.nombreEquipo}" ha sido desvinculado.`;
            } else { // decommission
                updateData = { estado: 'DE BAJA' };
                historyDesc = `Equipo dado de baja. Razón: ${managementReason}`;
                successMessage = `El periférico "${managingPeripheral.nombreEquipo}" ha sido dado de baja.`;
            }
            result = await updateInventarioEquipo(managingPeripheral.id, updateData, user.uid, historyDesc);
        } else {
            const parentId = item.id;
            if (!parentId) {
                toast({ title: 'Error', description: 'No se puede encontrar el equipo principal.', variant: 'destructive' });
                setIsSaving(false);
                return;
            }
            const currentPeripherals = item.dispositivosAdicionales || [];
            const parts = managingPeripheral.id.split('-embedded-');
            const indexToRemove = parseInt(parts[parts.length - 1], 10);

            if (isNaN(indexToRemove) || indexToRemove < 0 || indexToRemove >= currentPeripherals.length) {
                toast({ title: 'Error', description: 'No se pudo identificar el periférico para desvincular.', variant: 'destructive' });
                setIsSaving(false);
                return;
            }
            const newPeripherals = currentPeripherals.filter((_, index) => index !== indexToRemove);
            
            historyDesc = `Periférico empotrado "${managingPeripheral.nombreEquipo}" fue desvinculado. Razón: ${managementReason}`;
            successMessage = `El periférico "${managingPeripheral.nombreEquipo}" ha sido desvinculado.`;

            result = await updateInventarioEquipo(parentId, { dispositivosAdicionales: newPeripherals }, user.uid, historyDesc);
        }

        if (result.success) {
            toast({ title: 'Éxito', description: successMessage });
            onSuccess();
        } else {
            toast({ title: 'Error', description: result.error, variant: 'destructive' });
        }

        setIsSaving(false);
        setIsPeripheralModalOpen(false);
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
                    <FormField name="usuarioAsignado" control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Usuario Asignado</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)} />
                    <FormField name="cedula" control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Cédula</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)} />
                    <FormField name="area" control={control} render={({ field }) => {
                        const value = dependenciaOptions.find(o => o.value.toLowerCase() === (field.value || '').toLowerCase())?.value
                        return <FormItem><FormLabel className="text-xs">Área/Dependencia</FormLabel><Combobox options={dependenciaOptions} value={value || ''} onChange={field.onChange} placeholder="Seleccionar..." /></FormItem>
                    }} />
                    <FormField name="regional" control={control} render={({ field }) => {
                        const value = regionOptions.find(o => o.value.toLowerCase() === (field.value || '').toLowerCase())?.value;
                        return <FormItem><FormLabel className="text-xs">Regional</FormLabel><Combobox options={regionOptions} value={value} onChange={field.onChange} placeholder="Seleccionar..." /></FormItem>
                    }} />
                    <FormField name="ubicacion" control={control} render={({ field }) => {
                        const value = municipioOptions.find(o => o.value.toLowerCase() === (field.value || '').toLowerCase())?.value;
                        return <FormItem><FormLabel className="text-xs">Sede/Municipio</FormLabel><Combobox options={municipioOptions} value={value} onChange={field.onChange} placeholder="Seleccionar..." useInternalSearch/></FormItem>
                    }} />
                 </div>
            )
        },
        { 
            value: "ficha", title: "Ficha Técnica", icon: Cpu, 
            fields: ['placa', 'serial', 'sistemaOperativo', 'processorType', 'memoria', 'discoDuro'] as (keyof InventarioEquipoData)[],
            renderView: () => (
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <SpecItem label="Placa" value={<b>{dato(item.placa)}</b>} />
                    <SpecItem label="Serial" value={<b>{dato(item.serial)}</b>} />
                    <SpecItem label="Sistema Operativo" value={dato(item.sistemaOperativo)} />
                    <SpecItem label="Procesador" value={dato(item.processorType)} />
                    <SpecItem label="Memoria RAM" value={dato(item.memoria)} />
                    <SpecItem label="Disco Duro" value={dato(item.discoDuro)} />
                </div>
            ),
             renderEdit: () => (
                 <div className="space-y-4">
                    <FormField name="placa" control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Placa</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)} />
                    <FormField name="serial" control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Serial</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)} />
                    <FormField name="sistemaOperativo" control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Sistema Operativo</FormLabel><Combobox options={osOptions} value={field.value || ''} onChange={field.onChange} placeholder="Seleccionar..." /></FormItem>)} />
                    <FormField name="processorType" control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Procesador</FormLabel><Combobox options={procOptions} value={field.value || ''} onChange={field.onChange} placeholder="Seleccionar..." /></FormItem>)} />
                    <FormField control={control} name="memoria" render={({ field }) => {
                        const value = memoryOptions.find(o => o.toLowerCase() === (field.value || '').toLowerCase());
                        return <FormItem><FormLabel className="text-xs">Memoria RAM</FormLabel>
                            <Select onValueChange={field.onChange} value={value}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{memoryOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select></FormItem>
                    }} />
                    <FormField name="discoDuro" control={control} render={({ field }) => ( <FormItem><FormLabel className="text-xs">Disco Duro</FormLabel><FormControl><Input {...field} /></FormControl></FormItem> )}/>
                 </div>
            )
        },
        { 
            value: "control", title: "Fechas de Control", icon: Calendar,
            fields: ['fechaCompra', 'fechaGarantia'] as (keyof InventarioEquipoData)[],
            renderView: () => (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <SpecItem label="Fecha de Compra" value={item.fechaCompra ? format(new Date(item.fechaCompra as string), 'dd MMMM, yyyy', { locale: es }) : 'N/A'} />
                    <SpecItem label="Vencimiento Garantía" value={item.fechaGarantia ? format(new Date(item.fechaGarantia as string), 'dd MMMM, yyyy', { locale: es }) : 'N/A'} />
                </div>
            ),
            renderEdit: () => (
                <div className="space-y-4">
                    <FormField name="fechaCompra" control={control} render={({ field }) => ( <FormItem className="flex flex-col"><FormLabel className="text-xs">Fecha de Compra</FormLabel><DatePicker date={field.value || undefined} setDate={field.onChange} /></FormItem> )} />
                    <FormField name="fechaGarantia" control={control} render={({ field }) => ( <FormItem className="flex flex-col"><FormLabel className="text-xs">Vencimiento Garantía</FormLabel><DatePicker date={field.value || undefined} setDate={field.onChange} /></FormItem> )} />
                </div>
            )
        },
        { 
            value: "observaciones", title: "Observaciones", icon: Info, 
            fields: ['observaciones'] as (keyof InventarioEquipoData)[],
            renderView: () => <p className="text-sm text-muted-foreground mt-1">{dato(item.observaciones)}</p>,
            renderEdit: () => (
                <FormField name="observaciones" control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Observaciones</FormLabel><FormControl><Textarea {...field} rows={4} /></FormControl></FormItem>)} />
            )
        }
    ];

    return (
        <FormProvider {...form}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                 <div className="modal-header-fixed">
                    <div>
                        <h2 className="text-xl font-bold text-gray-900">{item.nombreEquipo || 'Sin Nombre'}</h2>
                        <p className="text-sm text-gray-500">{item.tipo} | {item.modelo}</p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8"><X className="h-5 w-5"/></Button>
                </div>
                 <div className="modal-body-scroll">
                    <Card>
                        <CardContent className="p-4 grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="md:col-span-1">
                                 <SubirEvidencia activoId={item.id!} initialFotoUrl={item.fotoUrl} onUploadSuccess={onSuccess}/>
                            </div>
                             <div className="md:col-span-2 space-y-4">
                                <Card>
                                    <CardContent className="p-4 space-y-3">
                                        <SpecItem label="Placa / Activo Fijo" value={<b className="text-primary">{dato(item.placa || item.activoFijo)}</b>} />
                                        <SpecItem label="Serial" value={<b>{dato(item.serial)}</b>} />
                                         <SpecItem label="Estado Actual" value={<Badge variant={item.estado === 'Activo' ? 'default' : 'destructive'} className={cn(item.estado === 'Activo' ? 'bg-green-100 text-green-700': 'bg-red-100 text-red-700' )}>{item.estado}</Badge>} />
                                    </CardContent>
                                </Card>
                                 <Card>
                                    <CardContent className="p-4 space-y-3">
                                        <SpecItem label="Usuario Asignado" value={dato(item.usuarioAsignado)} />
                                        <SpecItem label="Ubicación" value={dato(item.ubicacion)} />
                                    </CardContent>
                                </Card>
                             </div>
                        </CardContent>
                    </Card>
                     <Accordion type="multiple" defaultValue={["asignacion", "ficha", "control", "vinculacion", "estado", "historial"]}>
                        {accordionItems.map(accItem => (
                            <AccordionItem value={accItem.value} key={accItem.value} className="bg-card border rounded-lg mb-4">
                                <AccordionTrigger className="p-4 text-sm font-semibold hover:no-underline">
                                    <div className="flex items-center gap-2">
                                        <accItem.icon className="h-4 w-4 text-primary" />
                                        {accItem.title}
                                    </div>
                                     {editingSection !== accItem.value && (
                                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); handleEditClick(accItem.value); }}>
                                            <Pencil className="h-4 w-4" />
                                        </Button>
                                    )}
                                </AccordionTrigger>
                                <AccordionContent className="p-4 pt-0">
                                    {editingSection === accItem.value ? (
                                        <div className="space-y-4">
                                            {accItem.renderEdit()}
                                            <div className="flex justify-end gap-2 pt-2">
                                                <Button type="button" variant="ghost" onClick={handleCancelEdit}>Cancelar</Button>
                                                <Button type="button" onClick={() => handleSaveSection(accItem.title, accItem.fields)} disabled={isSaving}>
                                                    {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Save className="mr-2 h-4 w-4"/>}
                                                    Guardar
                                                </Button>
                                            </div>
                                        </div>
                                    ) : accItem.renderView()}
                                </AccordionContent>
                            </AccordionItem>
                        ))}

                         <AccordionItem value="estado" className="bg-card border rounded-lg mb-4">
                            <AccordionTrigger className="p-4 text-sm font-semibold hover:no-underline">
                                <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary"/>Gestión de Estado</div>
                            </AccordionTrigger>
                            <AccordionContent className="p-4 pt-0">
                                <div className="grid grid-cols-2 gap-2 mt-2">
                                    {['EN BODEGA', 'EN REPARACIÓN', 'ASIGNADO', 'DE BAJA'].map(estado => (
                                        <Button key={estado} variant={item.estado === estado ? 'default' : 'outline'} size="sm" onClick={() => handleStatusChange(estado)} disabled={isSaving}>
                                            {estado}
                                        </Button>
                                    ))}
                                </div>
                            </AccordionContent>
                        </AccordionItem>

                        <AccordionItem value="vinculacion" className="bg-card border rounded-lg mb-4">
                            <AccordionTrigger className="p-4 text-sm font-semibold hover:no-underline">
                                <div className="flex items-center gap-2"><LinkIcon className="h-4 w-4 text-primary"/>Accesorios Conectados (Combo)</div>
                            </AccordionTrigger>
                            <AccordionContent className="p-4 pt-0">
                                <div id="listaPerifericos" className="lista-accesorios mt-2 grid grid-cols-1 gap-2">
                                {allLinkedDevices && allLinkedDevices.length > 0 ? (
                                    allLinkedDevices.map((device, index) => (
                                        <PeripheralItem key={index} device={device as InventarioEquipoData} onManage={() => handleManagePeripheral(device as any)} />
                                    ))
                                ) : (
                                    <p className="text-muted-foreground text-sm">No hay dispositivos adicionales registrados.</p>
                                )}
                                </div>
                            </AccordionContent>
                        </AccordionItem>

                         <AccordionItem value="historial" className="bg-card border rounded-lg mb-4">
                            <AccordionTrigger className="p-4 text-sm font-semibold hover:no-underline">
                                <div className="flex items-center gap-2"><History className="h-4 w-4 text-primary"/>Historial de Cambios</div>
                            </AccordionTrigger>
                             <AccordionContent className="p-4 pt-0">
                                <div className="relative mt-2">
                                    {historyLoading ? (
                                        <div className="absolute inset-0 flex items-center justify-center bg-white/50"><Loader2 className="h-6 w-6 animate-spin"/></div>
                                    ) : (
                                        <div className="space-y-6 pt-2">
                                            {history.length > 0 ? (
                                                history.map((evento, index) => <TimelineEvent key={evento.id} evento={evento} isLast={index === history.length - 1} />)
                                            ) : (
                                                <div className="text-center py-6 text-sm text-muted-foreground">📭 No hay movimientos registrados aún.</div>
                                            )}
                                        </div>
                                    )}
                                    <Button variant="link" size="sm" onClick={loadHistory} className="mt-2">Refrescar historial</Button>
                                </div>
                            </AccordionContent>
                        </AccordionItem>
                    </Accordion>
                </div>
                 <div className="modal-footer-fixed">
                    <Button variant="secondary" onClick={() => imprimirSticker(item)}>Generar Etiqueta</Button>
                    <Button variant="outline" onClick={onClose}>Cerrar</Button>
                    <Button onClick={handleCreateActaClick}><FileText className="mr-2 h-4 w-4"/> Crear Acta</Button>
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
              <AlertDialog open={isPeripheralModalOpen} onOpenChange={setIsPeripheralModalOpen}>
                <AlertDialogContent className="max-w-md p-0">
                   <FormProvider {...form}>
                    {managementView === 'actions' ? (
                        <>
                            <AlertDialogHeader className="p-4 pb-0">
                                <AlertDialogTitle>Gestionar: {managingPeripheral?.nombreEquipo}</AlertDialogTitle>
                                <AlertDialogDescription>Selecciona una acción para este periférico.</AlertDialogDescription>
                            </AlertDialogHeader>
                            <div className="p-4 space-y-4">
                                 <Button variant="outline" className="w-full justify-start h-auto p-3" onClick={handleEditPeripheral}>
                                    <Pencil className="mr-3 h-5 w-5"/>
                                    <div>
                                        <p className="font-semibold text-left">Editar Información</p>
                                        <p className="text-xs text-muted-foreground text-left">Actualiza los detalles de este periférico.</p>
                                    </div>
                                </Button>
                                <Separator />
                                <div className="space-y-2 pt-2">
                                    <Label htmlFor="management-reason" className="font-semibold">Motivo para la acción</Label>
                                    <Textarea id="management-reason" value={managementReason} onChange={(e) => setManagementReason(e.target.value)} placeholder="Ej: Se reemplazó por un modelo superior..."/>
                                    <p className="text-xs text-muted-foreground">Este campo es obligatorio para continuar.</p>
                                </div>
                            </div>
                             <ShadcnAlertDialogFooter className="bg-muted p-4 rounded-b-lg flex flex-col gap-2">
                                <Button onClick={() => handleOpenConfirmation('unlink')} disabled={!managementReason.trim()} className="w-full">Desvincular y Enviar a Bodega</Button>
                                <Button variant="destructive" onClick={() => handleOpenConfirmation('decommission')} disabled={!managementReason.trim() || !isRealInventoryItem(managingPeripheral)} className="w-full">Dar de Baja Definitiva</Button>
                                <AlertDialogCancel className="w-full mt-2">Cancelar</AlertDialogCancel>
                            </ShadcnAlertDialogFooter>
                        </>
                    ) : (
                        <>
                            <AlertDialogHeader className="p-4">
                                <AlertDialogTitle>¿Confirmar acción?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    {`Estás a punto de ${managementAction === 'unlink' ? 'desvincular' : 'dar de baja'} el equipo "${managingPeripheral?.nombreEquipo}".`}
                                    <br/><br/>
                                    <strong>Motivo:</strong> "{managementReason}"
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <ShadcnAlertDialogFooter className="p-4 pt-0">
                                <AlertDialogCancel onClick={() => setManagementView('actions')}>Volver</AlertDialogCancel>
                                <AlertDialogAction onClick={handleConfirmManagementAction} disabled={isSaving} className={managementAction === 'decommission' ? 'bg-destructive hover:bg-destructive/90' : ''}>
                                    {isSaving && <Loader2 className="animate-spin mr-2"/>}
                                    Sí, confirmar
                                </AlertDialogAction>
                            </ShadcnAlertDialogFooter>
                        </>
                    )}
                   </FormProvider>
                </AlertDialogContent>
            </AlertDialog>
        </FormProvider>
    );
}
