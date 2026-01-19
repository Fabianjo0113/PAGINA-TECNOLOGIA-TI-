
"use client";

import React, { useState, useEffect } from 'react';
import type { InventarioEquipoData, ActaData, DispositivoAdicionalData, MantenimientoProgramadoData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format, differenceInDays, isValid } from 'date-fns';
import { Laptop, Monitor, Printer, Scan, Cpu, Server, Package, User, MapPin, Building, Calendar, ShieldCheck, Info, MemoryStick, History, Eye, QrCode, X, Bot, Loader2, FileText, Pencil, Mail, Copy, Check, HeartPulse, Barcode as BarcodeIcon, HardDrive, RotateCw, Plus, Keyboard, Mouse } from 'lucide-react';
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
                    
                            <h4 className="font-semibold text-primary border-b pb-2">⚙️ Ficha Técnica Detallada</h4>
                            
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
};
```
  </change>
  <change>
    <file>src/app/globals.css</file>
    <content><![CDATA[@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    /* COLORES CORPORATIVOS MUTUALSER */
    --azul-mutualser: #004b8d;
    --azul-oscuro: #003366;
    --rojo-alerta: #ff0000;
    --sombra-suave: 0 10px 30px rgba(0, 75, 141, 0.15);
    
    /* Variables de Estado (Contenido) */
    --bg-workspace: #f1f5f9;
    --card-bg: #ffffff;
    --text-color: #1e293b;
    --sidebar-background: hsl(var(--primary));

    --background: 220 20% 97%; /* Light gray */
    --foreground: 224 71% 4%; /* Dark Blue */

    --card: 255 100% 100%;
    --card-foreground: 224 71% 4%;

    --popover: 255 100% 100%;
    --popover-foreground: 224 71% 4%;

    --primary: 214 98% 47%; /* #0274ED */
    --primary-foreground: 210 40% 98%;

    --secondary: 215 28% 95%;
    --secondary-foreground: 224 71% 12%;

    --muted: 220 20% 97%;
    --muted-foreground: 224 71% 25%;

    --accent: 215 28% 90%;
    --accent-foreground: 224 71% 12%;

    --destructive: 0 84% 60%;
    --destructive-foreground: 0 0% 100%;

    --border: 220 13% 91%;
    --input: 220 13% 91%;
    --ring: 214 98% 47%;
    --radius: 0.8rem; /* Aumentado para bordes más redondos */

    /* Custom Variables */
    --sidebar-foreground: rgba(255, 255, 255, 0.8);
    --sidebar-accent: rgba(255, 255, 255, 0.1);
    --sidebar-accent-foreground: #ffffff;
    --chart-1: 221 83% 53%;
    --chart-2: 0 72% 51%;
    --chart-3: 46 92% 55%;
    --chart-4: 142 71% 45%;
    --chart-5: 270 90% 65%;

     /* New Viaticos Styles */
    --mutual-blue: #004b8d;
    --mutual-blue-dark: #003366;
    --mutual-blue-action: #004b8d;
    --success-vibrant: #059669;
    --bg-subtle: #f1f5f9;
  }

  .dark {
    /* COLORES MODO OSCURO (CONTENIDO) */
    --dark-bg: #0a0e14;          /* Fondo modo oscuro (Deep Ocean) */
    --dark-card: #1e293b;        /* Tarjeta modo oscuro */
    --dark-text: #f1f5f9;        /* Texto en modo oscuro */
    
    --bg-workspace: var(--dark-bg);
    --card-bg: var(--dark-card);
    --text-color: var(--dark-text);
    --sidebar-background: #003366; /* GitHub Dark */

    /* Reasignación de variables de tema */
    --background: 222.2 84% 4.9%;
    --foreground: 210 40% 98%;

    --card: var(--dark-card);
    --card-foreground: var(--dark-text);

    --popover: 222.2 84% 4.9%;
    --popover-foreground: 210 40% 98%;

    --primary: 217.2 91.2% 59.8%;
    --primary-foreground: 210 40% 98%;

    --secondary: 217.2 32.6% 17.5%;
    --secondary-foreground: 210 40% 98%;

    --muted: var(--dark-card);
    --muted-foreground: 215 20.2% 65.1%;

    --accent: 217.2 32.6% 17.5%;
    --accent-foreground: 210 40% 98%;

    --destructive: 0 62.8% 30.6%;
    --destructive-foreground: 210 40% 98%;

    --border: #334155;
    --input: #334155;
    --ring: 217.2 91.2% 59.8%;

    --sidebar-foreground: rgba(255, 255, 255, 0.7);
    --sidebar-accent: rgba(255, 255, 0.1);
    --sidebar-accent-foreground: #ffffff;
  }
}

@layer base {
  * {
    @apply border-border;
  }
  html {
    font-size: 14px;
  }
  body {
    @apply bg-background text-foreground;
    background-color: var(--bg-workspace);
    margin: 0;
    font-family: 'Inter', sans-serif;
    overflow-x: hidden;
  }
  table {
    min-width: 800px;
    border-collapse: collapse; 
  }

  td, th {
      white-space: nowrap;
      padding: 12px 15px;
  }
}

@layer components {
    .modal-overlay {
        @apply fixed inset-0 bg-black/10 z-[1000] flex justify-center items-center;
    }

    .modal-card {
        @apply w-full max-w-3xl bg-card rounded-2xl shadow-2xl flex flex-col max-h-[90vh] border;
    }
    .modal-body {
        @apply flex-1 overflow-y-auto p-6;
    }

    .modal-footer {
        @apply bg-muted/50 border-t p-4 flex justify-end gap-2;
    }

    .dropdown-menu, .select-dropdown {
        z-index: 9999 !important; /* Para que el menú de RAM se vea */
    }

    @keyframes popIn { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

    .area-trabajo-horizontal {
        display: flex;
        flex-direction: row;
        width: 100%;
        height: calc(100vh - 4rem); /* Altura total menos la barra superior */
        overflow: hidden;
    }
    .sidebar-container {
        width: 260px; /* Ancho fijo para el menú lateral */
        flex-shrink: 0; /* Evita que el menú se encoja */
        height: 100%;
        overflow-y: auto;
    }
    .contenido-pagina {
        flex: 1; /* Ocupa todo el espacio restante */
        overflow-y: auto; /* Habilita el scroll SOLO en esta área */
    }

    .card-standard {
        @apply bg-white rounded-2xl relative transition-all duration-300 border border-gray-100 cursor-pointer;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05);
    }
    .card-standard:hover {
        transform: translateY(-5px);
        box-shadow: 0 10px 25px rgba(0, 75, 141, 0.1);
        border-color: hsl(var(--primary) / 0.5);
    }
    
    .card-status-bar {
        @apply absolute top-0 left-0 right-0 h-1.5 rounded-t-2xl;
    }
    
    .card-body-standard {
        @apply p-4;
    }
    
    .card-info-user {
        @apply flex items-center gap-3;
    }
    
    .card-user-name {
        @apply font-bold text-sm text-gray-800 line-clamp-1;
    }
    .card-user-role {
        @apply text-xs text-gray-500 line-clamp-1;
    }
    
    .card-info-route {
        @apply mt-3 space-y-1;
    }
    
    .card-route-path {
        @apply text-sm font-semibold text-gray-700 line-clamp-1;
    }
    
    .card-route-date {
        @apply text-xs text-gray-500 flex items-center gap-1;
    }
    
    .card-info-total {
        @apply mt-3 text-center border-t border-dashed pt-3;
    }
    .card-total-label {
        @apply text-[10px] uppercase font-bold text-gray-400;
    }
    .card-total-amount {
        @apply text-lg font-extrabold text-primary;
    }

    .card-status-badge {
        @apply text-center text-xs font-bold mt-3 py-1.5 px-3 rounded-lg w-full;
    }
    
    .status-activo, .status-approved, .status-paid, .status-recibido, .badge-disponible {
        background-color: #e8f5e9; color: #388e3c;
    }
    .status-falla, .status-rejected, .status-vencido, .badge-falla {
        background-color: #fbe9e7; color: #d32f2f;
    }
    .status-mantenimiento, .status-reparacion, .status-pending, .status-proximo, .badge-warning {
        background-color: #fff8e1; color: #f57c00;
    }
     .status-scheduled, .badge-info {
        background-color: #e3f2fd; color: #1e88e5;
    }

    .shimmer {
        animation: shimmer 1.5s infinite linear;
        background: linear-gradient(90deg, transparent 25%, rgba(255,255,255,0.5) 50%, transparent 75%);
        background-size: 200% 100%;
    }
    .typing-text {
        animation: typing 1s steps(40, end);
        overflow: hidden;
        white-space: pre-wrap; 
        border-right: .15em solid orange;
        width: 100%;
        animation-duration: var(--animation-duration, 2s);
    }
    
    @keyframes typing { from { width: 0 } to { width: 100% } }
    @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

    .viaticos-form-container, .main-wrapper {
        @apply w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6 bg-white rounded-2xl shadow-lg;
    }
    .stepper { @apply flex items-center justify-center gap-2 mb-6 text-xs text-center; }
    .step { @apply flex flex-col items-center gap-1 text-gray-400; }
    .step-circle { @apply w-6 h-6 rounded-full flex items-center justify-center border-2 border-gray-300; }
    .step.active .step-circle { @apply bg-primary text-white border-primary; }
    .step.done .step-circle { @apply bg-green-500 text-white border-green-500; }
    .data-header { @apply grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-muted/50 rounded-lg border; }
    .data-item { @apply flex flex-col; }
    .data-item label { @apply text-xs font-semibold text-muted-foreground uppercase; }
    .data-item span { @apply text-sm font-medium text-foreground truncate; }
    .fila-configuracion { @apply grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end; }
    .grupo-input { @apply flex flex-col gap-1 w-full; }
    .grupo-input label { @apply text-xs font-semibold text-gray-600; }
    .input-wrapper { @apply w-full; }
    .input-redondo { @apply h-11 w-full rounded-xl border border-input bg-background px-4 py-2 text-sm; }
    .seccion-beneficios-pro { @apply mt-4 p-4 border rounded-2xl bg-slate-50; }
    .titulo-seccion { @apply text-sm font-bold text-slate-700 mb-4; }
    .grid-beneficios { @apply grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3; }
    .tarjeta-selector { @apply relative block cursor-pointer; }
    .tarjeta-selector input { @apply absolute opacity-0 w-0 h-0; }
    .contenido-tarjeta { @apply p-4 border-2 border-gray-200 rounded-2xl text-center transition-all duration-200 bg-white; }
    .icono-flotante { @apply text-3xl mb-1; }
    .titulo-tarjeta { @apply text-xs font-bold text-gray-700; }
    .check-estado { @apply absolute top-2 right-2 w-5 h-5 bg-gray-200 text-white rounded-full flex items-center justify-center text-xs transition-all duration-200; }
    .tarjeta-selector input:checked ~ .contenido-tarjeta { @apply border-primary ring-2 ring-primary/50 shadow-lg; }
    .tarjeta-selector input:checked ~ .contenido-tarjeta .check-estado { @apply bg-primary; }
    .footer-nav { @apply flex justify-between items-center mt-8; }
    .btn-back { @apply inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-semibold ring-offset-background transition-colors duration-300 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-secondary text-secondary-foreground hover:bg-secondary/80 h-11 px-6; }
    .btn-next, .btn-submit { @apply inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-semibold ring-offset-background transition-colors duration-300 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-11 px-6; }
    .itinerary-container { @apply mt-6 space-y-4; }
    .itinerary-table { @apply w-full border-collapse text-xs; }
    .itinerary-table th, .itinerary-table td { @apply border p-2 text-left; }
    .itinerary-table th { @apply bg-muted font-semibold; }
    .itinerary-table .total-col { @apply font-bold; }
    .btn-add-escala, .btn-template { @apply inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-semibold ring-offset-background transition-colors duration-300 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-secondary text-secondary-foreground hover:bg-secondary/80 h-9 px-4; }
    .total-section { @apply flex justify-end mt-4; }
    .total-box { @apply bg-blue-50 p-4 rounded-lg border border-blue-200 text-right w-full max-w-sm; }
    .total-box small { @apply text-blue-800 font-bold uppercase; }
    .total-box h2 { @apply text-3xl font-extrabold text-blue-900; }
    .total-box .letras { @apply text-xs text-blue-700; }
    .section-title { @apply text-lg font-bold text-primary mb-4 pb-2 border-b-2 border-primary/20; }
    .firma-container { @apply max-w-3xl mx-auto p-6 bg-slate-50 rounded-2xl border; }
    .instrucciones { @apply text-sm text-center text-slate-600 mb-4; }
    .canvas-wrapper { @apply border-2 border-dashed rounded-xl p-2; }

    .card-importacion {
        @apply bg-card rounded-2xl shadow-md max-w-2xl mx-auto my-5 overflow-hidden border;
    }
    .card-header-import {
        @apply bg-muted/50 p-4 border-b;
    }
    .card-body-upload {
        @apply p-6 text-center;
    }
    .input-file-oculto {
        @apply hidden;
    }
    
    .grid-resultados, #tu_contenedor_grid_o_tabla {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); 
      gap: 20px;
      padding-bottom: 50px; /* Espacio para hacer scroll hasta el final */
    }

    .table-responsive {
        width: 100%;
        overflow-x: auto; /* Habilita scroll horizontal SOLO en la tabla */
        -webkit-overflow-scrolling: touch; /* Suavidad en móviles */
        margin-bottom: 20px;
        border-radius: 8px;
        border: 1px solid #eee;
    }
    .modal-header-pro {
        @apply p-6 border-b bg-muted/30 relative;
    }
    .modal-title-main {
        @apply text-2xl font-bold text-foreground;
    }
    .modal-subtitle {
        @apply text-sm text-muted-foreground;
    }
    .badge-estado-lg {
        @apply absolute top-6 right-6 px-3 py-1 text-xs font-bold rounded-full border-2;
    }
    .user-card-pro {
        @apply flex items-center gap-4 p-4 bg-muted/50 rounded-xl border;
    }
    .avatar-circle {
        @apply h-12 w-12 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-lg;
    }
    .specs-grid-pro {
        @apply grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4;
    }
    .spec-item {
        @apply flex flex-col;
    }
    .spec-item strong {
        @apply text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-0.5;
    }
    .spec-item span {
        @apply text-sm font-medium text-foreground truncate;
    }
    .accesorios-grid {
        @apply grid grid-cols-1 md:grid-cols-2 gap-3;
    }
    .item-periferico {
        @apply flex items-center gap-3 p-3 border rounded-lg hover:bg-muted/50 transition-colors;
    }
    .icono-tipo {
        @apply bg-primary/10 text-primary p-3 rounded-lg;
    }
    .btn-principal {
        @apply bg-primary text-primary-foreground hover:bg-primary/90;
    }
    .btn-accion-especial {
        @apply bg-emerald-500 text-white hover:bg-emerald-500/90;
    }
    .btn-close-white {
        @apply absolute top-4 right-4 text-gray-500 hover:text-gray-900 transition-colors bg-transparent border-none text-2xl cursor-pointer p-1 rounded-full;
    }
    .banner-anulado {
        @apply bg-red-100 border-l-4 border-red-500 text-red-700 p-4 font-semibold;
    }
    .timeline-contable {
        @apply flex items-center justify-center p-4 bg-gray-50 rounded-lg;
    }
    .timeline-contable .step {
        @apply flex flex-col items-center text-center mx-2;
    }
    .timeline-contable .icon-circle {
        @apply w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-lg mb-1;
        @apply bg-gray-300; /* Default */
    }
    .timeline-contable .step.completed .icon-circle,
    .timeline-contable .step.active .icon-circle {
        @apply bg-green-500;
    }
    .timeline-contable .step-label {
        @apply text-xs font-semibold text-gray-600;
    }
    .timeline-contable .step-date {
        @apply text-xs text-gray-400;
    }
    .timeline-contable .connector {
        @apply flex-1 h-1 bg-gray-300;
    }
     .timeline-contable .step.completed + .connector,
    .timeline-contable .step.active + .connector {
        @apply bg-green-500;
    }
    .panic-mode {
        border: 2px solid red;
        animation: pulse-red 1s infinite;
    }
    .kpi-container {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); 
        gap: 15px;
        margin-bottom: 25px;
        width: 100%;
    }
    .kpi-card {
        background: white;
        padding: 15px 20px;
        border-radius: 12px;
        box-shadow: 0 4px 10px rgba(0,0,0,0.05);
        display: flex;
        align-items: center;
        gap: 15px;
        border-bottom: 4px solid transparent;
        min-width: 0; 
    }
    @media (max-width: 768px) {
        .kpi-container {
            grid-template-columns: 1fr;
        }
        
        .kpi-card {
            margin-bottom: 10px;
        }
    }

    @keyframes popIn {
      0% { transform: scale(0.8); opacity: 0; }
      100% { transform: scale(1); opacity: 1; }
    }
    
    /* DIETA PARA EL FORMULARIO DE EDICIÓN */
    .modal-card .card {
        background-color: transparent !important;
    }
    
    .modal-card label {
        font-size: 11px !important;
        font-weight: 600 !important;
        color: #666 !important;
        margin-bottom: 4px !important;
        display: block;
    }
    .modal-card input, 
    .modal-card select,
    .modal-card textarea {
        font-size: 13px !important;
        padding: 6px 10px !important;
        height: auto !important;
        min-height: 32px !important;
        border-radius: 4px !important;
        background-color: #fcfcfc !important;
    }

    .card-periferico {
        @apply bg-white border border-gray-200 p-2.5 rounded-lg relative transition-all;
    }
    .card-periferico-vacio {
        @apply bg-gray-50 border-dashed opacity-70;
    }
    .btn-gestion-periferico {
        @apply absolute top-1.5 right-1.5 h-7 w-7 rounded-full shadow-sm;
    }
    .btn-gestion-periferico.btn-editar {
        @apply bg-amber-100 text-amber-700 hover:bg-amber-200;
    }
    .btn-gestion-periferico.btn-agregar {
        @apply bg-green-100 text-green-700 hover:bg-green-200;
    }
}

@keyframes entrarDerecha {
    from { transform: translateX(100%); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
}

@media print {
    body * {
        visibility: hidden;
    }
    
    #printable-qr-area, #printable-qr-area * {
        visibility: visible;
    }
    #modalQR, #modalQR * {
        visibility: visible;
    }
    #modalQR {
        position: absolute;
        left: 0;
        top: 0;
        background: white !important; /* Quitar fondo negro al imprimir */
        width: 100%;
        height: auto;
    }
}

/* CONTENEDOR INTELIGENTE (GRID) */
.kpi-container {
    display: grid;
    /* La Magia: Crea columnas automáticas de mínimo 220px */
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); 
    gap: 15px;
    margin-bottom: 25px;
    width: 100%;
}

/* TARJETA (Ya no necesita flex ni anchos fijos) */
.kpi-card {
    background: white;
    padding: 15px 20px;
    border-radius: 12px;
    box-shadow: 0 4px 10px rgba(0,0,0,0.05);
    display: flex;
    align-items: center;
    gap: 15px;
    border-bottom: 4px solid transparent;
    
    /* Asegura que no se desborde */
    min-width: 0; 
}

/* AJUSTE PARA PANTALLAS PEQUEÑAS (Texto más pequeño) */
@media (max-width: 768px) {
    .kpi-container {
        grid-template-columns: 1fr; /* Una sola columna en celulares */
    }
    
    .kpi-card {
        margin-bottom: 10px; /* Separación entre tarjetas */
    }
}

  
