

"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { MantenimientoProgramadoObjectSchema, InventarioEquipoSchema, type InventarioEquipoData, type ActaData, type DispositivoAdicionalData, type MantenimientoProgramadoData, PartialInventarioEquipoSchema, equipoMarcas, equipoTipos, equipoEstados, sistemaOperativoOptions, processorOptions, memoryOptions } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format, differenceInDays, isValid, addDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay } from 'date-fns';
import { Laptop, Monitor, Printer, Scan, Cpu, Server, Package, User, MapPin, Building, Calendar, ShieldCheck, Info, MemoryStick, History, Eye, QrCode, X, Bot, Loader2, FileText, Pencil, Mail, Copy, Check, HeartPulse, Barcode as BarcodeIcon, RotateCw, PlusCircle, Keyboard, Mouse, Settings, Trash2, Wrench, ArrowLeftRight, Link as LinkIcon, Save, HardDrive } from 'lucide-react';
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
import { updateInventarioEquipo, getInventarioHistory, getStockMovementsForAsset } from '@/lib/actions/inventory';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DatePicker } from '../ui/date-picker';
import { dependenciaOptions } from '@/lib/options';
import { ActaForm } from '@/components/acta-form';
import { useLanguage } from '@/context/language-context';
import { saveMaintenanceVisit } from '@/lib/actions/maintenance-schedule';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useForm, FormProvider, useFormContext } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { imprimirSticker, mostrarNotificacion, imprimirStickerPeriferico, imprimirTodoLote } from '@/lib/app-global';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/use-auth';
import Image from 'next/image';
import { storage, db } from '@/lib/firebase';
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { doc, updateDoc, arrayUnion, Timestamp } from "firebase/firestore";
import { SubirEvidencia } from '../subir-evidencia';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { useInventory } from '@/contexts/inventory-context';
import { regions } from '@/lib/regional-data';
import { Separator } from '../ui/separator';
import type { StockMovementData } from '@/lib/schema';

const AsignacionEditForm = () => {
    const { watch, setValue, control } = useFormContext<InventarioEquipoData>();
    const { sedes } = useInventory();
    
    const watchedRegional = watch('regional');
    const prevRegionalRef = useRef(watchedRegional);
    
    useEffect(() => {
        if (prevRegionalRef.current !== watchedRegional) {
            setValue('ubicacion', '');
        }
        prevRegionalRef.current = watchedRegional;
    }, [watchedRegional, setValue]);

    const municipioOptions = useMemo(() => {
        if (!watchedRegional) return [];
        return sedes
            .filter(s => s.regional === watchedRegional && s.municipio)
            .map(s => ({ label: s.municipio, value: s.municipio }))
            .sort((a, b) => a.label.localeCompare(b.label));
    }, [watchedRegional, sedes]);

    const regionOptions = useMemo(() => {
        if (!sedes) return [];
        const uniqueRegionales = [...new Set(sedes.map(s => s.regional).filter(Boolean))];
        return uniqueRegionales.sort().map(r => ({ label: r, value: r }));
    }, [sedes]);

    return (
        <div className="space-y-4">
            <FormField name="usuarioAsignado" control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Usuario Asignado</FormLabel><FormControl><Input {...field} value={field.value || ''} /></FormControl></FormItem>)} />
            <FormField name="cedula" control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Cédula</FormLabel><FormControl><Input {...field} value={field.value || ''} /></FormControl></FormItem>)} />
            <FormField name="area" control={control} render={({ field }) => (
                <FormItem>
                    <FormLabel className="text-xs">Área/Dependencia</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ''}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl>
                        <SelectContent>{dependenciaOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
                    </Select>
                </FormItem>
            )} />
            <FormField name="regional" control={control} render={({ field }) => (
                <FormItem>
                    <FormLabel className="text-xs">Regional</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ''}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl>
                        <SelectContent>{regionOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
                    </Select>
                </FormItem>
            )} />
            <FormField name="ubicacion" control={control} render={({ field }) => (
                <FormItem>
                    <FormLabel className="text-xs">Sede/Municipio</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ''} disabled={!watchedRegional}>
                        <FormControl><SelectTrigger><SelectValue placeholder={!watchedRegional ? "Seleccione una regional primero" : "Seleccionar municipio..."} /></SelectTrigger></FormControl>
                        <SelectContent><ScrollArea className="h-60">{municipioOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</ScrollArea></SelectContent>
                    </Select>
                </FormItem>
            )} />
        </div>
    );
};

const FichaEditForm = () => {
    const { control } = useFormContext<InventarioEquipoData>();
    return (
        <div className="space-y-4">
            <FormField name="placa" control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Placa</FormLabel><FormControl><Input {...field} value={field.value || ''} /></FormControl></FormItem>)} />
            <FormField name="serial" control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Serial</FormLabel><FormControl><Input {...field} value={field.value || ''} /></FormControl></FormItem>)} />
            <FormField name="sistemaOperativo" control={control} render={({ field }) => (
                <FormItem>
                    <FormLabel className="text-xs">Sistema Operativo</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ''}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl>
                        <SelectContent>{sistemaOperativoOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                    </Select>
                </FormItem>
            )} />
            <FormField name="processorType" control={control} render={({ field }) => (
                 <FormItem>
                    <FormLabel className="text-xs">Procesador</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ''}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl>
                        <SelectContent>{processorOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                    </Select>
                </FormItem>
            )} />
           <FormField control={control} name="memoria" render={({ field }) => (<FormItem><FormLabel className="text-xs">Memoria RAM</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{memoryOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select></FormItem>)} />
           <FormField name="discoDuro" control={control} render={({ field }) => ( <FormItem><FormLabel className="text-xs">Disco Duro</FormLabel><FormControl><Input {...field} value={field.value || ''} /></FormControl></FormItem>)} />
        </div>
    )
}

const MovilEditForm = () => {
    const { control } = useFormContext<InventarioEquipoData>();
    return (
        <div className="space-y-4">
           <FormField name="imei" control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">IMEI</FormLabel><FormControl><Input {...field} value={field.value || ''} /></FormControl></FormItem>)} />
           <FormField name="pin" control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">PIN</FormLabel><FormControl><Input {...field} value={field.value || ''} /></FormControl></FormItem>)} />
           <FormField name="correo_asociado" control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Correo Asociado</FormLabel><FormControl><Input type="email" {...field} value={field.value || ''} /></FormControl></FormItem>)} />
        </div>
    )
}

const ControlEditForm = () => {
    const { control } = useFormContext<InventarioEquipoData>();
    return (
        <div className="space-y-4">
            <FormField name="fechaCompra" control={control} render={({ field }) => ( <FormItem className="flex flex-col"><FormLabel className="text-xs">Fecha de Compra</FormLabel><DatePicker date={field.value} setDate={field.onChange} /></FormItem> )} />
            <FormField name="fechaGarantia" control={control} render={({ field }) => ( <FormItem className="flex flex-col"><FormLabel className="text-xs">Vencimiento Garantía</FormLabel><DatePicker date={field.value} setDate={field.onChange} /></FormItem> )} />
        </div>
    )
}

const ObservacionesEditForm = () => {
    const { control } = useFormContext<InventarioEquipoData>();
    return (
        <FormField name="observaciones" control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Observaciones</FormLabel><FormControl><Textarea {...field} value={field.value || ''} rows={4} /></FormControl></FormItem>)} />
    )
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
    if (lowerType.includes('escritorio') || lowerType.includes('todo en uno')) return Monitor;
    if (lowerType.includes('impresora')) return Printer;
    if (lowerType.includes('escaner')) return Scan;
    if (lowerType.includes('servidor')) return Server;
    if (lowerType.includes('cpu')) return Cpu;
    return Package;
};

const SpecItem = ({ label, value, colSpan = 1 }: { label: string, value: React.ReactNode, colSpan?: number }) => (
    <div className={cn('flex flex-col space-y-0', colSpan === 2 && 'md:col-span-2')}>
        <strong className="text-xxs font-semibold text-muted-foreground uppercase tracking-wider">{label}</strong>
        <span className="text-sm">{value || 'N/A'}</span>
    </div>
);

const PeripheralItem = ({ device, onManage, onClick }: { device: Partial<InventarioEquipoData>, onManage: () => void, onClick: () => void }) => {
    const DeviceIcon = getIconForDeviceType(device.tipo);
    
    let displayMarca = device.marca || '';
    let displayModelo = device.modelo || 'N/A';

    // If marca is empty but modelo contains a hyphen, try to parse it.
    if (!displayMarca && displayModelo.includes(' - ')) {
        const parts = displayModelo.split(' - ');
        displayMarca = parts[0];
        displayModelo = parts.slice(1).join(' - ');
    }

    return (
        <Card role="button" tabIndex={0} className="cursor-pointer hover:bg-muted p-3" onClick={onClick}>
            <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                    <DeviceIcon className="h-5 w-5 text-primary"/>
                </div>
                <div>
                    <h4 className="font-semibold text-sm">{device.tipo} {displayMarca}</h4>
                    <p className="text-xs text-muted-foreground">Modelo: {displayModelo} | S/N: {device.serial || 'N/A'}</p>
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
    if (type.includes("CREACIÓN") || type.includes("ALTA DE INVENTARIO") || type.includes("GESTIÓN DE PERIFÉRICO") || type.includes("DESVINCULACIÓN")) return { icon: <PlusCircle />, color: 'text-blue-600' };
    if (type.includes("REUBICACIÓN") || type.includes("TRANSFERENCIA")) return { icon: <ArrowLeftRight />, color: 'text-purple-600' };

    return { icon: <Pencil />, color: 'text-gray-500' };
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
    const [peripheralToPreview, setPeripheralToPreview] = useState<(DispositivoAdicionalData & { padre?: string }) | null>(null);
    const [managementReason, setManagementReason] = useState('');
    const [managementAction, setManagementAction] = useState<'unlink' | 'decommission' | null>(null);
    const [managementView, setManagementView] = useState<'actions' | 'confirm'>('actions');


    const form = useForm<InventarioEquipoData>({
        resolver: zodResolver(PartialInventarioEquipoSchema),
    });

    const { getValues, setValue, trigger, reset } = form;
    
    const [isActaFormOpen, setIsActaFormOpen] = useState(false);
    const [actaInitialData, setActaInitialData] = useState<Partial<ActaData> | null>(null);
    const [isSavingActa, setIsSavingActa] = useState(false);
    const [history, setHistory] = useState<any[]>([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [componentHistory, setComponentHistory] = useState<StockMovementData[]>([]);
    const [componentHistoryLoading, setComponentHistoryLoading] = useState(false);

    const { equipos: allInventory, products: allProductsForName } = useInventory();
    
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

    const accordionItems = [
        { 
            value: "asignacion", title: "Asignación y Ubicación", icon: User, 
            fields: ['usuarioAsignado', 'cedula', 'area', 'regional', 'ubicacion'] as (keyof InventarioEquipoData)[],
            renderView: () => (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                    <SpecItem label="Usuario Asignado" value={dato(item.usuarioAsignado)} />
                    <SpecItem label="Cédula" value={dato(item.cedula)} />
                    <SpecItem label="Área/Dependencia" value={dato(item.area)} />
                    <SpecItem label="Regional" value={dato(item.regional)} />
                    <SpecItem label="Sede/Municipio" value={dato(item.ubicacion)} colSpan={2}/>
                </div>
            ),
             renderEdit: () => <AsignacionEditForm />
        },
        { 
            value: "ficha", title: "Ficha Técnica", icon: Cpu, 
            fields: ['placa', 'serial', 'sistemaOperativo', 'processorType', 'memoria', 'discoDuro'] as (keyof InventarioEquipoData)[],
            renderView: () => (
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                    <SpecItem label="Placa" value={<b>{dato(item.placa)}</b>} />
                    <SpecItem label="Serial" value={<b>{dato(item.serial)}</b>} />
                    <SpecItem label="Sistema Operativo" value={dato(item.sistemaOperativo)} />
                    <SpecItem label="Procesador" value={dato(item.processorType)} />
                    <SpecItem label="Memoria RAM" value={dato(item.memoria)} />
                    <SpecItem label="Disco Duro" value={dato(item.discoDuro)} />
                </div>
            ),
             renderEdit: () => <FichaEditForm />
        },
        { 
            value: "movil", title: "Datos del Móvil Asignado", icon: Cpu,
            fields: ['imei', 'pin', 'correo_asociado'] as (keyof InventarioEquipoData)[],
            renderView: () => (
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                    <SpecItem label="IMEI" value={dato(item.imei)} />
                    <SpecItem label="PIN" value={dato(item.pin)} />
                    <SpecItem label="Correo Asociado" value={dato(item.correo_asociado)} colSpan={2}/>
                </div>
            ),
             renderEdit: () => <MovilEditForm />
        },
        { 
            value: "control", title: "Fechas de Control", icon: Calendar,
            fields: ['fechaCompra', 'fechaGarantia'] as (keyof InventarioEquipoData)[],
            renderView: () => (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                    <SpecItem label="Fecha de Compra" value={item.fechaCompra ? format(new Date(item.fechaCompra as string), 'dd MMMM, yyyy', { locale: es }) : 'N/A'} />
                    <SpecItem label="Vencimiento Garantía" value={item.fechaGarantia ? format(new Date(item.fechaGarantia as string), 'dd MMMM, yyyy', { locale: es }) : 'N/A'} />
                </div>
            ),
            renderEdit: () => <ControlEditForm />
        },
        { 
            value: "observaciones", title: "Observaciones", icon: Info, 
            fields: ['observaciones'] as (keyof InventarioEquipoData)[],
            renderView: () => <p className="text-sm text-muted-foreground mt-1">{dato(item.observaciones)}</p>,
            renderEdit: () => <ObservacionesEditForm />
        },
    ];

    const loadHistory = useCallback(async () => {
        if (!item.id) return;
        setHistoryLoading(true);
        const historyData = await getInventarioHistory(item.id);
        setHistory(historyData);
        setHistoryLoading(false);
    }, [item.id]);

    const loadComponentHistory = useCallback(async () => {
        if (!item.id) return;
        setComponentHistoryLoading(true);
        const historyData = await getStockMovementsForAsset(item.id);
        setComponentHistory(historyData);
        setComponentHistoryLoading(false);
    }, [item.id]);

    useEffect(() => {
        if(item.id){
            loadHistory();
            loadComponentHistory();
        }
    }, [item, loadHistory, loadComponentHistory]);

    const handleEditClick = (sectionValue: string) => {
        const dataToSet: Partial<InventarioEquipoData> = {
            ...item,
            fechaCompra: item.fechaCompra && isValid(new Date(item.fechaCompra as string)) ? new Date(item.fechaCompra as string) : undefined,
            fechaGarantia: item.fechaGarantia && isValid(new Date(item.fechaGarantia as string)) ? new Date(item.fechaGarantia as string) : undefined,
        };
        reset(dataToSet as any);
        setEditingSection(sectionValue);
    };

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

    const handleCancelEdit = () => {
        reset(item as any);
        setEditingSection(null);
    }
    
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
    
    const handleManagePeripheral = (peripheral: any) => {
        setManagingPeripheral(peripheral);
        setIsPeripheralModalOpen(true);
        setManagementReason('');
        setManagementView('actions');
    };
    
    const isRealInventoryItem = (p: any): p is { id: string } => p && p.id && !String(p.id).includes('-embedded-');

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

    return (
        <FormProvider {...form}>
            <div className="flex flex-col h-full bg-background">
                <div className="modal-header-pro p-4 border-b">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-start">
                        <div>
                            <h2 className="modal-title-main text-xl font-bold text-foreground">{item.nombreEquipo}</h2>
                            <p className="modal-subtitle text-xs text-muted-foreground">ID: {item.id}</p>
                        </div>
                        <Badge className={cn("badge-estado-lg", `bg-green-100 text-green-700`)}>{item.estado}</Badge>
                    </div>
                    <div className="flex items-center gap-2 pt-3">
                        <Button variant="outline" size="sm" onClick={handleCreateActaClick}>
                            <FileText className="h-4 w-4 mr-2" />
                            Crear Acta
                        </Button>
                         <SubirEvidencia activoId={item.id!} initialFotoUrl={item.fotoUrl} onUploadSuccess={onSuccess}/>
                    </div>
                </div>

                <ScrollArea className="flex-grow">
                    <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                         {/* Left Column */}
                        <div className="space-y-4">
                             <Accordion type="multiple" defaultValue={['asignacion', 'ficha', 'movil']} className="w-full space-y-2">
                                {accordionItems.slice(0, 3).map(accItem => (
                                    <AccordionItem value={accItem.value} key={accItem.value} className="border rounded-lg overflow-hidden bg-card">
                                        <AccordionTrigger className="py-2 px-4 text-sm font-semibold hover:no-underline">
                                            <div className="flex items-center gap-3">
                                                <accItem.icon className="h-5 w-5 text-primary" /> {accItem.title}
                                            </div>
                                            {editingSection !== accItem.value && <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => {e.stopPropagation(); handleEditClick(accItem.value)}}><Pencil className="h-4 w-4" /></Button>}
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-4 pt-3 px-4 border-t">
                                            {editingSection === accItem.value ? accItem.renderEdit() : accItem.renderView()}
                                            {editingSection === accItem.value && (
                                                <div className="flex justify-end gap-2 mt-4">
                                                    <Button type="button" variant="ghost" onClick={handleCancelEdit} disabled={isSaving}>Cancelar</Button>
                                                    <Button type="button" onClick={() => handleSaveSection(accItem.title, accItem.fields)} disabled={isSaving}>
                                                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Save className="mr-2 h-4 w-4"/>} Guardar
                                                    </Button>
                                                </div>
                                            )}
                                        </AccordionContent>
                                    </AccordionItem>
                                ))}
                             </Accordion>
                        </div>
                        {/* Right Column */}
                        <div className="space-y-4">
                             <Accordion type="multiple" defaultValue={['control', 'observaciones', 'perifericos', 'componentes', 'historial']} className="w-full space-y-2">
                                {accordionItems.slice(3).map(accItem => (
                                     <AccordionItem value={accItem.value} key={accItem.value} className="border rounded-lg overflow-hidden bg-card">
                                        <AccordionTrigger className="py-2 px-4 text-sm font-semibold hover:no-underline">
                                            <div className="flex items-center gap-3">
                                                <accItem.icon className="h-5 w-5 text-primary" /> {accItem.title}
                                            </div>
                                            {editingSection !== accItem.value && <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => {e.stopPropagation(); handleEditClick(accItem.value)}}><Pencil className="h-4 w-4" /></Button>}
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-4 pt-3 px-4 border-t">
                                            {editingSection === accItem.value ? accItem.renderEdit() : accItem.renderView()}
                                            {editingSection === accItem.value && (
                                                <div className="flex justify-end gap-2 mt-4">
                                                    <Button type="button" variant="ghost" onClick={handleCancelEdit} disabled={isSaving}>Cancelar</Button>
                                                    <Button type="button" onClick={() => handleSaveSection(accItem.title, accItem.fields)} disabled={isSaving}>
                                                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Save className="mr-2 h-4 w-4"/>} Guardar
                                                    </Button>
                                                </div>
                                            )}
                                        </AccordionContent>
                                    </AccordionItem>
                                ))}
                                
                                <AccordionItem value="perifericos" className="border rounded-lg overflow-hidden bg-card">
                                    <AccordionTrigger className="py-2 px-4 text-sm font-semibold hover:no-underline"><div className="flex items-center gap-3"><Package className="h-5 w-5 text-primary" /> Periféricos Vinculados</div></AccordionTrigger>
                                    <AccordionContent className="pb-4 pt-3 px-4 border-t">
                                        {allLinkedDevices.length > 0 ? (
                                            <div className="space-y-3">
                                                {allLinkedDevices.map((device, index) => <PeripheralItem key={index} device={device} onClick={() => setPeripheralToPreview({...device, padre: item.nombreEquipo || item.id})} onManage={() => handleManagePeripheral(device)} />)}
                                            </div>
                                        ) : (
                                            <p className="text-sm text-muted-foreground">No hay periféricos vinculados.</p>
                                        )}
                                    </AccordionContent>
                                </AccordionItem>

                                <AccordionItem value="componentes" className="border rounded-lg overflow-hidden bg-card">
                                    <AccordionTrigger className="py-2 px-4 text-sm font-semibold hover:no-underline"><div className="flex items-center gap-3"><HardDrive className="h-5 w-5 text-primary" /> Historial de Componentes</div></AccordionTrigger>
                                    <AccordionContent className="pb-4 pt-3 px-4 border-t">
                                        {componentHistoryLoading ? <div className="flex justify-center p-4"><Loader2 className="h-6 w-6 animate-spin"/></div> :
                                            componentHistory.length > 0 ? (
                                                <div className="table-responsive max-h-40 overflow-y-auto">
                                                    <Table>
                                                        <TableHeader><TableRow><TableHead>Fecha</TableHead><TableHead>Componente</TableHead><TableHead className="text-right">Cantidad</TableHead></TableRow></TableHeader>
                                                        <TableBody>
                                                        {componentHistory.map((mov) => {
                                                            const product = allProductsForName.find(p => p.id === mov.productId);
                                                            return (
                                                                <TableRow key={mov.id}>
                                                                    <TableCell className="text-xs">{format(new Date(mov.date), 'dd/MM/yy')}</TableCell>
                                                                    <TableCell className="font-medium">{product?.nombre || mov.productId}</TableCell>
                                                                    <TableCell className="text-right font-mono">{mov.quantity}</TableCell>
                                                                </TableRow>
                                                            )
                                                        })}
                                                        </TableBody>
                                                    </Table>
                                                </div>
                                            ) : (
                                                <p className="text-sm text-muted-foreground text-center py-4">No se han registrado cambios de componentes para este equipo.</p>
                                            )
                                        }
                                    </AccordionContent>
                                </AccordionItem>
                                
                                <AccordionItem value="historial" className="border rounded-lg overflow-hidden bg-card">
                                    <AccordionTrigger className="py-2 px-4 text-sm font-semibold hover:no-underline"><div className="flex items-center gap-3"><History className="h-5 w-5 text-primary" /> Historial de Cambios</div></AccordionTrigger>
                                    <AccordionContent className="pb-4 pt-3 px-4 border-t">
                                        {historyLoading ? <div className="flex justify-center p-4"><Loader2 className="h-6 w-6 animate-spin"/></div> :
                                            history.length > 0 ? (
                                                <div className="space-y-6 max-h-60 overflow-y-auto p-1">
                                                    {history.map((evento, index) => <TimelineEvent key={evento.id} evento={evento} isLast={index === history.length - 1} />)}
                                                </div>
                                            ) : (
                                                <p className="text-sm text-muted-foreground">No hay historial de cambios para este equipo.</p>
                                            )
                                        }
                                    </AccordionContent>
                                </AccordionItem>
                            </Accordion>
                        </div>
                    </div>
                </ScrollArea>
                
                <div className="modal-footer-fixed flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 p-3 border-t bg-card">
                  <Button variant="outline" onClick={onClose}>Cerrar</Button>
                </div>

                 <Dialog open={isActaFormOpen} onOpenChange={setIsActaFormOpen}>
                    <DialogContent className="max-w-5xl">
                        <DialogHeader>
                            <DialogTitle>Nueva Acta de Mantenimiento</DialogTitle>
                            <DialogDescription>Diligencia la información para el equipo seleccionado.</DialogDescription>
                        </DialogHeader>
                        <ActaForm initialData={actaInitialData || {}} onSaveDraft={handleSaveActa} onFinalize={handleSaveActa} isLoading={isSavingActa} userNameForSignature={user?.displayName} />
                    </DialogContent>
                  </Dialog>
                  
                 <Dialog open={isPeripheralModalOpen} onOpenChange={setIsPeripheralModalOpen}>
                    <DialogContent>
                        {managementView === 'actions' ? (
                        <>
                            <DialogHeader>
                                <DialogTitle>
                                    Gestionar: {managingPeripheral?.nombreEquipo}
                                </DialogTitle>
                                <DialogDescription>
                                    Selecciona una acción para este periférico.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="py-4 space-y-4">
                                <Card role="button" onClick={handleEditPeripheral} className="cursor-pointer hover:bg-muted">
                                    <CardHeader className="flex flex-row items-center gap-3 space-y-0">
                                        <Pencil className="h-5 w-5 text-primary"/>
                                        <div>
                                            <h4 className="font-semibold">Editar Información</h4>
                                            <p className="text-xs text-muted-foreground">Actualiza los detalles de este periférico.</p>
                                        </div>
                                    </CardHeader>
                                </Card>
                                <div className="space-y-2">
                                    <Label htmlFor="managementReason">Motivo para la acción</Label>
                                    <Textarea id="managementReason" value={managementReason} onChange={(e) => setManagementReason(e.target.value)} placeholder="Ej: Se reemplazó por un modelo superior..." />
                                    <p className="text-xs text-muted-foreground">Este campo es obligatorio para continuar.</p>
                                </div>
                            </div>
                            <ShadcnAlertDialogFooter>
                                <div className="w-full flex flex-col gap-2">
                                    <Button className="w-full" onClick={() => handleOpenConfirmation('unlink')} disabled={!isRealInventoryItem(managingPeripheral)}>Desvincular y Enviar a Bodega</Button>
                                    <Button variant="destructive" className="w-full" onClick={() => handleOpenConfirmation('decommission')} disabled={!isRealInventoryItem(managingPeripheral)}>Dar de Baja Definitiva</Button>
                                    <Button variant="ghost" className="w-full" onClick={() => setIsPeripheralModalOpen(false)}>Cancelar</Button>
                                </div>
                            </ShadcnAlertDialogFooter>
                        </>
                        ) : (
                        <>
                            <AlertDialogHeader>
                                <AlertDialogTitle>¿Confirmar Acción?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Estás a punto de <strong>{managementAction === 'unlink' ? 'desvincular' : 'dar de baja'}</strong> el periférico "{managingPeripheral?.nombreEquipo}".
                                    <br/><br/>
                                    <strong>Motivo:</strong> {managementReason}
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <ShadcnAlertDialogFooter>
                                <Button variant="ghost" onClick={() => setManagementView('actions')}>Volver</Button>
                                <Button onClick={handleConfirmManagementAction} variant={managementAction === 'decommission' ? 'destructive' : 'default'} disabled={isSaving}>
                                    {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                                    Confirmar
                                </Button>
                            </ShadcnAlertDialogFooter>
                        </>
                        )}
                    </DialogContent>
                </Dialog>
                <Dialog open={!!peripheralToPreview} onOpenChange={(open) => !open && setPeripheralToPreview(null)}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Detalle del Periférico</DialogTitle>
                            <DialogDescription>Asociado al equipo: {peripheralToPreview?.padre}</DialogDescription>
                        </DialogHeader>
                        {peripheralToPreview && (
                            <div className="py-4 space-y-3">
                                <div className="flex justify-between items-center p-2 bg-muted rounded-md">
                                    <span className="text-sm font-medium">Tipo</span>
                                    <span className="text-sm">{peripheralToPreview.tipo || 'N/A'}</span>
                                </div>
                                <div className="flex justify-between items-center p-2">
                                    <span className="text-sm font-medium">Marca</span>
                                    <span className="text-sm">{peripheralToPreview.marca || 'N/A'}</span>
                                </div>
                                <div className="flex justify-between items-center p-2 bg-muted rounded-md">
                                    <span className="text-sm font-medium">Modelo</span>
                                    <span className="text-sm">{peripheralToPreview.modelo || 'N/A'}</span>
                                </div>
                                <div className="flex justify-between items-center p-2">
                                    <span className="text-sm font-medium">Serial</span>
                                    <span className="text-sm font-mono">{peripheralToPreview.serial || 'N/A'}</span>
                                </div>
                                <div className="flex justify-between items-center p-2 bg-muted rounded-md">
                                    <span className="text-sm font-medium">Placa</span>
                                    <span className="text-sm font-mono">{peripheralToPreview.placa || 'N/A'}</span>
                                </div>
                            </div>
                        )}
                    </DialogContent>
                </Dialog>
            </div>
        </FormProvider>
    );
}
