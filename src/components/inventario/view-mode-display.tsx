
"use client";

import React, { useState, useEffect } from 'react';
import type { InventarioEquipoData, ActaData, DispositivoAdicionalData, MantenimientoProgramadoData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format, differenceInDays, isValid } from 'date-fns';
import { Laptop, Monitor, Printer, Scan, Cpu, Server, Package, User, MapPin, Building, Calendar, ShieldCheck, Info, MemoryStick, History, Eye, QrCode, X, Bot, Loader2, FileText, Pencil, Mail, Copy, Check, HeartPulse, Barcode as BarcodeIcon, HardDrive, RotateCw, Plus, Mouse, Keyboard } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { findActas, saveActa } from '@/lib/actions/actas';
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
import { generarEtiquetaQR } from '@/lib/app-global';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';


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
    if (lowerType.includes('monitor')) return Monitor;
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

    const [isPeripheralDialogOpen, setIsPeripheralDialogOpen] = useState(false);
    const [editingPeripheral, setEditingPeripheral] = useState<{ tipo: string; data: DispositivoAdicionalData | null } | null>(null);

    const handleManagePeripheral = (tipo: string, dispositivo: DispositivoAdicionalData | null) => {
        setEditingPeripheral({ tipo, data: dispositivo });
        setIsPeripheralDialogOpen(true);
    };

    const handleSavePeripheral = async (peripheralData: Partial<DispositivoAdicionalData> & { tipo: string }) => {
        if (!item.id) return;
        const currentPeripherals = item.dispositivosAdicionales || [];
        let updatedPeripherals;
        
        const isRemoving = !peripheralData.serial && !peripheralData.placa;
        const existingIndex = currentPeripherals.findIndex(p => p.tipo?.toUpperCase() === peripheralData.tipo.toUpperCase());

        if (isRemoving) {
            updatedPeripherals = currentPeripherals.filter(p => p.tipo?.toUpperCase() !== peripheralData.tipo.toUpperCase());
        } else if (existingIndex > -1) {
            updatedPeripherals = [...currentPeripherals];
            updatedPeripherals[existingIndex] = { ...updatedPeripherals[existingIndex], ...peripheralData };
        } else {
            updatedPeripherals = [...currentPeripherals, peripheralData as DispositivoAdicionalData];
        }

        const result = await updateInventarioEquipo(item.id, { dispositivosAdicionales: updatedPeripherals });

        if (result.success) {
            toast({ title: "Periféricos actualizados." });
            onSuccess();
        } else {
            toast({ title: "Error", description: result.error, variant: "destructive" });
        }
        setIsPeripheralDialogOpen(false);
    };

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
    
    const dato = (valor: any) => valor ? String(valor) : '<span class="text-gray-400 italic">---</span>';
    
    const placa = item.placa || item.activoFijo || '';
    
    let estadoReal = item.estado;
    if (!estadoReal || estadoReal === 'NO DEFINIDO') {
        estadoReal = item.usuarioAsignado && item.usuarioAsignado !== 'sin_asignar' ? 'ASIGNADO' : 'EN BODEGA';
    }
    const colorEstado = (estadoReal === 'ASIGNADO' || estadoReal === 'OPERATIVO' || estadoReal === 'Activo') ? '#4caf50' : '#ff9800';

    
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
            onSuccess();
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
        <div className="h-full flex flex-col bg-background">
            <div className="modal-header-pro">
                <Badge style={{ borderColor: colorEstado, backgroundColor: `${colorEstado}20`, color: colorEstado }} className="badge-estado-lg">
                    <span style={{width:'8px', height:'8px', background:colorEstado, borderRadius:'50%', display:'inline-block', marginRight:'5px'}}></span>
                    {estadoReal}
                </Badge>
                <h2 className="modal-title-main">{item.nombreEquipo || item.nombre}</h2>
                <p className="modal-subtitle">PLACA: {placa} | S/N: {item.serial || 'N/A'}</p>
            </div>

            <ScrollArea className="flex-grow">
                <Tabs defaultValue="details" value={view} onValueChange={(v) => setView(v as any)} className="p-6">
                    <TabsList className="mb-4">
                        <TabsTrigger value="details">Detalles</TabsTrigger>
                        <TabsTrigger value="history" onClick={handleViewHistory}>Historial</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="details" className="m-0">
                       <div className="space-y-6">
                            <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border-l-4 border-primary">
                                <p className="text-xs font-bold text-muted-foreground uppercase">Usuario Responsable</p>
                                <p className="text-lg font-bold text-foreground mt-1">{dato(item.usuarioAsignado)}</p>
                                <div className="text-xs text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 mt-1">
                                    <span className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5"/> {dato(item.email)}</span>
                                    <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5"/> {dato(item.ubicacion)}</span>
                                    <span className="flex items-center gap-1.5">🆔 C.C. {dato(item.cedula)}</span>
                                </div>
                            </div>
                    
                            <h4 className="font-semibold text-primary border-b pb-2 mb-4">⚙️ Ficha Técnica Detallada</h4>
                            
                             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
                                    <SpecInfo label="Dominio" value={'---'} />
                                    <SpecInfo label="AnyDesk" value={'---'} />
                                </SpecCard>
                                
                                <SpecCard title="Auditoría" className="bg-yellow-100/50 border-yellow-200">
                                    <SpecInfo label="Último Login" value={item.ultimoLogin ? dato(format(new Date(item.ultimoLogin), 'PPP', { locale: es })) : '---'} />
                                    <SpecInfo label="Último Arranque" value={item.ultimoArranque ? dato(format(new Date(item.ultimoArranque), 'PPP', { locale: es })) : '---'} />
                                    <SpecInfo label="Último Escaneo" value={item.ultimoEscaneo ? dato(format(new Date(item.ultimoEscaneo), 'PPP', { locale: es })) : '---'} />
                                    <SpecInfo label="Fecha Instalación" value={item.fechaInstalacion ? dato(format(new Date(item.fechaInstalacion), 'PPP', { locale: es })) : '---'} />
                                </SpecCard>
                                
                                <SpecCard title="Seguridad / Móvil" className="bg-blue-100/50 border-blue-200">
                                    <SpecInfo label="IMEI" value={'---'} />
                                    <SpecInfo label="PIN" value={'---'} />
                                    <SpecInfo label="Eq. Asociado" value={'---'} />
                                    <SpecInfo label="Email Asoc." value={'---'} />
                                </SpecCard>

                                <SpecCard title="Administrativo">
                                    <SpecInfo label="F. Compra" value={item.fechaCompra ? dato(format(new Date(item.fechaCompra), 'PPP', { locale: es })) : '---'} />
                                    <SpecInfo label="Garantía" value={'---'} />
                                    <SpecInfo label="Vence" value={item.fechaGarantia ? dato(format(new Date(item.fechaGarantia), 'PPP', { locale: es })) : '---'} />
                                </SpecCard>
                            </div>
                    
                             <div className="bg-amber-50 dark:bg-amber-900/20 p-3 rounded-lg border border-amber-200 dark:border-amber-800/50">
                                <strong className="text-xs font-bold text-amber-800 dark:text-amber-300">📝 OBSERVACIONES</strong>
                                <p className="text-sm mt-1 text-amber-900 dark:text-amber-200">{item.observaciones || "Sin observaciones registradas."}</p>
                            </div>
                    
                             <div>
                                <h4 className="font-semibold text-primary border-b pb-2 mb-4">🖱️ Gestión de Periféricos</h4>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                  {['Monitor', 'Impresora', 'Escaner', 'Teléfono IP', 'Teclado', 'Mouse'].map(tipo => {
                                      const dispositivo = item.dispositivosAdicionales?.find(p => p.tipo?.toUpperCase() === tipo.toUpperCase());
                                      const tieneEquipo = !!dispositivo;
                                      const Icono = getIconForDeviceType(tipo);

                                      return (
                                        <div key={tipo} className={cn("card-periferico", !tieneEquipo && "card-periferico-vacio")}>
                                            <Button 
                                                variant="ghost" 
                                                size="icon" 
                                                className={cn("btn-gestion-periferico", tieneEquipo ? "btn-editar" : "btn-agregar")} 
                                                title={tieneEquipo ? 'Cambiar o Dar de Baja' : 'Asignar Nuevo'} 
                                                onClick={() => handleManagePeripheral(tipo, dispositivo || null)}
                                            >
                                                {tieneEquipo ? <RotateCw className="h-3 w-3" /> : <Plus className="h-4 w-4" />}
                                            </Button>
                                            <div className="text-2xl text-primary/70 mb-1"><Icono/></div>
                                            <div className="font-bold uppercase text-xs text-foreground">{tipo}</div>
                                            <div className="text-xs text-muted-foreground mt-1 text-center">
                                                {tieneEquipo ? (
                                                    <span dangerouslySetInnerHTML={{ __html: `S/N: <b>${dato(dispositivo?.serial)}</b><br>Placa: ${dato(dispositivo?.placa)}`}} />
                                                ) : (
                                                    <span className="italic">No asignado</span>
                                                )}
                                            </div>
                                        </div>
                                      );
                                  })}
                                </div>
                            </div>
                        </div>
                    </TabsContent>
                    
                    <TabsContent value="history">
                      <div>
                        {loadingHistory ? (
                            <div className="flex justify-center p-8"><Loader2 className="h-6 w-6 animate-spin"/></div>
                        ) : (
                            history.length > 0 ? (
                                history.map(evento => (
                                    <TimelineEvent 
                                        key={evento.id}
                                        fecha={evento.fecha}
                                        tipo_evento={evento.tipo_evento}
                                        descripcion={evento.descripcion}
                                    />
                                ))
                            ) : (
                                <p className="text-center text-muted-foreground p-8">No hay movimientos registrados.</p>
                            )
                        )}
                      </div>
                    </TabsContent>
                </Tabs>
            </ScrollArea>
            
            <div className="modal-footer">
                <Button variant="ghost" onClick={onClose}>Cerrar</Button>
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
            
            {editingPeripheral && (
                <PeripheralFormDialog
                    isOpen={isPeripheralDialogOpen}
                    onClose={() => setIsPeripheralDialogOpen(false)}
                    onSave={handleSavePeripheral}
                    peripheralInfo={editingPeripheral}
                />
            )}
        </div>
    );
}

const PeripheralFormDialog = ({ isOpen, onClose, onSave, peripheralInfo }: { isOpen: boolean, onClose: () => void, onSave: (data: Partial<DispositivoAdicionalData> & { tipo: string }) => void, peripheralInfo: { tipo: string; data: DispositivoAdicionalData | null } | null }) => {
    const [serial, setSerial] = useState('');
    const [placa, setPlaca] = useState('');
    const [marca, setMarca] = useState('');
    const [modelo, setModelo] = useState('');

    useEffect(() => {
        if (peripheralInfo?.data) {
            setSerial(peripheralInfo.data.serial || '');
            setPlaca(peripheralInfo.data.placa || '');
            setMarca(peripheralInfo.data.marca || '');
            setModelo(peripheralInfo.data.modelo || '');
        } else {
            setSerial(''); setPlaca(''); setMarca(''); setModelo('');
        }
    }, [peripheralInfo]);

    const handleSave = () => {
        onSave({
            tipo: peripheralInfo!.tipo,
            serial, placa, marca, modelo
        });
    };

    const handleRemove = () => {
        onSave({ tipo: peripheralInfo!.tipo });
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Gestionar {peripheralInfo?.tipo}</DialogTitle>
                    <DialogDescription>Actualiza la información del periférico o desvincúlalo del equipo.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1"><Label>Serial</Label><Input value={serial} onChange={e => setSerial(e.target.value)} /></div>
                        <div className="space-y-1"><Label>Placa</Label><Input value={placa} onChange={e => setPlaca(e.target.value)} /></div>
                    </div>
                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1"><Label>Marca</Label><Input value={marca} onChange={e => setMarca(e.target.value)} /></div>
                        <div className="space-y-1"><Label>Modelo</Label><Input value={modelo} onChange={e => setModelo(e.target.value)} /></div>
                    </div>
                </div>
                <DialogFooter className="justify-between">
                    <Button variant="destructive" onClick={handleRemove}>Dar de Baja</Button>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={onClose}>Cancelar</Button>
                        <Button onClick={handleSave}>Guardar</Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
