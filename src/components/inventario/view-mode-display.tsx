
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
import { regions } from '@/lib/regional-data';
import { ActaForm } from '@/components/acta-form';
import { useLanguage } from '@/context/language-context';
import { saveMaintenanceVisit } from '@/lib/actions/maintenance-schedule';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MantenimientoProgramadoObjectSchema, InventarioEquipoSchema, equipoEstados, sistemaOperativoOptions, processorOptions, memoryOptions } from '@/lib/schema';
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
    <div className={cn('flex flex-col', colSpan === 2 && 'md:col-span-2')}>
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

const dato = (valor: any) => valor || 'N/A';

export function ViewModeDisplay({ item, onSuccess, onClose }: ViewModeDisplayProps) {
    const { user } = useAuth();
    const { t } = useLanguage();
    const { toast } = useToast();
    const [editingSection, setEditingSection] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    
    const form = useForm<InventarioEquipoData>({
        resolver: zodResolver(InventarioEquipoSchema),
    });

    const { control, getValues, setValue, trigger, reset, watch } = form;

    useEffect(() => {
        const dataToSet: Partial<InventarioEquipoData> = {
            ...item,
            fechaCompra: item.fechaCompra && isValid(new Date(item.fechaCompra)) ? new Date(item.fechaCompra) : undefined,
            fechaGarantia: item.fechaGarantia && isValid(new Date(item.fechaGarantia)) ? new Date(item.fechaGarantia) : undefined,
        };
        reset(dataToSet as any);
    }, [item, reset]);

    const { products: allInventory } = useInventory();
    const childDevices = useMemo(() => {
        if (!item?.id) return [];
        return allInventory.filter(p => p.padreId === item.id);
    }, [allInventory, item?.id]);

    const handleSaveSection = async (sectionName: string, fieldNames: (keyof InventarioEquipoData)[]) => {
        setIsSaving(true);
        const isValid = await trigger(fieldNames, { shouldFocus: true });
        if (!isValid) {
            toast({ title: "Error de validación", description: "Revisa los campos marcados.", variant: "destructive" });
            setIsSaving(false);
            return;
        }

        const dataToUpdate = fieldNames.reduce((acc, key) => {
            acc[key] = getValues(key);
            return acc;
        }, {} as Partial<InventarioEquipoData>);
        
        const result = await updateInventarioEquipo(item.id!, dataToUpdate, user!.uid, `Actualización de: ${sectionName}`);
        
        if (result.success) {
            toast({ title: "Guardado!", description: `La sección ${sectionName} ha sido actualizada.` });
            setEditingSection(null);
            onSuccess();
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
    const [history, setHistory] = useState<any[]>([]);
    const [historyLoading, setHistoryLoading] = useState(false);

    const loadHistory = async () => {
        if (!item.id) return;
        setHistoryLoading(true);
        const historyData = await getInventarioHistory(item.id);
        setHistory(historyData);
        setHistoryLoading(false);
    }

    useEffect(() => {
        if(item.id){
            loadHistory();
        }
    }, [item.id]);

    const accordionItems = [
        { 
            value: "asignacion", title: "Asignación y Ubicación", icon: User, 
            fields: ['usuarioAsignado', 'cedula', 'area', 'regional', 'ubicacion'],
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
                    <FormField name="area" control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Área/Dependencia</FormLabel><Combobox options={dependenciaOptions} value={field.value || ''} onChange={field.onChange} /></FormItem>)} />
                    <FormField name="regional" control={control} render={({ field }) => ( <FormItem><FormLabel className="text-xs">Regional</FormLabel><Combobox options={useMemo(() => regions.map(r => ({label: r.name, value: r.name})), [])} value={field.value || ''} onChange={field.onChange} /></FormItem>)} />
                    <FormField name="ubicacion" control={control} render={({ field }) => ( <FormItem><FormLabel className="text-xs">Sede/Municipio</FormLabel><Combobox options={useMemo(() => regionalData.map(r => ({label: r.municipio, value: r.municipio})), [])} value={field.value || ''} onChange={field.onChange} useInternalSearch/></FormItem>)} />
                 </div>
            )
        },
        { 
            value: "ficha", title: "Ficha Técnica", icon: Cpu, 
            fields: ['placa', 'serial', 'sistemaOperativo', 'processorType', 'memoria', 'discoDuro'],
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
                    <FormField name="sistemaOperativo" control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Sistema Operativo</FormLabel><Combobox options={useMemo(()=>sistemaOperativoOptions.map(o=>({label:o,value:o})),[])} value={field.value || ''} onChange={field.onChange} /></FormItem>)} />
                    <FormField name="processorType" control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Procesador</FormLabel><Combobox options={useMemo(()=>processorOptions.map(o=>({label:o,value:o})),[])} value={field.value || ''} onChange={field.onChange} /></FormItem>)} />
                    <FormField name="memoria" control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Memoria RAM</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{memoryOptions.map(o=><SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select></FormItem>)} />
                    <FormField name="discoDuro" control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Disco Duro</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)} />
                 </div>
            )
        },
        { 
            value: "control", title: "Fechas de Control", icon: Calendar,
            fields: ['fechaCompra', 'fechaGarantia'],
            renderView: () => (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <SpecItem label="Fecha de Compra" value={item.fechaCompra ? format(new Date(item.fechaCompra), 'dd MMMM, yyyy', { locale: es }) : 'N/A'} />
                    <SpecItem label="Vencimiento Garantía" value={item.fechaGarantia ? format(new Date(item.fechaGarantia), 'dd MMMM, yyyy', { locale: es }) : 'N/A'} />
                </div>
            ),
            renderEdit: () => (
                <div className="space-y-4">
                    <FormField name="fechaCompra" control={control} render={({ field }) => ( <FormItem className="flex flex-col"><FormLabel className="text-xs">Fecha de Compra</FormLabel><DatePicker date={field.value} setDate={field.onChange} /></FormItem> )} />
                    <FormField name="fechaGarantia" control={control} render={({ field }) => ( <FormItem className="flex flex-col"><FormLabel className="text-xs">Vencimiento Garantía</FormLabel><DatePicker date={field.value} setDate={field.onChange} /></FormItem> )} />
                </div>
            )
        },
        { 
            value: "observaciones", title: "Observaciones", icon: Info, 
            fields: ['observaciones'],
            renderView: () => <p className="text-sm text-muted-foreground mt-1">{dato(item.observaciones)}</p>,
            renderEdit: () => (
                <FormField name="observaciones" control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Observaciones</FormLabel><FormControl><Textarea {...field} rows={4} /></FormControl></FormItem>)} />
            )
        },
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
                     <SubirEvidencia activoId={item.id!} initialFotoUrl={item.fotoUrl} onUploadSuccess={onSuccess}/>
                     <Accordion type="multiple" defaultValue={["asignacion", "ficha", "control", "vinculacion", "estado", "historial"]}>
                        {accordionItems.map(accItem => (
                            <AccordionItem value={accItem.value} key={accItem.value} className="bg-card border rounded-lg mb-4">
                                <AccordionTrigger className="p-4 text-sm font-semibold hover:no-underline">
                                    <div className="flex items-center gap-2">
                                        <accItem.icon className="h-4 w-4 text-primary" />
                                        {accItem.title}
                                    </div>
                                     {editingSection !== accItem.value && (
                                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); setEditingSection(accItem.value); }}>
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
                                <div className="flex items-center gap-2"><LinkIcon className="h-4 w-4 text-primary"/>Dispositivos Vinculados</div>
                            </AccordionTrigger>
                            <AccordionContent className="p-4 pt-0">
                                <div id="listaPerifericos" className="lista-accesorios mt-2">
                                {childDevices && childDevices.length > 0 ? (
                                    childDevices.map((device, index) => (
                                        <PeripheralItem key={index} device={device} onPrintClick={() => {}}/>
                                    ))
                                ) : (
                                    <p className="text-muted-foreground text-sm">No hay dispositivos vinculados a este equipo.</p>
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
                                    {historyLoading && <div className="absolute inset-0 flex items-center justify-center bg-white/50"><Loader2 className="h-6 w-6 animate-spin"/></div>}
                                    <div className="space-y-2 divide-y">
                                        {history.length > 0 ? (
                                            history.map(evento => <TimelineEvent key={evento.id} evento={evento}/>)
                                        ) : (
                                            <div className="text-center py-6 text-sm text-muted-foreground">📭 No hay movimientos registrados.</div>
                                        )}
                                    </div>
                                    <Button variant="link" size="sm" onClick={loadHistory} className="mt-2">Refrescar historial</Button>
                                </div>
                            </AccordionContent>
                        </AccordionItem>
                    </Accordion>
                </div>
                 <div className="modal-footer-fixed">
                    <Button variant="secondary" onClick={onClose}>Cerrar</Button>
                     <Button onClick={handleCreateActaClick}><FileText className="mr-2 h-4 w-4"/> Crear Acta</Button>
                </div>
            </div>
        </FormProvider>
    );
}

```
  <change>
    <file>/src/lib/actions/inventory.ts</file>
    <content><![CDATA[
'use server';

import { db } from '@/lib/firebase';
import { InventarioEquipoSchema, PartialInventarioEquipoSchema, type InventarioEquipoData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, Timestamp, orderBy, query, setDoc, updateDoc, where, limit, deleteDoc, writeBatch, getDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { scheduleNextMaintenance } from './maintenance-schedule';
import { getUserProfile } from './users';
import { saveMovementToDB } from '../services/inventory-service';

// Helper to convert Firestore Timestamp or other date formats to an ISO string, or null.
const toISOStringOrNull = (date: any): string | null => {
    if (!date) return null;
    if (date instanceof Timestamp) return date.toDate().toISOString();
    if (date instanceof Date) return date.toISOString();
    if (typeof date === 'string' || typeof date === 'number') {
        const d = new Date(date);
        if (!isNaN(d.getTime())) return d.toISOString();
    }
    return null;
};


// Helper function to compare old and new data to find changes
function getChanges(oldData: Partial<InventarioEquipoData>, newData: Partial<InventarioEquipoData>): Record<string, { from: any; to: any }> {
    const changes: Record<string, { from: any; to: any }> = {};
    const allKeys = new Set([...Object.keys(oldData), ...Object.keys(newData)]);

    allKeys.forEach(key => {
        const oldValue = oldData[key as keyof typeof oldData];
        const newValue = newData[key as keyof typeof newData];
        if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
            changes[key] = { 
                from: oldValue === undefined ? null : oldValue, 
                to: newValue === undefined ? null : newValue 
            };
        }
    });

    return changes;
}

export async function saveInventarioEquipo(data: Omit<InventarioEquipoData, 'id'>, userId?: string): Promise<{ success: boolean; id?: string; error?: string; issues?: ZodIssue[], message?: string }> {
  const validation = InventarioEquipoSchema.safeParse(data);
  if (!validation.success) {
    return { success: false, error: "Validation failed", issues: validation.error.issues };
  }
  
  try {
    const payload = { ...validation.data };
    
    const placa = payload.placa?.trim();
    if (!placa) {
        return { success: false, error: "La Placa es obligatoria." };
    }

    const docRef = doc(db, 'inventario', placa);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
        return { success: false, error: `¡Error! La placa ${placa} ya existe en el inventario.` };
    }
    
    // User logic: if state is 'EN BODEGA' and no user assigned, assign to 'BODEGA TI'
    if (payload.estado === 'EN BODEGA' && !payload.usuarioAsignado) {
        payload.usuarioAsignado = "BODEGA TI";
    }

    const dataToSave = {
      ...payload,
      nombreEquipo: payload.nombreEquipo || payload.nombre, // Fallback
      fechaCompra: (payload.fechaCompra && !isNaN(new Date(payload.fechaCompra).getTime())) ? Timestamp.fromDate(new Date(payload.fechaCompra)) : null,
      fechaGarantia: (payload.fechaGarantia && !isNaN(new Date(payload.fechaGarantia).getTime())) ? Timestamp.fromDate(new Date(payload.fechaGarantia)) : null,
      origen: payload.origen || 'Compra',
      precioCompra: payload.precioCompra || 0,
      createdAt: Timestamp.now(),
    };

    const batch = writeBatch(db);
    
    // 1. Save new equipment using 'placa' as ID
    batch.set(docRef, dataToSave);

    // 2. Create initial history record
    let actor = "Sistema";
    if (userId) {
        const userProfile = await getUserProfile(userId);
        actor = userProfile?.email || userId;
    }
    const historyRef = doc(collection(db, "historial"));
    const historyEntry = {
        id_activo: placa,
        fecha: Timestamp.now(),
        tipo_evento: "ALTA DE INVENTARIO",
        descripcion: `🟢 Ingreso inicial al sistema. Estado: ${payload.estado}.`,
        usuario_cambio: actor,
        cambios: {
            ...Object.fromEntries(Object.entries(payload).map(([key, value]) => [key, { from: null, to: value }]))
        }
    };
    batch.set(historyRef, historyEntry);

    await batch.commit();

    if (dataToSave.fechaCompra) {
        await scheduleNextMaintenance(
            dataToSave.cargo || 'N/A',
            (dataToSave.fechaCompra as Timestamp).toDate(),
            dataToSave.ubicacion || 'No especificado'
        );
    }
    
    return { success: true, id: docRef.id };

  } catch (error: any) {
    console.error("Error saving inventory item: ", error);
    return { success: false, error: `Failed to save item. Details: ${error.message}` };
  }
}

export async function updateInventarioEquipo(
    id: string, 
    data: Partial<InventarioEquipoData>, 
    userId: string,
    historyDescription?: string,
    historyDetails?: Record<string, any>
): Promise<{ success: boolean; error?: string }> {
    if (!userId) {
        return { success: false, error: "User ID is required for logging history." };
    }
    const validation = PartialInventarioEquipoSchema.safeParse(data);
    if (!validation.success) {
        return { success: false, error: "Validation failed" };
    }
    
    const docRef = doc(db, 'inventario', id);
    try {
        const docSnap = await getDoc(docRef);
        if (!docSnap.exists()) {
            return { success: false, error: 'El equipo no existe.' };
        }
        const oldData = docSnap.data() as InventarioEquipoData;

        const dataToUpdate: Record<string, any> = {};
        for (const key in validation.data) {
            if (Object.prototype.hasOwnProperty.call(validation.data, key)) {
                const value = validation.data[key as keyof typeof validation.data];
                 if (value === undefined) {
                  dataToUpdate[key] = null;
                } else if ((key === 'fechaCompra' || key === 'fechaGarantia') && value && !isNaN(new Date(value as any).getTime())) {
                    dataToUpdate[key] = Timestamp.fromDate(new Date(value as any));
                } else {
                    dataToUpdate[key] = value;
                }
            }
        }
        
        if (dataToUpdate.nombre) {
            dataToUpdate.nombreEquipo = dataToUpdate.nombre;
        }

        const batch = writeBatch(db);
        batch.update(docRef, dataToUpdate);
        
        let actor = "Sistema";
        if (userId) {
            const userProfile = await getUserProfile(userId);
            actor = userProfile?.email || userId;
        }

        const changes = getChanges(oldData, dataToUpdate);
        let defaultDescription = `✏️ El activo fue actualizado.`;
        if (changes.estado) {
            defaultDescription = `🔄️ El estado cambió de "${changes.estado.from || 'N/A'}" a "${changes.estado.to || 'N/A'}".`;
        }

        const historyRef = doc(collection(db, "historial"));
        const historyEntry = {
            id_activo: id,
            fecha: Timestamp.now(),
            tipo_evento: historyDetails?.tipo_evento || 'EDICIÓN',
            descripcion: historyDescription || defaultDescription,
            usuario_cambio: actor,
            cambios: changes
        };
        batch.set(historyRef, historyEntry);

        await batch.commit();

        return { success: true };
    } catch (error: any) {
        console.error("Error updating inventory item:", error);
        return { success: false, error: error.message };
    }
}


export async function deleteInventarioEquipo(id: string): Promise<{ success: boolean; error?: string }> {
    try {
        const docRef = doc(db, 'inventario', id);
        await deleteDoc(docRef);
        return { success: true };
    } catch (error: any) {
        console.error("Error deleting inventory item:", error);
        return { success: false, error: error.message };
    }
}

export async function deleteMultipleInventarioEquipos(ids: string[]): Promise<{ success: boolean; error?: string; deletedCount?: number }> {
    if (!ids || ids.length === 0) {
        return { success: false, error: 'No IDs provided' };
    }

    const batch = writeBatch(db);
    ids.forEach(id => {
        const docRef = doc(db, 'inventario', id);
        batch.delete(docRef);
    });

    try {
        await batch.commit();
        return { success: true, deletedCount: ids.length };
    } catch (error: any) {
        console.error("Error deleting multiple inventory items:", error);
        return { success: false, error: error.message };
    }
}

export async function importInventarioEquipos(data: InventarioEquipoData[]): Promise<{ success: boolean; error?: string; updatedCount?: number; skippedCount?: number; }> {
    let processedCount = 0;
    let skippedCount = 0;
    const BATCH_SIZE = 400; // Firebase allows up to 500 operations per batch

    try {
        const inventarioCollection = collection(db, 'inventario');

        for (let i = 0; i < data.length; i += BATCH_SIZE) {
            const batch = writeBatch(db);
            const chunk = data.slice(i, i + BATCH_SIZE);

            for (const record of chunk) {
                const validation = InventarioEquipoSchema.safeParse(record);
                if (!validation.success) {
                    console.warn("Skipping invalid record for import:", validation.error);
                    skippedCount++;
                    continue;
                }

                const payload = { ...validation.data };

                const serial = payload.serial?.trim();
                const placa = payload.placa?.trim();
                
                let docId = '';
                if (placa) { // Prioritize placa for the document ID
                    docId = placa.replace(/[^a-zA-Z0-9-_]/g, '').trim();
                } else if (serial) {
                    docId = serial.replace(/[^a-zA-Z0-9-_]/g, '').trim();
                }
                
                if (!docId) {
                    console.warn("Skipping record without 'serial' or 'placa' for ID:", payload);
                    skippedCount++;
                    continue;
                }
                
                const dataToSave = {
                    ...payload,
                    fechaCompra: (payload.fechaCompra && !isNaN(new Date(payload.fechaCompra).getTime())) ? Timestamp.fromDate(new Date(payload.fechaCompra)) : null,
                    fechaGarantia: (payload.fechaGarantia && !isNaN(new Date(payload.fechaGarantia).getTime())) ? Timestamp.fromDate(new Date(payload.fechaGarantia)) : null,
                    updatedAt: Timestamp.now(),
                };
                
                const docRef = doc(inventarioCollection, docId);
                batch.set(docRef, dataToSave, { merge: true });
                processedCount++;
            }
            await batch.commit();
        }

        return { success: true, updatedCount: processedCount, skippedCount };

    } catch (error: any) {
        console.error("Error importing inventory data:", error);
        return { success: false, error: error.message };
    }
}

export async function getProductsForInventoryAdmin(): Promise<(InventarioEquipoData & { id: string })[]> {
  try {
    const productsCollection = collection(db, 'products');
    const q = query(productsCollection, orderBy('nombre', 'asc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
      } as InventarioEquipoData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching products for admin: ", error);
    return [];
  }
}

export async function findInventarioById(id: string): Promise<(InventarioEquipoData & { id: string }) | null> {
    if (!id) return null;
    try {
        const docRef = doc(db, 'inventario', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            const data = docSnap.data();
            return {
                id: docSnap.id,
                ...data,
                 fechaCompra: toISOStringOrNull(data.fechaCompra),
                fechaGarantia: toISOStringOrNull(data.fechaGarantia),
                ultimoLogin: toISOStringOrNull(data.ultimoLogin),
                ultimoArranque: toISOStringOrNull(data.ultimoArranque),
                ultimoEscaneo: toISOStringOrNull(data.ultimoEscaneo),
                fechaInstalacion: toISOStringOrNull(data.fechaInstalacion),
            } as InventarioEquipoData & { id: string };
        }
        return null;
    } catch (error) {
        console.error("Error fetching inventory item by ID:", error);
        return null;
    }
}

export async function findInventarioBySerial(serial: string): Promise<(InventarioEquipoData & { id: string }) | null> {
    if (!serial || serial.trim() === '') {
        return null;
    }
    try {
        const inventarioCollection = collection(db, 'inventario');
        const q = query(inventarioCollection, where('serial', '==', serial.trim()));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            return null;
        }

        const docSnap = querySnapshot.docs[0];
        const data = docSnap.data();
        return {
            id: docSnap.id,
            ...data,
            fechaCompra: toISOStringOrNull(data.fechaCompra),
            fechaGarantia: toISOStringOrNull(data.fechaGarantia),
            ultimoLogin: toISOStringOrNull(data.ultimoLogin),
            ultimoArranque: toISOStringOrNull(data.ultimoArranque),
            ultimoEscaneo: toISOStringOrNull(data.ultimoEscaneo),
            fechaInstalacion: toISOStringOrNull(data.fechaInstalacion),
        } as InventarioEquipoData & { id: string };

    } catch (error) {
        console.error("Error finding inventory by serial:", error);
        return null;
    }
}

export async function getInventarioEquipos(): Promise<(InventarioEquipoData & { id: string })[]> {
  try {
    const collectionRef = collection(db, 'inventario');
    const q = query(collectionRef); // Removed orderBy to prevent indexing issues
    const querySnapshot = await getDocs(q);
    const products = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: toISOStringOrNull(data.createdAt),
        fechaCompra: toISOStringOrNull(data.fechaCompra),
        fechaGarantia: toISOStringOrNull(data.fechaGarantia),
        ultimoLogin: toISOStringOrNull(data.ultimoLogin),
        ultimoArranque: toISOStringOrNull(data.ultimoArranque),
        ultimoEscaneo: toISOStringOrNull(data.ultimoEscaneo),
        fechaInstalacion: toISOStringOrNull(data.fechaInstalacion),
      } as InventarioEquipoData & { id: string };
    });
    
    // Sort on the client-side (well, server-side in this action)
    products.sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
    });

    return products;
  } catch (error) {
    console.error("Error fetching inventory items: ", error);
    return [];
  }
}

export async function getInventarioEquiposByCedula(cedula: string): Promise<(InventarioEquipoData & { id: string })[]> {
    if (!cedula) return [];
    try {
        const q = query(collection(db, 'inventario'), where('cedula', '==', cedula.trim()));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
            } as InventarioEquipoData & { id: string };
        });
    } catch (error) {
        console.error("Error fetching inventory by cedula:", error);
        return [];
    }
}

export async function importStockMovements(movements: Omit<StockMovementData, 'id' | 'date'>[]): Promise<{ success: boolean; error?: string, count?: number }> {
    const batch = writeBatch(db);
    
    for (const movement of movements) {
        const productRef = doc(db, 'inventario', movement.productId);
        const productSnap = await getDoc(productRef);

        if (!productSnap.exists()) {
            console.warn(`Product with ID ${movement.productId} not found. Skipping movement.`);
            continue;
        }

        const currentStock = productSnap.data().stock || 0;
        const newStock = movement.type === 'in' ? currentStock + movement.quantity : currentStock - movement.quantity;
        
        batch.update(productRef, { stock: newStock });

        const movementRef = doc(collection(db, 'stockMovements'));
        batch.set(movementRef, {
            ...movement,
            date: Timestamp.now(),
        });
    }

    try {
        await batch.commit();
        return { success: true, count: movements.length };
    } catch (error: any) {
        console.error("Error importing stock movements:", error);
        return { success: false, error: error.message };
    }
}

export async function getInventarioHistory(equipoId: string): Promise<any[]> {
    if (!equipoId) return [];
    try {
        const historyCollection = collection(db, 'historial');
        const q = query(historyCollection, where('id_activo', '==', equipoId), orderBy('fecha', 'desc'));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                fecha: toISOStringOrNull(data.fecha),
            };
        });
    } catch (error) {
        console.error(`Error fetching history for item ${equipoId}:`, error);
        return [];
    }
}

export async function findChildrenByParentId(parentId: string): Promise<(InventarioEquipoData & { id: string })[]> {
    if (!parentId) return [];
    try {
        const q = query(collection(db, 'inventario'), where('padreId', '==', parentId));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                createdAt: toISOStringOrNull(data.createdAt),
                fechaCompra: toISOStringOrNull(data.fechaCompra),
                fechaGarantia: toISOStringOrNull(data.fechaGarantia),
            } as InventarioEquipoData & { id: string };
        });
    } catch (error) {
        console.error("Error fetching children by parent ID:", error);
        return [];
    }
}
