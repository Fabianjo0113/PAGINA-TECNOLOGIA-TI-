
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
import { ScrollArea } from './ui/scroll-area';
import { InventarioForm } from '@/components/inventario-form';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import { Skeleton } from './ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { Input } from './ui/input';
import { useRouter } from 'next/navigation';
import { updateInventarioEquipo } from '@/lib/actions/inventory';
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

interface ViewModeDisplayProps {
    item: Partial<InventarioEquipoData & { id: string }>;
    onSuccess: () => void;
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

const InfoRow = ({ label, value, icon: Icon, fullWidth = false, className }: { label: string, value: React.ReactNode, icon?: React.ElementType, fullWidth?: boolean, className?: string }) => (
    <div className={cn("flex flex-col space-y-1", fullWidth && "md:col-span-full", className)}>
        <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
            {Icon && <Icon className="h-3.5 w-3.5" />}
            {label}
        </span>
        <span className="text-sm text-foreground break-words">{value || <span className="italic text-muted-foreground">No especificado</span>}</span>
    </div>
);


const EditableInfoRow = ({
  label,
  value,
  field,
  item,
  onSuccess,
  icon: Icon,
  fullWidth = false,
  className,
  inputType = 'text' | 'select' | 'date' | 'combobox',
  options = []
}: {
  label: string;
  value: React.ReactNode;
  field: keyof InventarioEquipoData;
  item: Partial<InventarioEquipoData & { id: string }>;
  onSuccess: () => void;
  icon?: React.ElementType;
  fullWidth?: boolean;
  className?: string;
  inputType?: 'text' | 'select' | 'date' | 'combobox';
  options?: { label: string; value: string }[];
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [currentValue, setCurrentValue] = useState(item[field] || '');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSave = async () => {
    if (currentValue === item[field]) {
      setIsEditing(false);
      return;
    }
    setIsLoading(true);
    const result = await updateInventarioEquipo(item.id!, { [field]: currentValue } as any);
    setIsLoading(false);
    if (result.success) {
      toast({ title: "Campo actualizado" });
      onSuccess(); // Refresh parent data
      setIsEditing(false);
    } else {
      toast({ title: "Error", description: result.error, variant: 'destructive' });
    }
  };
  
  const renderInput = () => {
    switch (inputType) {
        case 'select':
             return <Select onValueChange={setCurrentValue} defaultValue={currentValue as string}>
                <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                <SelectContent>{options.map(opt => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}</SelectContent>
            </Select>;
        case 'combobox':
            return <Combobox options={options} value={currentValue as string} onChange={setCurrentValue} />;
        case 'date':
            return <DatePicker date={currentValue ? new Date(currentValue) : undefined} setDate={(date) => setCurrentValue(date ? date.toISOString() : '')} />;
        default:
            return <Input value={currentValue as string} onChange={(e) => setCurrentValue(e.target.value)} autoFocus className="h-8" />;
    }
  };
  
  return (
    <div className={cn("group flex flex-col space-y-1 relative", fullWidth && "md:col-span-full", className)}>
        <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
            {Icon && <Icon className="h-3.5 w-3.5" />}
            {label}
        </span>
        {isEditing ? (
            <div className="flex items-center gap-2">
              <div className="flex-1">
                {renderInput()}
              </div>
              <Button size="icon" variant="ghost" className="h-7 w-7 text-green-600" onClick={handleSave} disabled={isLoading}>{isLoading ? <Loader2 className="h-4 w-4 animate-spin"/> : <Check className="h-4 w-4"/>}</Button>
              <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => setIsEditing(false)}><X className="h-4 w-4"/></Button>
            </div>
        ) : (
             <div className="flex items-center justify-between min-h-[2rem]">
                <span className="text-sm text-foreground break-words">{value || <span className="italic text-muted-foreground">No especificado</span>}</span>
                <Button size="icon" variant="ghost" className="h-7 w-7 opacity-0 group-hover:opacity-100" onClick={() => setIsEditing(true)}>
                    <Pencil className="h-4 w-4 text-muted-foreground"/>
                </Button>
            </div>
        )}
    </div>
);
};

const EditableDeviceField = ({ item, deviceIndex, field, label, onSuccess }: {
    item: Partial<InventarioEquipoData & { id: string }>;
    deviceIndex: number;
    field: keyof DispositivoAdicionalData;
    label: string;
    onSuccess: () => void;
}) => {
    const [isEditing, setIsEditing] = useState(false);
    const initialValue = item.dispositivosAdicionales?.[deviceIndex]?.[field] || '';
    const [currentValue, setCurrentValue] = useState(initialValue);
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();

    const handleSave = async () => {
        if (currentValue === initialValue) {
            setIsEditing(false);
            return;
        }
        setIsLoading(true);
        const updatedDispositivos = [...(item.dispositivosAdicionales || [])];
        updatedDispositivos[deviceIndex] = { ...updatedDispositivos[deviceIndex], [field]: currentValue };
        
        const result = await updateInventarioEquipo(item.id!, { dispositivosAdicionales: updatedDispositivos });
        setIsLoading(false);
        
        if (result.success) {
            toast({ title: `Campo de dispositivo actualizado.` });
            onSuccess();
            setIsEditing(false);
        } else {
            toast({ title: "Error", description: result.error, variant: 'destructive' });
        }
    };
    
    return (
        <div className="flex flex-col space-y-1 group relative">
            <span className="text-xs font-semibold text-muted-foreground">{label}</span>
            {isEditing ? (
                 <div className="flex items-center gap-1">
                    <Input value={currentValue as string} onChange={(e) => setCurrentValue(e.target.value)} autoFocus className="h-7 text-xs"/>
                    <Button size="icon" variant="ghost" className="h-6 w-6 text-green-600" onClick={handleSave} disabled={isLoading}>{isLoading ? <Loader2 className="h-3 w-3 animate-spin"/> : <Check className="h-3 w-3"/>}</Button>
                    <Button size="icon" variant="ghost" className="h-6 w-6 text-destructive" onClick={() => setIsEditing(false)}><X className="h-3 w-3"/></Button>
                </div>
            ) : (
                <div className="flex items-center justify-between min-h-[1.75rem]">
                    <span className="text-xs text-foreground break-words">{initialValue || <span className="italic">N/A</span>}</span>
                    <Button size="icon" variant="ghost" className="h-6 w-6 opacity-0 group-hover:opacity-100" onClick={() => setIsEditing(true)}>
                        <Pencil className="h-3 w-3 text-muted-foreground"/>
                    </Button>
                </div>
            )}
        </div>
    );
};



const getStatusClass = (status?: string): string => {
    if (!status) return "status-n_a";
    const s = status.toLowerCase();
    if (s.includes("activo")) return "status-activo";
    if (s.includes("falla") || s.includes("baja")) return "status-falla";
    if (s.includes("reparacion") || s.includes("mantenimiento")) return "status-mantenimiento";
    return "status-n_a";
};

const HealthIndicator = ({ lastScan }: { lastScan: string | Date | undefined }) => {
    const { t } = useLanguage();
    if (!lastScan || !isValid(new Date(lastScan))) {
        return (
            <div className="flex items-center gap-2 font-bold text-gray-500">
                <HeartPulse />
                <span className="text-xs uppercase">{t('no_maintenance_record')}</span>
            </div>
        );
    }
    
    const days = differenceInDays(new Date(), new Date(lastScan));
    let color = "text-green-500";
    let mensaje: React.ReactNode = t('equipment_ok');

    if (days > 180) { 
        color = "text-red-500 animate-pulse"; 
        mensaje = t('urgent_maintenance_required');
    } else if (days > 120) {
        color = "text-yellow-500";
        mensaje = t('upcoming_review');
    }

    return (
        <div className={`flex items-center gap-2 font-bold ${color}`}>
            <HeartPulse />
            <span className="text-xs uppercase">{mensaje}</span>
        </div>
    );
};

export function ViewModeDisplay({ item, onSuccess }: ViewModeDisplayProps) {
    const { t } = useLanguage();
    const router = useRouter();
    const DeviceIcon = getIconForDeviceType(item.tipo);
    const [maintenanceHistory, setMaintenanceHistory] = useState<ActaData[]>([]);
    const [loadingHistory, setLoadingHistory] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [aiAnalysis, setAiAnalysis] = useState<string>('');
    const [loadingAnalysis, setLoadingAnalysis] = useState(true);
    const [solicitudGenerada, setSolicitudGenerada] = useState<{asunto: string; cuerpo: string} | null>(null);
    const [isGeneratingSolicitud, setIsGeneratingSolicitud] = useState(false);
    const { toast } = useToast();
    const [isActaFormOpen, setIsActaFormOpen] = useState(false);
    const [actaInitialData, setActaInitialData] = useState<Partial<ActaData> | null>(null);
    const [isSavingActa, setIsSavingActa] = useState(false);
    const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState(false);
    
    useEffect(() => {
        async function fetchDetails() {
            if (item.serial) {
                setLoadingHistory(true);
                const history = await findActas(item.serial);
                setMaintenanceHistory(history as ActaData[]);
                setLoadingHistory(false);
            }
            
            setLoadingAnalysis(true);
            try {
                const analysis = await analyzeEquipment({
                    nombre: item.nombreEquipo || item.nombre,
                    serial: item.serial,
                    sede: item.ubicacion,
                    area: item.area,
                    usuario: item.usuarioAsignado
                });
                setAiAnalysis(analysis);
            } catch (error) {
                console.error("AI Analysis failed:", error);
                setAiAnalysis(t('ai_analysis_error'));
            } finally {
                setLoadingAnalysis(false);
            }
        }
        if (item) {
            fetchDetails();
        }
    }, [item, t]);

    const redactarSolicitudMantenimiento = async () => {
        setIsGeneratingSolicitud(true);
        try {
            const result = await redactarSolicitudSoporte({
                nombreEquipo: item.nombreEquipo || item.nombre,
                serial: item.serial,
                usuarioAsignado: item.usuarioAsignado,
                ubicacion: item.ubicacion,
                analisisIA: aiAnalysis,
            });
            setSolicitudGenerada(result);
        } catch (error) {
            console.error("Failed to generate support request:", error);
            toast({
                title: "Error",
                description: "No se pudo generar la solicitud de soporte.",
                variant: "destructive",
            });
        } finally {
            setIsGeneratingSolicitud(false);
        }
    };


    const formatDate = (date: any) => {
        if (!date) return null;
        try {
            return format(new Date(date), 'dd/MM/yyyy');
        } catch {
            return "Fecha inválida";
        }
    };
    
    const qrValue = item.id ? `${window.location.origin}/inventario/${item.id}` : 'No ID';

    const handleSuccess = () => {
        setIsEditing(false); 
        onSuccess(); 
    };
    
    const [hasCopiedSubject, setHasCopiedSubject] = useState(false);
    const [hasCopiedBody, setHasCopiedBody] = useState(false);

    const copyToClipboard = (text: string, type: 'subject' | 'body') => {
        navigator.clipboard.writeText(text);
        if(type === 'subject') {
            setHasCopiedSubject(true);
            setTimeout(() => setHasCopiedSubject(false), 2000);
        } else {
            setHasCopiedBody(true);
            setTimeout(() => setHasCopiedBody(false), 2000);
        }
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
        if(result.id) {
            toast({ title: `Acta ${status === 'Borrador' ? 'guardada como borrador' : 'finalizada'}`, description: 'El acta se ha creado exitosamente.' });
            setIsActaFormOpen(false);
            // Optionally refresh history
            if (item.serial) {
                const history = await findActas(item.serial);
                setMaintenanceHistory(history as ActaData[]);
            }
        } else {
            toast({ title: "Error", description: result.error || 'No se pudo guardar el acta.', variant: 'destructive' });
        }
      };

    if (isEditing) {
        return (
            <div className="p-4">
                <InventarioForm initialData={item} onSuccess={handleSuccess} onCancel={() => setIsEditing(false)} />
            </div>
        );
    }
    
    return (
        <div className="flex flex-col h-full bg-background rounded-lg p-6 space-y-6">
            <div className="flex flex-col items-center bg-muted/50 p-6 rounded-xl border-2 border-dashed border-primary/20">
                <div className="text-5xl mb-2 text-primary">
                    <DeviceIcon size={48} />
                </div>
                <h2 className="text-xl font-bold text-foreground">{item.nombreEquipo || item.nombre}</h2>
                <div className={cn("status-badge mt-2", getStatusClass(item.estado))}>
                    {t(item.estado?.toLowerCase() as any) || item.estado}
                </div>
                <div className="mt-2">
                    <HealthIndicator lastScan={item.ultimoEscaneo} />
                </div>
            </div>
            
             <div className="grid grid-cols-3 gap-4">
                <div className="bg-background p-3 border rounded-lg">
                    <p className="text-gray-500 text-xs uppercase">SERIAL</p>
                    <p className="font-semibold font-mono text-primary truncate">{item.serial}</p>
                </div>
                <div className="bg-background p-3 border rounded-lg">
                    <p className="text-gray-500 text-xs uppercase">{t('model')}</p>
                    <p className="font-semibold truncate">{item.modelo}</p>
                </div>
                <div className="bg-background p-3 border rounded-lg">
                    <p className="text-gray-500 text-xs uppercase">{t('site')}</p>
                    <p className="font-semibold truncate">{item.ubicacion}</p>
                </div>
            </div>

            <div className="ai-insight-card p-5">
                <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">✨</span>
                    <span className="text-xs font-bold text-primary uppercase tracking-tighter">{t('ai_analysis')}</span>
                </div>
                 {loadingAnalysis ? (
                    <div className="space-y-2">
                        <div className="h-3 w-full shimmer rounded"></div>
                        <div className="h-3 w-4/5 shimmer rounded"></div>
                    </div>
                ) : (
                     <p className="text-sm text-foreground/90 leading-relaxed typing-text" style={{'--animation-duration': `${Math.max(1, aiAnalysis.length / 50)}s`} as React.CSSProperties}>
                        {aiAnalysis}
                    </p>
                )}
            </div>
             <Accordion type="single" collapsible className="w-full">
                 <AccordionItem value="item-1">
                    <AccordionTrigger>{t('assignment_location')}</AccordionTrigger>
                    <AccordionContent className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4 text-sm pt-4">
                        <EditableInfoRow label={t('assigned_user')} value={item.usuarioAsignado} icon={User} field="usuarioAsignado" item={item} onSuccess={onSuccess} />
                        <EditableInfoRow label={t('id_document')} value={item.cedula} field="cedula" item={item} onSuccess={onSuccess} />
                        <EditableInfoRow label={t('area_dependency')} value={item.area} icon={Building} field="area" item={item} onSuccess={onSuccess} inputType="combobox" options={dependenciaOptions} />
                        <EditableInfoRow label={t('site_municipality')} value={item.ubicacion} icon={MapPin} field="ubicacion" item={item} onSuccess={onSuccess} />
                        <EditableInfoRow label={t('regional')} value={item.regional} icon={MapPin} field="regional" item={item} onSuccess={onSuccess} />
                    </AccordionContent>
                </AccordionItem>
                 <AccordionItem value="item-2">
                    <AccordionTrigger>{t('additional_devices')}</AccordionTrigger>
                    <AccordionContent className="pt-4 space-y-3">
                       {(item.dispositivosAdicionales && item.dispositivosAdicionales.length > 0) ? (
                            item.dispositivosAdicionales.map((device, index) => {
                                const DeviceIcon = getIconForDeviceType(device.tipo);
                                return (
                                    <div key={index} className="p-3 border rounded-md bg-muted/50">
                                        <div className="flex items-center gap-2 font-semibold mb-2 text-sm">
                                            <DeviceIcon className="h-4 w-4 text-primary" />
                                            <span>{t(device.tipo as any) || device.tipo || 'Dispositivo'}</span>
                                        </div>
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-2">
                                            <EditableDeviceField item={item} deviceIndex={index} field="marca" label={t('brand')} onSuccess={onSuccess} />
                                            <EditableDeviceField item={item} deviceIndex={index} field="modelo" label={t('model')} onSuccess={onSuccess} />
                                            <EditableDeviceField item={item} deviceIndex={index} field="serial" label={t('serial')} onSuccess={onSuccess} />
                                            <EditableDeviceField item={item} deviceIndex={index} field="placa" label={t('plate')} onSuccess={onSuccess} />
                                        </div>
                                    </div>
                                )
                            })
                        ) : <p className="text-sm text-muted-foreground p-4 text-center">{t('no_additional_devices')}</p>}
                    </AccordionContent>
                 </AccordionItem>
                 <AccordionItem value="item-3">
                    <AccordionTrigger>{t('specs_dates')}</AccordionTrigger>
                     <AccordionContent className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4 text-sm pt-4">
                        <EditableInfoRow label={t('operating_system')} value={item.sistemaOperativo} field="sistemaOperativo" item={item} onSuccess={onSuccess} inputType="select" options={[]} />
                        <EditableInfoRow label={t('processor')} value={item.processorType} icon={Cpu} field="processorType" item={item} onSuccess={onSuccess} inputType="select" options={[]} />
                        <EditableInfoRow label={t('ram_memory')} value={item.memoria} icon={MemoryStick} field="memoria" item={item} onSuccess={onSuccess} inputType="select" options={[]} />
                        <EditableInfoRow label={t('ip_address')} value={item.ip} field="ip" item={item} onSuccess={onSuccess} />
                        <EditableInfoRow label={t('purchase_date')} value={formatDate(item.fechaCompra)} icon={Calendar} field="fechaCompra" item={item} onSuccess={onSuccess} inputType="date" />
                        <EditableInfoRow label={t('warranty_expiration')} value={formatDate(item.fechaGarantia)} icon={ShieldCheck} field="fechaGarantia" item={item} onSuccess={onSuccess} inputType="date" />
                        <EditableInfoRow label={t('observations')} value={item.observaciones} icon={Info} fullWidth field="observaciones" item={item} onSuccess={onSuccess} />
                        <EditableInfoRow label={t('internal_notes')} value={item.notas} fullWidth field="notas" item={item} onSuccess={onSuccess} />
                    </AccordionContent>
                 </AccordionItem>
                 <AccordionItem value="item-4">
                    <AccordionTrigger>{t('maintenance_history')}</AccordionTrigger>
                    <AccordionContent className="pt-2">
                        {loadingHistory ? (
                            <p>{t('loading_history')}</p>
                        ) : maintenanceHistory.length > 0 ? (
                            <Table>
                                <TableHeader><TableRow><TableHead>{t('record')}</TableHead><TableHead>{t('date')}</TableHead><TableHead>{t('technician')}</TableHead><TableHead className="text-right">{t('action')}</TableHead></TableRow></TableHeader>
                                <TableBody>
                                    {maintenanceHistory.map(acta => (
                                        <TableRow key={acta.id}><TableCell>{acta.consecutivo}</TableCell><TableCell>{acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento), 'dd/MM/yyyy', { locale: es }) : 'N/A'}</TableCell><TableCell>{acta.firmaEntregaNombre}</TableCell><TableCell className="text-right"><Button variant="ghost" size="icon" asChild><Link href={`/actas/${acta.id}`}><Eye className="h-4 w-4"/></Link></Button></TableCell></TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        ) : (
                            <p className="text-sm text-muted-foreground p-4 text-center">{t('no_maintenance_history')}</p>
                        )}
                    </AccordionContent>
                 </AccordionItem>
            </Accordion>
            
            <div className="flex flex-col space-y-2 mt-4">
                <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="outline"><QrCode className="mr-2 h-4 w-4"/>{t('generate_label')}</Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader><DialogTitle>{t('equipment_label')}</DialogTitle></DialogHeader>
                        <div className="p-4 border border-dashed flex flex-col items-center gap-4 printable-label" id={`label-${item.id}`}>
                            <h3 className="font-bold text-center">{item.nombreEquipo}</h3>
                            <div className="flex items-center gap-4">
                               <QRCode value={qrValue} size={100} level="M" />
                               <div className="text-center">
                                   <p className="text-xs font-semibold">{t('user')}</p>
                                   <p className="text-xs break-all">{item.usuarioAsignado}</p>
                                   <p className="text-xs font-semibold mt-1">{t('location')}</p>
                                   <p className="text-xs">{item.ubicacion}</p>
                               </div>
                            </div>
                             {item.serial && <Barcode value={item.serial} height={40} fontSize={12} />}
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => window.print()}>Imprimir</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
                <Dialog open={isScheduleDialogOpen} onOpenChange={setIsScheduleDialogOpen}>
                    <DialogTrigger asChild>
                         <Button variant="outline"><Calendar className="mr-2 h-4 w-4"/>Agendar Tarea/Visita</Button>
                    </DialogTrigger>
                    <ScheduleTaskDialog item={item} onClose={() => setIsScheduleDialogOpen(false)} />
                </Dialog>
                <Button onClick={() => setIsEditing(true)}>
                    <Pencil className="mr-2 h-4 w-4" />
                    {t('edit_equipment')}
                </Button>
                 <Dialog open={isActaFormOpen} onOpenChange={setIsActaFormOpen}>
                    <DialogTrigger asChild>
                        <Button onClick={handleCreateActaClick}>
                            <FileText className="mr-2 h-4 w-4" />
                            {t('generate_maintenance_record')}
                        </Button>
                    </DialogTrigger>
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
                
                 <Dialog open={!!solicitudGenerada} onOpenChange={() => setSolicitudGenerada(null)}>
                    <DialogTrigger asChild>
                        <Button onClick={redactarSolicitudMantenimiento} variant="outline" className="border-primary text-primary hover:bg-primary/10 hover:text-primary" disabled={isGeneratingSolicitud}>
                            {isGeneratingSolicitud ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Mail className="mr-2 h-4 w-4"/>}
                            {isGeneratingSolicitud ? t('drafting') : t('draft_support_request')}
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl">
                        <DialogHeader>
                            <DialogTitle>{t('support_request_draft')}</DialogTitle>
                            <DialogDescription>{t('copy_content_or_open')}</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="space-y-1">
                                <Label htmlFor="email-subject">{t('subject')}</Label>
                                <div className="flex items-center gap-2">
                                    <Input id="email-subject" value={solicitudGenerada?.asunto} readOnly/>
                                    <Button size="sm" variant="ghost" onClick={() => copyToClipboard(solicitudGenerada?.asunto || '', 'subject')}>
                                        {hasCopiedSubject ? <Check className="h-4 w-4"/> : <Copy className="h-4 w-4"/>}
                                    </Button>
                                </div>
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="email-body">{t('body')}</Label>
                                <div className="flex items-start gap-2">
                                    <Textarea id="email-body" value={solicitudGenerada?.cuerpo} readOnly rows={8}/>
                                     <Button size="sm" variant="ghost" onClick={()={() => copyToClipboard(solicitudGenerada?.cuerpo || '', 'body')}>
                                        {hasCopiedBody ? <Check className="h-4 w-4"/> : <Copy className="h-4 w-4"/>}
                                    </Button>
                                </div>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" asChild>
                                <a href={`mailto:?subject=${encodeURIComponent(solicitudGenerada?.asunto || '')}&body=${encodeURIComponent(solicitudGenerada?.cuerpo || '')}`} target="_blank">
                                    {t('open_in_mail_client')}
                                </a>
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        </div>
    );
}

const ScheduleTaskDialog = ({ item, onClose }: { item: Partial<InventarioEquipoData & { id: string }>, onClose: () => void }) => {
    const { toast } = useToast();
    const [isSaving, setIsSaving] = useState(false);
    const form = useForm({
      resolver: zodResolver(MantenimientoProgramadoObjectSchema.omit({id: true, createdAt: true})),
      defaultValues: {
        title: `Revisión: ${item.nombreEquipo || item.nombre}`,
        municipio: item.ubicacion || '',
        equipmentIds: [item.id!],
        startDate: new Date(),
        endDate: new Date(),
        status: 'Pendiente',
        observaciones: `Agendado desde el detalle del equipo con serial ${item.serial}.`
      }
    });
  
    const handleSave = async (data: any) => {
      setIsSaving(true);
      const result = await saveMaintenanceVisit(data);
      if (result.id) {
        toast({ title: 'Tarea Agendada', description: 'La visita ha sido añadida al planeador.' });
        onClose();
      } else {
        toast({ title: 'Error', description: result.error || 'No se pudo agendar la tarea.', variant: 'destructive' });
      }
      setIsSaving(false);
    };
  
    return (
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Agendar Tarea para {item.nombreEquipo}</DialogTitle>
          <DialogDescription>
            Programa una nueva visita de mantenimiento o revisión para este equipo.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSave)} className="space-y-4 py-4">
                <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Título de la Tarea</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />
                 <div className="grid grid-cols-2 gap-4">
                    <FormField
                        control={form.control}
                        name="startDate"
                        render={({ field }) => (<FormItem><FormLabel>Fecha Inicio</FormLabel><DatePicker date={field.value} setDate={field.onChange} /></FormItem>)}
                    />
                     <FormField
                        control={form.control}
                        name="endDate"
                        render={({ field }) => (<FormItem><FormLabel>Fecha Fin</FormLabel><DatePicker date={field.value} setDate={field.onChange} /></FormItem>)}
                    />
                 </div>
                 <FormField
                    control={form.control}
                    name="observaciones"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Observaciones</FormLabel>
                        <FormControl><Textarea {...field} /></FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />
                 <DialogFooter>
                    <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
                    <Button type="submit" disabled={isSaving}>
                        {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                        Agendar
                    </Button>
                </DialogFooter>
            </form>
        </Form>
      </DialogContent>
    );
  };
  
