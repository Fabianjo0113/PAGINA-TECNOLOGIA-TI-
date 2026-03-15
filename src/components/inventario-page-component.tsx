

"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, horizontalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
    deleteInventarioEquipo,
    importInventarioEquipos,
    deleteMultipleInventarioEquipos,
} from '@/lib/actions/inventory';
import {
    getMantenimientosProgramados,
    updateMantenimientoProgramado,
    saveMantenimientosBatch,
    checkOverdueMaintenance,
    saveMaintenanceVisit,
    deleteMaintenanceVisit
} from '@/lib/actions/maintenance-schedule';
import { findActas, saveActa, getActas } from '@/lib/actions/actas';
import { analyzeEquipment } from '@/ai/flows/analyze-equipment-flow';
import { redactarSolicitudSoporte } from '@/ai/flows/redactar-solicitud-flow';
import type { InventarioEquipoData, MantenimientoProgramadoData, DispositivoAdicionalData, ActaData, SaveMantenimientoProgramadoData, SedeData } from '@/lib/schema';
import { SaveMantenimientoProgramadoSchema } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuCheckboxItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MoreHorizontal, PlusCircle, User, FileDown, FileUp, Pencil, Trash2, Loader2, Calendar, ChevronRight, Wrench, CheckCircle, Package, AlertTriangle, XCircle, SlidersHorizontal, MapPin, Building, ShieldCheck, Info, Barcode, Eye, QrCode, X, ChevronDown, List, LayoutGrid, Mail, Copy, Check, HeartPulse, Barcode as BarcodeIcon, FileText, Printer, BarChart, ChevronLeft, Boxes, Network, Laptop, Monitor, Scan, GripVertical, Save, HardDrive } from 'lucide-react';
import Link from 'next/link';
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter as ShadcnAlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from '@/components/ui/input';
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { ViewModeDisplay } from '@/components/inventario/view-mode-display';
import { ActaForm } from '@/components/acta-form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Search } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { PageHeader } from '@/components/page-header';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  useReactTable,
  type SortingState,
  type ColumnFiltersState,
  type RowSelectionState,
  type VisibilityState,
  type Header,
  type FilterFn,
} from '@tanstack/react-table';
import { DataTableColumnHeader } from '@/components/data-table-column-header';
import { DataTableViewOptions } from '@/components/ui/data-table-view-options';
import { ScrollArea } from '@/components/ui/scroll-area';
import { InventarioForm } from '@/components/inventario-form';
import { EquipoCard } from '@/components/equipo-card';
import { format, differenceInDays, isValid, addMonths, startOfWeek, endOfWeek, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, isWithinInterval, startOfDay } from 'date-fns';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import type { UserOptions } from 'jspdf-autotable';
import { useLanguage } from '@/context/language-context';
import { useInventory } from '@/contexts/inventory-context';
import * as XLSX from 'xlsx';
import {
    regions,
    atlanticoMunicipios,
    magdalenaMunicipios,
    sucreMunicipios,
    bolivarNorteMunicipios,
    bolivarCentroMunicipios,
    bolivarSurMunicipios,
    cordobaBajoSinuMunicipios,
    cordobaAltoSinuMunicipios,
} from '@/lib/regional-data';
import Papa from 'papaparse';
import { useAuth } from '@/hooks/use-auth';
import { EmptyState } from '@/components/empty-state';
import { SubirEvidencia } from '../subir-evidencia';
import { writeBatch, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { saveAs } from 'file-saver';
import { es } from 'date-fns/locale';
import { Skeleton } from '@/components/ui/skeleton';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { DatePicker } from '@/components/ui/date-picker';
import { useForm, FormProvider, useFormContext } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { imprimirSticker, mostrarNotificacion, imprimirStickerPeriferico, imprimirTodoLote } from '@/lib/app-global';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import ReporteMantenimientoLoading from '@/app/operaciones/reporte-mantenimiento/loading';

interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: UserOptions) => jsPDF;
}

const BarcodeScanner = dynamic(
    () => import('@/components/barcode-scanner').then(mod => mod.BarcodeScanner),
    { ssr: false, loading: () => <div className="flex items-center justify-center h-48"><Loader2 className="h-8 w-8 animate-spin"/></div> }
);

interface InventarioPageComponentProps {
    categoryFilter?: string;
    pageTitle?: string;
    pageDescription?: string;
    customColumns?: ColumnDef<InventarioEquipoData & { id: string }>[];
}

const KpiCard = ({ title, value, icon: Icon, colorClass, description }: { title: string; value: string | number | React.ReactNode; icon: React.ElementType; colorClass: string, description?: string }) => (
    <div className="flex items-center justify-between rounded-lg border bg-card p-4 shadow-sm">
        <div>
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <div className="flex items-baseline gap-x-2">
                <span className="text-2xl font-bold text-foreground">{value}</span>
                {description && <p className="text-xs text-muted-foreground">{description}</p>}
            </div>
        </div>
        <div className="kpi-icon opacity-80">
            <Icon className={cn("h-6 w-6", colorClass)} />
        </div>
    </div>
);

const customGlobalFilterFn: FilterFn<InventarioEquipoData & { id: string }> = (row, columnId, filterValue, addMeta) => {
    const search = (filterValue as string).toLowerCase();
    const pc = row.original;

    const match =
        (pc.serial || '').toLowerCase().includes(search) ||
        (pc.placa || '').toLowerCase().includes(search) ||
        (pc.activoFijo || '').toLowerCase().includes(search) ||
        (pc.usuarioAsignado || '').toLowerCase().includes(search) ||
        (pc.modelo || '').toLowerCase().includes(search) ||
        (pc.ubicacion || '').toLowerCase().includes(search);

    return match;
};

const mainHeadersOrdered = [
    'Usuario', 'Cedula', 'Correo Electronico Responsable', 'Regional', 'Sede', 'Area',
    'Tipo de Activo', 'Categoria', 'Nombre Equipo', 'Placa de Inventario', 'No Serial', 'Fabricante', 'Modelo',
    'Fecha Compra', 'Garantia', 'Tamaño de Disco', 'Processor Type', 'Memoria',
    'Sistema operativo', 'IP', 'Mac Addrress', 'Observaciones', 'Equipo Asociado',
    'Ultimo login', 'Last Boot Time', 'Last Scan Time', 'Install Date', 'Estado',
    'IMEI', 'PIN', 'Correo Asociado'
];

const perifericosConfig = [
    { tipo: 'Monitor', headers: { 'Monitor Marca': 'marca', 'Monitor Modelo': 'modelo', 'Monitor Serial': 'serial', 'Monitor Placa': 'placa' } },
    { tipo: 'Impresora', headers: { 'Impresora Marca': 'marca', 'Impresora Modelo': 'modelo', 'Impresora Serial': 'serial', 'Impresora Placa': 'placa' } },
    { tipo: 'Escaner', headers: { 'Escaner Marca': 'marca', 'Escaner Modelo': 'modelo', 'Escáner placa': 'placa', 'Escáner serial': 'serial' } },
    { tipo: 'Telefono IP', headers: { 'Teléfono IP Marca': 'marca', 'Teléfono IP': 'modelo', 'Teléfono IP Placa': 'placa', 'Teléfono IP Serial': 'serial' } }
];

const allExportHeaders = [...mainHeadersOrdered, ...perifericosConfig.flatMap(p => Object.keys(p.headers))];

interface MaintenanceScheduleProps {
  equipos: (InventarioEquipoData & { id: string })[];
  onSedeClick: (sede: string) => void;
  onVisitClick: (visit: MantenimientoProgramadoData & { id: string }) => void;
  panicMode: boolean;
  overdueItems: string[];
  scheduledVisits: (MantenimientoProgramadoData & { id: string })[];
  loadingSchedule: boolean;
}

const MaintenanceSchedule = ({ equipos, onSedeClick, onVisitClick, panicMode, overdueItems, scheduledVisits, loadingSchedule }: MaintenanceScheduleProps) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  const start = startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 });
  const end = endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start, end });
  const weekdays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

  const changeMonth = (amount: number) => {
    setCurrentDate(prev => addMonths(prev, amount));
  };

  if (loadingSchedule) {
    return <Skeleton className="h-[500px] w-full" />;
  }

  // Group overdue items by 'ubicacion'
  const overdueByLocation = overdueItems.reduce((acc, itemId) => {
    const item = equipos.find(e => e.id === itemId);
    if (item && item.ubicacion) {
        if (!acc[item.ubicacion]) {
            acc[item.ubicacion] = 0;
        }
        acc[item.ubicacion]++;
    }
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2">
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle>Cronograma de Mantenimiento</CardTitle>
                            <CardDescription>Visualización de visitas programadas.</CardDescription>
                        </div>
                         <div className="flex items-center gap-2">
                            <Button variant="outline" size="icon" onClick={() => changeMonth(-1)}><ChevronLeft className="h-4 w-4" /></Button>
                            <h2 className="text-lg font-semibold capitalize w-36 text-center">
                                {format(currentDate, 'MMMM yyyy', { locale: es })}
                            </h2>
                            <Button variant="outline" size="icon" onClick={() => changeMonth(1)}><ChevronRight className="h-4 w-4" /></Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-7 border-t border-l">
                        {weekdays.map(day => (
                            <div key={day} className="text-center font-semibold text-xs p-2 border-b border-r bg-muted">
                                {day}
                            </div>
                        ))}
                        {days.map(day => {
                            const isCurrentMonth = isSameMonth(day, currentDate);
                            const isTodayFlag = isSameDay(day, new Date());
                            const dayVisits = scheduledVisits.filter(v => {
                                if (!v.startDate) return false;
                                const start = new Date(v.startDate as string);
                                const end = v.endDate ? new Date(v.endDate as string) : start;
                                return isWithinInterval(day, { start: startOfDay(start), end: startOfDay(end) });
                            });
                            
                            const visitStatusStyle = {
                                'Pendiente': 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200 border border-yellow-200',
                                'En Curso': 'bg-blue-100 text-blue-800 hover:bg-blue-200 border border-blue-200',
                                'Completado': 'bg-green-100 text-green-800 hover:bg-green-200 border border-green-200',
                                'Cancelado': 'bg-red-100 text-red-800 hover:bg-red-200 border border-red-200',
                            };

                            return (
                                <div key={day.toString()} className={cn("h-24 border-b border-r p-1 flex flex-col gap-1 overflow-y-auto text-xs", !isCurrentMonth && "bg-gray-50 text-muted-foreground")}>
                                     <span className={cn("font-medium", isTodayFlag && "bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center")}>
                                        {format(day, 'd')}
                                    </span>
                                    <div className="space-y-1">
                                        {dayVisits.map(visit => {
                                            const currentStyle = visitStatusStyle[visit.status as keyof typeof visitStatusStyle] || 'bg-gray-100 text-gray-800 hover:bg-gray-200 border border-gray-200';
                                            return (
                                                <div key={visit.id} className={cn("p-1 rounded-md text-[10px] truncate cursor-pointer", currentStyle)} onClick={() => onVisitClick(visit)}>
                                                    {visit.title}
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </CardContent>
                 <CardFooter className="p-4 border-t">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                        <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-yellow-100 border border-yellow-300"></span>Pendiente</div>
                        <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-blue-100 border border-blue-300"></span>En Curso</div>
                        <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-green-100 border border-green-300"></span>Completado</div>
                        <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-red-100 border border-red-300"></span>Cancelado</div>
                    </div>
                </CardFooter>
            </Card>
        </div>
        <div className="md:col-span-1">
             <Card className={cn(panicMode && 'panic-mode')}>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-destructive"><AlertTriangle/> Alertas de Mantenimiento</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm mb-4">Sedes con equipos que tienen más de 180 días sin mantenimiento.</p>
                    <div className="space-y-2">
                        {Object.entries(overdueByLocation).length > 0 ? Object.entries(overdueByLocation).map(([sede, count]) => (
                            <div key={sede} onClick={() => onSedeClick(sede)} className="flex justify-between items-center p-2 rounded-md bg-red-50 hover:bg-red-100 cursor-pointer">
                                <span className="font-semibold text-red-800">{sede}</span>
                                <Badge variant="destructive">{count} {count > 1 ? 'equipos' : 'equipo'}</Badge>
                            </div>
                        )) : <p className="text-sm text-muted-foreground text-center py-4">¡Todo al día! No hay equipos con mantenimiento vencido.</p>}
                    </div>
                </CardContent>
            </Card>
        </div>
    </div>
  );
};
  
const DraggableColumnHeader = ({ header }: { header: Header<InventarioEquipoData & { id: string }, unknown> }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: header.column.id,
  });

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging ? 0.8 : 1,
    zIndex: isDragging ? 1 : 0,
    position: 'relative',
  };

  return (
    <TableHead
      ref={setNodeRef}
      style={style}
      colSpan={header.colSpan}
      className={cn('p-0 text-xs h-10', isDragging && 'bg-primary/20')}
    >
      <div className="flex items-center h-full">
        <Button variant="ghost" size="sm" {...attributes} {...listeners} className="cursor-grab p-1 h-full rounded-none">
          <GripVertical className="h-4 w-4" />
        </Button>
        <div className="flex-grow">
            {header.isPlaceholder
            ? null
            : flexRender(header.column.columnDef.header, header.getContext())}
        </div>
      </div>
    </TableHead>
  );
};
  
  const TABLE_STATE_KEY = 'inventario-table-state-v1';
  
  const ScheduleVisitFormSchema = SaveMantenimientoProgramadoSchema;
  
  function ScheduleVisitForm({ onSuccess }: { onSuccess: () => void }) {
    const { toast } = useToast();
    const [isSaving, setIsSaving] = useState(false);
    const { sedes, equipos } = useInventory();
  
    const form = useForm<z.infer<typeof ScheduleVisitFormSchema>>({
      resolver: zodResolver(ScheduleVisitFormSchema),
      defaultValues: {
        title: '',
        status: 'Pendiente',
        observaciones: '',
        municipio: '',
        regional: '',
        startDate: new Date(),
        endDate: new Date(),
        equipmentIds: [],
      }
    });
  
    const { watch, control, setValue } = form;
    const watchedRegional = watch('regional');
    const watchedMunicipio = watch('municipio');

    const equipmentInMunicipio = useMemo(() => {
      if (!watchedMunicipio) return [];
      const lowerCaseMunicipio = watchedMunicipio.toLowerCase();
      return equipos.filter(e => e.ubicacion?.toLowerCase() === lowerCaseMunicipio);
    }, [watchedMunicipio, equipos]);
  
    const regionalOptions = useMemo(() => {
        return [...new Set((sedes || []).map(s => s.regional).filter(Boolean))].sort().map(r => ({ label: r, value: r }));
    }, [sedes]);
    
    const prevRegional = useRef(watchedRegional);
    useEffect(() => {
        if (prevRegional.current !== watchedRegional) {
            setValue('municipio', '');
        }
        prevRegional.current = watchedRegional;
    }, [watchedRegional, setValue]);

    const municipioOptions = useMemo(() => {
        if (!watchedRegional || !sedes) return [];
        return (sedes || [])
            .filter(s => s.regional === watchedRegional && s.municipio)
            .map(s => ({ label: `${s.regional} - ${s.municipio}`, value: s.municipio }))
            .sort((a, b) => a.label.localeCompare(b.label));
    }, [watchedRegional, sedes]);
  
    const onSubmit = async (data: z.infer<typeof ScheduleVisitFormSchema>) => {
      setIsSaving(true);
      const result = await saveMaintenanceVisit(data);
      if (result.success) {
        toast({ title: "Visita programada", description: "La nueva visita ha sido añadida al cronograma."});
        onSuccess();
      } else {
        toast({ title: "Error", description: result.error, variant: 'destructive'});
      }
      setIsSaving(false);
    };
  
    const handleMunicipioChange = (municipio: string) => {
      form.setValue('municipio', municipio);
      form.setValue('equipmentIds', []); // Reset selected equipment when municipality changes
      const sedeInfo = sedes.find(s => s.municipio === municipio);
      if (sedeInfo) {
        form.setValue('title', `Mantenimiento General - ${municipio}`);
      }
    };
    
    return (
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                control={form.control}
                name="regional"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Regional</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ''}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar regional..." /></SelectTrigger></FormControl>
                        <SelectContent><ScrollArea className="h-60">{regionalOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</ScrollArea></SelectContent>
                    </Select>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                control={form.control}
                name="municipio"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Municipio</FormLabel>
                    <Select onValueChange={(value) => handleMunicipioChange(value)} value={field.value || ''} disabled={!watchedRegional}>
                        <FormControl><SelectTrigger><SelectValue placeholder={!watchedRegional ? 'Selecciona una regional' : 'Seleccionar municipio...'} /></SelectTrigger></FormControl>
                        <SelectContent><ScrollArea className="h-60">{municipioOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</ScrollArea></SelectContent>
                    </Select>
                    <FormMessage />
                    </FormItem>
                )}
                />
            </div>
            
             <FormField control={form.control} name="title" render={({ field }) => ( <FormItem><FormLabel>Título</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />

            <FormField
                control={form.control}
                name="equipmentIds"
                render={() => (
                <FormItem>
                    <FormLabel>Equipos para la Visita</FormLabel>
                    <p className="text-xs text-muted-foreground">
                    Selecciona los equipos a los que se les realizará mantenimiento en esta visita.
                    </p>
                    <ScrollArea className="h-40 rounded-md border p-4">
                      {equipmentInMunicipio.length > 0 ? (
                        equipmentInMunicipio.map((item) => (
                          <FormField
                            key={item.id}
                            control={form.control}
                            name="equipmentIds"
                            render={({ field }) => {
                            return (
                                <FormItem
                                key={item.id}
                                className="flex flex-row items-start space-x-3 space-y-0 py-2"
                                >
                                <FormControl>
                                    <Checkbox
                                    checked={field.value?.includes(item.id)}
                                    onCheckedChange={(checked) => {
                                        return checked
                                        ? field.onChange([
                                            ...(field.value || []),
                                            item.id,
                                            ])
                                        : field.onChange(
                                            (field.value || []).filter(
                                                (value) => value !== item.id
                                            )
                                            )
                                    }}
                                    />
                                </FormControl>
                                <FormLabel className="text-sm font-normal">
                                    {item.nombreEquipo} <span className="text-muted-foreground">({item.serial || item.placa})</span>
                                </FormLabel>
                                </FormItem>
                            )
                            }}
                          />
                        ))
                    ) : <p className="text-sm text-center text-muted-foreground py-4">{watchedMunicipio ? 'No hay equipos en esta sede.' : 'Selecciona un municipio para ver los equipos.'}</p>}
                    </ScrollArea>
                    <FormMessage />
                </FormItem>
                )}
            />
  
  
            <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="startDate" render={({ field }) => ( <FormItem><FormLabel>Fecha Inicio</FormLabel><DatePicker date={field.value as Date} setDate={field.onChange} /></FormItem> )} />
                <FormField control={form.control} name="endDate" render={({ field }) => ( <FormItem><FormLabel>Fecha Fin</FormLabel><DatePicker date={field.value as Date} setDate={field.onChange} /></FormItem> )} />
            </div>
            <FormField control={form.control} name="observaciones" render={({ field }) => (<FormItem><FormLabel>Observaciones</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>)} />
            <DialogFooter>
                <Button type="button" variant="ghost" onClick={onSuccess}>Cancelar</Button>
                <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Guardar Visita
                </Button>
            </DialogFooter>
        </form>
      </Form>
    );
  }
  
const VisitDetailView = ({
    visit,
    onEdit,
    onDelete,
    onClose,
    onCreateActa,
  }: {
    visit: MantenimientoProgramadoData & { id: string };
    onEdit: () => void;
    onDelete: () => void;
    onClose: () => void;
    onCreateActa: (equipment: (InventarioEquipoData & { id: string })[]) => void;
  }) => {
      const { equipos } = useInventory();
      const equipmentForVisit = useMemo(() => {
        if (visit.equipmentIds && visit.equipmentIds.length > 0) {
            return visit.equipmentIds.map(id => equipos.find(e => e.id === id)).filter(Boolean) as (InventarioEquipoData & { id: string })[];
        }
        if (visit.municipio) {
            return equipos.filter(e => e.ubicacion === visit.municipio);
        }
        return [];
      }, [visit.equipmentIds, visit.municipio, equipos]);
  
      const telecomEquipos = useMemo(() => equipmentForVisit.filter(e => e.category === 'Telecomunicaciones'), [equipmentForVisit]);
      const computoEquipos = useMemo(() => equipmentForVisit.filter(e => e.category !== 'Telecomunicaciones'), [equipmentForVisit]);

      return (
          <>
              <DialogHeader>
                  <DialogTitle>{visit.title}</DialogTitle>
                  <DialogDescription>
                      Visita programada para <b>{visit.municipio} ({visit.regional})</b>
                  </DialogDescription>
              </DialogHeader>
              <div className="py-4 space-y-4 max-h-[60vh] overflow-y-auto pr-2">
                  <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Estado</span>
                      <Badge>{visit.status}</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                          <p className="font-medium">Inicio</p>
                          <p className="text-muted-foreground">{visit.startDate ? format(new Date(visit.startDate as string), 'PPP', { locale: es }) : 'N/A'}</p>
                      </div>
                      <div>
                          <p className="font-medium">Fin</p>
                          <p className="text-muted-foreground">{visit.endDate ? format(new Date(visit.endDate as string), 'PPP', { locale: es }) : 'N/A'}</p>
                      </div>
                  </div>
                  {visit.observaciones && (
                      <div>
                          <p className="font-medium text-sm">Observaciones</p>
                          <p className="text-sm text-muted-foreground p-3 bg-muted rounded-md">{visit.observaciones}</p>
                      </div>
                  )}
                  <div>
                      <h4 className="font-semibold mb-2">Equipos en esta visita ({equipmentForVisit.length})</h4>
                      {equipmentForVisit.length > 0 ? (
                          <div className="space-y-3">
                              {computoEquipos.length > 0 && (
                                  <div className="space-y-2">
                                      <h5 className="font-medium text-sm text-muted-foreground">Equipos de Cómputo</h5>
                                      {computoEquipos.map(eq => (
                                          <div key={eq!.id} className="flex items-center gap-3 text-sm p-2 border rounded-md bg-background">
                                              <Laptop className="h-4 w-4 text-muted-foreground"/>
                                              <div className="flex-grow">
                                                  <p className="font-semibold">{eq!.nombreEquipo}</p>
                                                  <p className="text-xs text-muted-foreground">S/N: {eq!.serial || 'N/A'}</p>
                                              </div>
                                              <Button size="xs" variant="outline" onClick={() => onCreateActa([eq!])}>
                                                  <FileText className="mr-1.5 h-3 w-3" /> Crear Acta
                                              </Button>
                                          </div>
                                      ))}
                                  </div>
                              )}
                               {telecomEquipos.length > 0 && (
                                  <div className="space-y-2 pt-2">
                                       <h5 className="font-medium text-sm text-muted-foreground">Equipos de Telecomunicaciones</h5>
                                       <Card className="bg-muted/50 p-3">
                                          <div className="flex items-center justify-between">
                                              <div>
                                                  <p className="font-semibold">{telecomEquipos.length} equipo(s) Telco</p>
                                                  <p className="text-xs text-muted-foreground">Se creará un acta para todos juntos.</p>
                                              </div>
                                               <Button size="sm" variant="outline" onClick={() => onCreateActa(telecomEquipos)}>
                                                  <FileText className="mr-2 h-4 w-4" /> Crear Acta Telco
                                              </Button>
                                          </div>
                                      </Card>
                                  </div>
                              )}
                          </div>
                      ) : (
                          <p className="text-sm text-muted-foreground text-center py-4">No hay equipos específicos asignados a esta visita.</p>
                      )}
                  </div>
              </div>
              <DialogFooter className="gap-2">
                  <AlertDialog>
                      <AlertDialogTrigger asChild>
                          <Button variant="destructive">Eliminar</Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                          <AlertDialogHeader>
                              <AlertDialogTitle>¿Confirmar Eliminación?</AlertDialogTitle>
                              <AlertDialogDescription>Esta acción no se puede deshacer.</AlertDialogDescription>
                          </AlertDialogHeader>
                          <ShadcnAlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction onClick={onDelete} className="bg-destructive hover:bg-destructive/90">Confirmar</AlertDialogAction>
                          </ShadcnAlertDialogFooter>
                      </AlertDialogContent>
                  </AlertDialog>
                  <div className="flex-grow"></div>
                  <Button variant="ghost" onClick={onClose}>Cerrar</Button>
                  <Button onClick={onEdit}>Editar</Button>
              </DialogFooter>
          </>
      );
  };
  
const VisitManagerFormSchema = SaveMantenimientoProgramadoSchema;
  
const VisitManagerForm = ({
  visit,
  onSave,
  onDelete,
  onClose,
}: {
  visit: MantenimientoProgramadoData & { id: string };
  onSave: (data: Partial<MantenimientoProgramadoData>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onClose: () => void;
}) => {
    const { toast } = useToast();
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const { equipos, sedes } = useInventory();
    
    const form = useForm<z.infer<typeof VisitManagerFormSchema>>({
      resolver: zodResolver(VisitManagerFormSchema),
      defaultValues: {
        ...visit,
        startDate: visit.startDate ? new Date(visit.startDate as string) : new Date(),
        endDate: visit.endDate ? new Date(visit.endDate as string) : new Date(),
        equipmentIds: visit.equipmentIds || [],
      }
    });
  
    const { watch, control, setValue } = form;
    const watchedRegional = watch('regional');
    const watchedMunicipio = watch('municipio');
    const prevRegional = useRef(watchedRegional);
    
    const equipmentInMunicipio = useMemo(() => {
      if (!visit.municipio) return [];
      const lowerCaseMunicipio = visit.municipio.toLowerCase();
      return equipos.filter(e => e.ubicacion?.toLowerCase() === lowerCaseMunicipio);
    }, [visit.municipio, equipos]);
  
    const regionalOptions = useMemo(() => {
      if (!sedes) return [];
      const uniqueRegionales = [...new Set(sedes.map(s => s.regional).filter(Boolean))];
      return uniqueRegionales.sort().map(r => ({ label: r, value: r }));
    }, [sedes]);
  
    useEffect(() => {
      if (prevRegional.current !== watchedRegional) {
        setValue('municipio', '');
      }
      prevRegional.current = watchedRegional;
    }, [watchedRegional, setValue]);
  
    const municipioOptions = useMemo(() => {
      if (!watchedRegional || !sedes) return [];
      return sedes
          .filter(s => s.regional === watchedRegional && s.municipio)
          .map(s => ({ label: `${s.regional} - ${s.municipio}`, value: s.municipio }))
          .sort((a, b) => a.label.localeCompare(b.label));
    }, [watchedRegional, sedes]);
  
  
    const handleSave = async (data: z.infer<typeof VisitManagerFormSchema>) => {
        setIsSaving(true);
        await onSave(data);
        setIsSaving(false);
    };
    
    const handleDelete = async () => {
        setIsDeleting(true);
        await onDelete(visit.id);
        setIsDeleting(false);
    }
  
    return (
      <>
        <DialogHeader>
          <DialogTitle>Gestionar Visita Programada</DialogTitle>
          <DialogDescription>
              Edita los detalles de la visita a <b>{visit.municipio}</b>.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSave)} className="space-y-4 py-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <FormField control={form.control} name="title" render={({ field }) => ( <FormItem><FormLabel>Título</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Estado</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                                <SelectContent>
                                    <SelectItem value="Pendiente">Pendiente</SelectItem>
                                    <SelectItem value="En Curso">En Curso</SelectItem>
                                    <SelectItem value="Completado">Completado</SelectItem>
                                    <SelectItem value="Cancelado">Cancelado</SelectItem>
                                </SelectContent>
                            </Select>
                        </FormItem>
                    )} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField control={form.control} name="startDate" render={({ field }) => ( <FormItem><FormLabel>Fecha Inicio</FormLabel><DatePicker date={field.value as Date} setDate={field.onChange} /></FormItem> )} />
                <FormField control={form.control} name="endDate" render={({ field }) => ( <FormItem><FormLabel>Fecha Fin</FormLabel><DatePicker date={field.value as Date} setDate={field.onChange} /></FormItem> )} />
              </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                    control={form.control}
                    name="regional"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Regional</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value || ''}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar regional..." /></SelectTrigger></FormControl>
                                <SelectContent><ScrollArea className="h-60">{regionalOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</ScrollArea></SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                 <FormField
                    control={form.control}
                    name="municipio"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Municipio</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value || ''} disabled={!watchedRegional}>
                            <FormControl><SelectTrigger><SelectValue placeholder={!watchedRegional ? 'Selecciona una regional' : 'Seleccionar municipio...'} /></SelectTrigger></FormControl>
                            <SelectContent><ScrollArea className="h-60">{municipioOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</ScrollArea></SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                />
              </div>
  
              <FormField
                control={form.control}
                name="equipmentIds"
                render={() => (
                  <FormItem>
                    <FormLabel>Equipos para la Visita</FormLabel>
                    <ScrollArea className="h-40 rounded-md border p-4">
                      {equipmentInMunicipio.length > 0 ? (
                        equipmentInMunicipio.map((item) => (
                          <FormField
                            key={item.id}
                            control={form.control}
                            name="equipmentIds"
                            render={({ field }) => {
                            return (
                                <FormItem key={item.id} className="flex flex-row items-start space-x-3 space-y-0 py-2">
                                <FormControl>
                                  <Checkbox
                                    checked={field.value?.includes(item.id)}
                                    onCheckedChange={(checked) => {
                                      return checked
                                        ? field.onChange([...(field.value || []), item.id])
                                        : field.onChange((field.value || []).filter((value) => value !== item.id))
                                    }}
                                  />
                                </FormControl>
                                <FormLabel className="text-sm font-normal">{item.nombreEquipo} <span className="text-muted-foreground">({item.serial || item.placa})</span></FormLabel>
                              </FormItem>
                            )}
                          />
                        ))
                      ) : <p className="text-sm text-center text-muted-foreground py-4">No hay equipos en esta sede.</p>}
                    </ScrollArea>
                    <FormMessage />
                  </FormItem>
                )}
              />
  
              <FormField control={form.control} name="observaciones" render={({ field }) => (<FormItem><FormLabel>Observaciones</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>)} />
              <DialogFooter className="pt-4 gap-2">
                  <AlertDialog>
                      <AlertDialogTrigger asChild>
                          <Button type="button" variant="destructive" disabled={isSaving || isDeleting}>
                              {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Trash2 className="mr-2 h-4 w-4"/>}
                              Eliminar
                          </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                          <AlertDialogHeader>
                              <AlertDialogTitle>¿Confirmar Eliminación?</AlertDialogTitle>
                              <AlertDialogDescription>Esta acción no se puede deshacer.</AlertDialogDescription>
                          </AlertDialogHeader>
                          <ShadcnAlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Confirmar Eliminación</AlertDialogAction>
                          </ShadcnAlertDialogFooter>
                      </AlertDialogContent>
                  </AlertDialog>
                  <div className="flex-grow"></div>
                  <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
                  <Button type="submit" disabled={isSaving}>
                      {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                      Guardar Cambios
                  </Button>
              </DialogFooter>
          </form>
        </Form>
      </>
    );
  }
  
  function MaintenanceReportTable({ equipos, sedes, actas, loading }: { equipos: (InventarioEquipoData & { id: string })[], sedes: (SedeData & { id: string })[], actas: ActaData[], loading: boolean }) {
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [selectedSemester, setSelectedSemester] = useState<'1' | '2'>(Math.floor(new Date().getMonth() / 6) + 1 === 1 ? '1' : '2');

    const processedData = useMemo(() => {
        if (loading) return [];
        const actasForYear = actas.filter(a => a.fechaMantenimiento && new Date(a.fechaMantenimiento as string).getFullYear() === selectedYear);
        const equiposPorSede = new Map<string, number>();
        equipos.forEach(eq => {
            if (eq.ubicacion && eq.tipo && ['LAPTOP', 'ESCRITORIO', 'TODO EN UNO'].includes(eq.tipo.toUpperCase())) {
                equiposPorSede.set(eq.ubicacion, (equiposPorSede.get(eq.ubicacion) || 0) + 1);
            }
        });
        const actasPorSedeMes = new Map<string, number[]>();
        actasForYear.forEach(acta => {
            if (acta.sede) {
                const month = new Date(acta.fechaMantenimiento as string).getMonth();
                if (!actasPorSedeMes.has(acta.sede)) {
                    actasPorSedeMes.set(acta.sede, Array(12).fill(0));
                }
                const counts = actasPorSedeMes.get(acta.sede)!;
                counts[month]++;
            }
        });
        return sedes.map(sede => {
            const sedeName = sede.municipio;
            const totalEquipos = equiposPorSede.get(sedeName) || 0;
            const monthlyCounts = actasPorSedeMes.get(sedeName) || Array(12).fill(0);
            return {
                sede: sedeName,
                dependencia: sede.regional,
                cantidadEquipos: totalEquipos,
                monthlyCounts: monthlyCounts
            };
        }).filter(row => row.cantidadEquipos > 0).sort((a,b) => a.sede.localeCompare(b.sede));
    }, [sedes, equipos, actas, selectedYear, loading]);

    const monthsToShow = selectedSemester === '1' ? [0, 1, 2, 3, 4, 5] : [6, 7, 8, 9, 10, 11];
    const monthLabels = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];
    const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

    // Group data by regional for the accordion view
    const dataByRegional = useMemo(() => {
        return processedData.reduce((acc, row) => {
            const regional = row.dependencia || 'Sin Regional';
            if (!acc[regional]) {
                acc[regional] = [];
            }
            acc[regional].push(row);
            return acc;
        }, {} as Record<string, typeof processedData>);
    }, [processedData]);

    // Calculate summary data for the general view
    const regionalSummary = useMemo(() => {
        return Object.entries(dataByRegional).map(([regional, sedesInRegional]) => {
            const totalEquipos = sedesInRegional.reduce((sum, sede) => sum + sede.cantidadEquipos, 0);
            const monthlyCounts = Array(12).fill(0);
            sedesInRegional.forEach(sede => {
                sede.monthlyCounts.forEach((count, index) => {
                    monthlyCounts[index] += count;
                });
            });
            return { regional, totalEquipos, monthlyCounts };
        }).sort((a,b) => a.regional.localeCompare(b.regional));
    }, [dataByRegional]);
    
    // Grand totals for all visible data
    const grandTotals = useMemo(() => {
        const totalEquipos = regionalSummary.reduce((sum, reg) => sum + reg.totalEquipos, 0);
        const monthlyTotals = Array(12).fill(0);
        regionalSummary.forEach(reg => {
            reg.monthlyCounts.forEach((count, index) => {
                monthlyTotals[index] += count;
            });
        });
        const percentages = monthlyTotals.map(total => totalEquipos > 0 ? (total / totalEquipos) * 100 : 0);
        return { totalEquipos, monthlyTotals, percentages };
    }, [regionalSummary]);

    if (loading) {
        return <ReporteMantenimientoLoading />;
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Reporte de Cumplimiento de Mantenimientos</CardTitle>
                <CardDescription>Visualiza el progreso de los mantenimientos preventivos.</CardDescription>
                <div className="flex flex-col sm:flex-row gap-4 pt-4">
                    <Select value={String(selectedYear)} onValueChange={(val) => setSelectedYear(Number(val))}>
                        <SelectTrigger className="w-full sm:w-[180px]"><SelectValue /></SelectTrigger>
                        <SelectContent>{years.map(y => <SelectItem key={y} value={String(y)}>Año {y}</SelectItem>)}</SelectContent>
                    </Select>
                    <Select value={selectedSemester} onValueChange={(val) => setSelectedSemester(val as '1' | '2')}>
                        <SelectTrigger className="w-full sm:w-[180px]"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="1">I Semestre</SelectItem>
                            <SelectItem value="2">II Semestre</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </CardHeader>
            <CardContent>
                <Tabs defaultValue="resumen">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="resumen">Resumen por Regional</TabsTrigger>
                        <TabsTrigger value="detalle">Detalle por Sede</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="resumen" className="mt-4">
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="font-bold">REGIONAL</TableHead>
                                        <TableHead className="font-bold text-center">EQUIPOS</TableHead>
                                        {monthsToShow.map(m => <TableHead key={m} className="font-bold text-center">{monthLabels[m]}</TableHead>)}
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {regionalSummary.map(row => (
                                        <TableRow key={row.regional}>
                                            <TableCell className="font-medium">{row.regional}</TableCell>
                                            <TableCell className="text-center">{row.totalEquipos}</TableCell>
                                            {monthsToShow.map(m => <TableCell key={m} className="text-center">{row.monthlyCounts[m] > 0 ? <span className="inline-block bg-green-100 text-green-800 text-xs font-semibold px-2 py-1 rounded-full">{row.monthlyCounts[m]}</span> : 0}</TableCell>)}
                                        </TableRow>
                                    ))}
                                </TableBody>
                                 <TableRow className="bg-muted font-bold">
                                    <TableCell>TOTAL GENERAL</TableCell>
                                    <TableCell className="text-center">{grandTotals.totalEquipos}</TableCell>
                                    {monthsToShow.map(monthIndex => (
                                        <TableCell key={monthIndex} className="text-center">{grandTotals.monthlyTotals[monthIndex]}</TableCell>
                                    ))}
                                </TableRow>
                                <TableRow className="bg-blue-50 font-bold text-blue-800">
                                    <TableCell>CUMPLIMIENTO</TableCell>
                                    <TableCell></TableCell>
                                    {monthsToShow.map(monthIndex => (
                                        <TableCell key={monthIndex} className="text-center">{grandTotals.percentages[monthIndex].toFixed(1)}%</TableCell>
                                    ))}
                                </TableRow>
                            </Table>
                        </div>
                    </TabsContent>
                    
                    <TabsContent value="detalle" className="mt-4">
                        <Accordion type="single" collapsible className="w-full">
                            {Object.entries(dataByRegional).sort(([a], [b]) => a.localeCompare(b)).map(([regional, sedesInRegional]) => {
                                const regionalTotalEquipos = sedesInRegional.reduce((sum, sede) => sum + sede.cantidadEquipos, 0);
                                const regionalMonthlyTotals = Array(12).fill(0);
                                sedesInRegional.forEach(sede => {
                                    sede.monthlyCounts.forEach((count, i) => regionalMonthlyTotals[i] += count);
                                });
                                const regionalTotalGeneral = regionalMonthlyTotals.reduce((a,b) => a + b, 0);
                                const regionalCumplimiento = regionalTotalEquipos > 0 ? (regionalTotalGeneral / (regionalTotalEquipos * 2)) * 100 : 0; // Assuming 2 maintenances per year

                                return (
                                <AccordionItem value={regional} key={regional}>
                                    <AccordionTrigger>
                                        <div className="flex justify-between w-full pr-4 items-center">
                                            <span className="font-semibold">{regional}</span>
                                            <div className="flex gap-4 text-xs">
                                                <span>Equipos: <Badge>{regionalTotalEquipos}</Badge></span>
                                                <span>Ejecutados: <Badge>{regionalTotalGeneral}</Badge></span>
                                                <span>Cumplimiento: <Badge variant={regionalCumplimiento > 80 ? 'default' : 'destructive'}>{regionalCumplimiento.toFixed(1)}%</Badge></span>
                                            </div>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent>
                                        <div className="overflow-x-auto">
                                            <Table>
                                                 <TableHeader>
                                                    <TableRow>
                                                        <TableHead>SEDE</TableHead>
                                                        <TableHead className="text-center">EQUIPOS</TableHead>
                                                        {monthsToShow.map(m => <TableHead key={m} className="text-center">{monthLabels[m]}</TableHead>)}
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                     {sedesInRegional.map(row => (
                                                        <TableRow key={row.sede}>
                                                            <TableCell className="font-medium">{row.sede}</TableCell>
                                                            <TableCell className="text-center">{row.cantidadEquipos}</TableCell>
                                                            {monthsToShow.map(monthIndex => (
                                                                <TableCell key={monthIndex} className="text-center">
                                                                    {row.monthlyCounts[monthIndex] > 0 ? <span className="inline-block bg-green-100 text-green-800 text-xs font-semibold px-2 py-1 rounded-full">{row.monthlyCounts[monthIndex]}</span> : 0}
                                                                </TableCell>
                                                            ))}
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                                 <TableRow className="bg-muted font-bold">
                                                    <TableCell>TOTAL REGIONAL</TableCell>
                                                    <TableCell className="text-center">{regionalTotalEquipos}</TableCell>
                                                    {monthsToShow.map(monthIndex => (
                                                        <TableCell key={monthIndex} className="text-center">{regionalMonthlyTotals[monthIndex]}</TableCell>
                                                    ))}
                                                </TableRow>
                                            </Table>
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                                )
                            })}
                        </Accordion>
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    );
}

export function InventarioPageComponent({ categoryFilter, pageTitle, pageDescription, customColumns }: InventarioPageComponentProps) {
    const {
        equipos: inventario,
        sedes,
        loading: inventoryLoading,
        refreshProducts,
    } = useInventory();
    
    const [itemToDelete, setItemToDelete] = useState<(InventarioEquipoData & { id: string }) | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [selectedItem, setSelectedItem] = useState<(InventarioEquipoData & { id: string; dispositivosAdicionales: any[] }) | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const jsonFileInputRef = useRef<HTMLInputElement>(null);
    const csvFileInputRef = useRef<HTMLInputElement>(null);
    const [isImporting, setIsImporting] = useState(false);
    const [importProgress, setImportProgress] = useState(0);
    const [importFileName, setImportFileName] = useState("");
    const [importStatusText, setImportStatusText] = useState('Esperando...');
    const [isJsonImporting, setIsJsonImporting] = useState(false);
    const [jsonImportProgress, setJsonImportProgress] = useState(0);
    const [jsonImportFileName, setJsonImportFileName] = useState("");
    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<(InventarioEquipoData & { id: string }) | null>(null);
    const [globalFilter, setGlobalFilter] = useState('');
    const [viewMode, setViewMode] = useState<'grid' | 'table' | 'schedule'>('grid');
    const [categoryFilterState, setCategoryFilterState] = useState('Todos');
    const { toast } = useToast();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { t } = useLanguage();
    const { user, userProfile } = useAuth();
    const [isActaFormOpen, setIsActaFormOpen] = useState(false);
    const [actaInitialData, setActaInitialData] = useState<Partial<ActaData> | null>(null);
    const [isSavingActa, setIsSavingActa] = useState(false);
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [overdueMaintenance, setOverdueMaintenance] = useState<(InventarioEquipoData & { id: string })[]>([]);
    const [sedeGestion, setSedeGestion] = useState<string | null>(null);
    const [panicMode, setPanicMode] = useState(false);
    const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
    const [scheduledVisits, setScheduledVisits] = useState<(MantenimientoProgramadoData & { id: string })[]>([]);
    const [loadingSchedule, setLoadingSchedule] = useState(true);
    const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
    const [isVisitManagerOpen, setIsVisitManagerOpen] = useState(false);
    const [managingVisit, setManagingVisit] = useState<(MantenimientoProgramadoData & { id: string }) | null>(null);
    const [isEditingVisit, setIsEditingVisit] = useState(false);
    
    const [actas, setActas] = useState<ActaData[]>([]);
    const [loadingActas, setLoadingActas] = useState(true);
  
    const fetchSchedule = useCallback(async () => {
      setLoadingSchedule(true);
      const visits = await getMantenimientosProgramados();
      setScheduledVisits(visits);
      setLoadingSchedule(false);
    }, []);

    const fetchActasAndSchedule = useCallback(async () => {
        setLoadingActas(true);
        setLoadingSchedule(true);
        try {
            const [actasData, visitsData] = await Promise.all([
                getActas(),
                getMantenimientosProgramados()
            ]);
            setActas(actasData);
            setScheduledVisits(visitsData);
        } catch (error) {
            console.error("Error fetching schedule data:", error);
        } finally {
            setLoadingActas(false);
            setLoadingSchedule(false);
        }
    }, []);

    const handleOpenVisitManager = (visit: MantenimientoProgramadoData & { id: string }) => {
      setManagingVisit(visit);
      setIsEditingVisit(false);
      setIsVisitManagerOpen(true);
    };
  
    const handleUpdateVisit = async (data: Partial<MantenimientoProgramadoData>) => {
        if (!managingVisit) return;
        const result = await updateMantenimientoProgramado(managingVisit.id, data);
        if(result.success) {
            toast({ title: 'Visita Actualizada', description: 'Los cambios se han guardado.' });
            setIsEditingVisit(false);
            fetchSchedule();
        } else {
            toast({ title: 'Error', description: result.error, variant: 'destructive'});
        }
    }
  
    const handleDeleteVisit = async (id: string) => {
        const result = await deleteMaintenanceVisit(id);
        if(result.success) {
            toast({ title: 'Visita Eliminada', description: 'La visita ha sido eliminada del cronograma.' });
            setIsVisitManagerOpen(false);
            fetchSchedule();
        } else {
            toast({ title: 'Error', description: result.error, variant: 'destructive'});
        }
    }
    
    const handleCreateActaFromVisit = (equiposSeleccionados: (InventarioEquipoData & { id: string })[]) => {
      if (!equiposSeleccionados || equiposSeleccionados.length === 0) {
          toast({ title: "Sin equipos", description: "No hay equipos seleccionados para crear un acta.", variant: "destructive" });
          return;
      }
      const primerEquipo = equiposSeleccionados[0];
  
      const initialDataForActa: Partial<ActaData> = {
          nombreUsuario: primerEquipo.usuarioAsignado || '',
          cedula: primerEquipo.cedula || '',
          cargo: primerEquipo.cargo || '',
          sede: primerEquipo.ubicacion || '',
          equipos: equiposSeleccionados.map(eq => ({
              tipo: eq.tipo || '',
              marca: eq.marca || '',
              modelo: eq.modelo || '',
              serial: eq.serial || '',
              placa: eq.placa || '',
          })),
          sourceTaskId: managingVisit?.id,
      };
      
      setActaInitialData(initialDataForActa);
      setIsActaFormOpen(true);
      setIsVisitManagerOpen(false);
    };
  
    const openEditModal = useCallback((item: InventarioEquipoData & { id: string }) => {
      setEditingItem(item);
      setIsFormModalOpen(true);
    }, []);
  
    const handleOpenModal = useCallback((item: any) => {
      setSelectedItem(item);
    }, []);
  
    const defaultColumns: ColumnDef<InventarioEquipoData & { id: string }>[] = useMemo(() => [
      { id: 'select', header: ({ table }) => <Checkbox checked={table.getIsAllPageRowsSelected()} onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)} aria-label="Select all" />, cell: ({ row }) => <Checkbox checked={row.getIsSelected()} onCheckedChange={(value) => row.toggleSelected(!!value)} aria-label="Select row" onClick={(e) => e.stopPropagation()} />, enableSorting: false, enableHiding: false },
      { accessorKey: 'usuarioAsignado', header: ({ column }) => <DataTableColumnHeader column={column} title={t('assigned_user')} /> },
      { accessorKey: 'nombreEquipo', header: ({ column }) => <DataTableColumnHeader column={column} title={t('equipment_name')} />, cell: ({ row }) => <span className="font-semibold">{row.original.nombreEquipo || row.original.nombre}</span> },
      { accessorKey: 'cedula', header: ({ column }) => <DataTableColumnHeader column={column} title={t('id_document')} /> },
      { id: 'tipo', accessorKey: 'tipo', header: ({ column }) => <DataTableColumnHeader column={column} title={t('type')} /> },
      { id: 'marca', accessorKey: 'marca', header: ({ column }) => <DataTableColumnHeader column={column} title={t('brand')} /> },
      { accessorKey: 'modelo', header: ({ column }) => <DataTableColumnHeader column={column} title={t('model')} /> },
      { accessorKey: 'placa', header: ({ column }) => <DataTableColumnHeader column={column} title={t('plate')} /> },
      { accessorKey: 'serial', header: ({ column }) => <DataTableColumnHeader column={column} title={t('serial')} /> },
      {
        id: 'estado',
        accessorKey: 'estado',
        header: ({ column }) => <DataTableColumnHeader column={column} title={t('status')} />,
        cell: ({row}) => <Badge variant={row.original.estado === 'Activo' ? 'default' : 'destructive'} className={cn(row.original.estado === 'Activo' ? 'bg-green-100 text-green-700': 'bg-red-100 text-red-700' )}>{t((row.original.estado?.toLowerCase() || '') as any) || row.original.estado}</Badge>,
        filterFn: (row, id, value) => {
          if (!value) return true;
          const rowValue = row.getValue(id) as string | undefined;
          if (!rowValue) return false;
          return rowValue.toLocaleLowerCase('es').normalize("NFD").replace(/[\u0300-\u036f]/g, "") === (value as string).toLocaleLowerCase('es').normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        },
      },
       { accessorKey: 'ultimoLogin', header: ({ column }) => <DataTableColumnHeader column={column} title='Último Login' />, cell: ({row}) => row.original.ultimoLogin ? format(new Date(row.original.ultimoLogin), 'dd/MM/yyyy HH:mm') : '-' },
      { accessorKey: 'ultimoArranque', header: ({ column }) => <DataTableColumnHeader column={column} title='Último Arranque' />, cell: ({row}) => row.original.ultimoArranque ? format(new Date(row.original.ultimoArranque), 'dd/MM/yyyy HH:mm') : '-' },
      { accessorKey: 'ultimoEscaneo', header: ({ column }) => <DataTableColumnHeader column={column} title='Último Escaneo' />, cell: ({row}) => row.original.ultimoEscaneo ? format(new Date(row.original.ultimoEscaneo), 'dd/MM/yyyy HH:mm') : '-' },
      { accessorKey: 'fechaInstalacion', header: ({ column }) => <DataTableColumnHeader column={column} title='Fecha Instalación' />, cell: ({row}) => row.original.fechaInstalacion ? format(new Date(row.original.fechaInstalacion), 'dd/MM/yyyy') : '-' },
      { accessorKey: 'padreId', header: ({ column }) => <DataTableColumnHeader column={column} title='Equipo Asociado (Padre)' /> },
      { accessorKey: 'imei', header: ({ column }) => <DataTableColumnHeader column={column} title='IMEI' /> },
      { accessorKey: 'pin', header: ({ column }) => <DataTableColumnHeader column={column} title='PIN' /> },
      { accessorKey: 'correo_asociado', header: ({ column }) => <DataTableColumnHeader column={column} title='Correo Asociado' /> },
      {
        accessorKey: 'dispositivosAdicionales',
        header: t('peripherals'),
        cell: ({ row }) => {
          const dispositivos = row.original.dispositivosAdicionales;
          if (!dispositivos || dispositivos.length === 0) {
            return <span className="text-muted-foreground">-</span>;
          }
          return (
            <span className="text-xs">
              {dispositivos.map(d => t((d.tipo || '') as any) || d.tipo).join(', ')}
            </span>
          );
        },
      },
      {
        id: 'regional',
        accessorKey: 'regional',
        header: ({ column }) => <DataTableColumnHeader column={column} title={t('regional')} />,
        filterFn: (row, id, value) => {
          if (!value || value === 'Todos') return true;
          const rowValue = row.getValue(id) as string | undefined;
          if (!rowValue) return false;
          return rowValue.toLocaleLowerCase('es').normalize("NFD").replace(/[\u0300-\u036f]/g, "") === (value as string).toLocaleLowerCase('es').normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        },
      },
      { id: 'area', accessorKey: 'area', header: ({ column }) => <DataTableColumnHeader column={column} title={t('area')} /> },
      {
          id: 'ubicacion',
          accessorKey: 'ubicacion',
          header: ({ column }) => <DataTableColumnHeader column={column} title={t('location')} />,
          filterFn: (row, id, value) => {
              if (!value || value === 'Todos') return true;
              const rowValue = row.getValue(id) as string | undefined;
              if (!rowValue) return false;
              // Case-insensitive and accent-insensitive comparison
              const normalizedRowValue = rowValue.toLocaleLowerCase('es').normalize("NFD").replace(/[\u0300-\u036f]/g, "");
              const normalizedFilterValue = (value as string).toLocaleLowerCase('es').normalize("NFD").replace(/[\u0300-\u036f]/g, "");
              return normalizedRowValue === normalizedFilterValue;
          },
      },
       { accessorKey: 'fechaCompra', header: ({ column }) => <DataTableColumnHeader column={column} title={t('purchase_date')} />, cell: ({row}) => row.original.fechaCompra ? format(new Date(row.original.fechaCompra), 'dd/MM/yyyy') : '-' },
      { accessorKey: 'fechaGarantia', header: ({ column }) => <DataTableColumnHeader column={column} title={t('warranty_expiration')} />, cell: ({row}) => row.original.fechaGarantia ? format(new Date(row.original.fechaGarantia), 'dd/MM/yyyy') : '-' },
      { accessorKey: 'ip', header: ({ column }) => <DataTableColumnHeader column={column} title={t('ip_address')} /> },
      { id: 'actions', enableHiding: false, cell: ({ row }) => (
          <div className="flex justify-end items-center">
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><span className="sr-only">Abrir menú</span><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => handleOpenModal(row.original)}><Eye className="mr-2 h-4 w-4"/>Ver Detalles</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => openEditModal(row.original)}><Pencil className="mr-2 h-4 w-4"/>Editar</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setItemToDelete(row.original)} className="text-destructive focus:text-destructive"><Trash2 className="mr-2 h-4 w-4" /> Eliminar</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
          </div>
        ),
      },
    ], [t, handleOpenModal, openEditModal]);

    const columns = useMemo(() => customColumns || defaultColumns, [customColumns, defaultColumns]);
    const defaultColumnOrder = useMemo(() => columns.map(c => c.id!).filter(Boolean), [columns]);
  
    const getInitialState = useCallback(() => {
      // This function runs only once on the client
      if (typeof window !== 'undefined') {
          try {
              const saved = localStorage.getItem(TABLE_STATE_KEY);
              const parsed = saved ? JSON.parse(saved) : {};
              return {
                  sorting: parsed.sorting || [],
                  columnFilters: parsed.columnFilters || [],
                  columnVisibility: parsed.columnVisibility || {},
              };
          } catch (e) {
              console.error("Failed to parse table state:", e);
          }
      }
      return { sorting: [], columnFilters: [], columnVisibility: {} };
    }, []);
  
    const getInitialColumnOrder = useCallback(() => {
      if (typeof window !== 'undefined') {
          try {
              const saved = localStorage.getItem(TABLE_STATE_KEY);
              const parsed = saved ? JSON.parse(saved) : {};
              const allColumnIds = new Set(defaultColumnOrder);
              const savedOrder = Array.isArray(parsed.columnOrder) ? parsed.columnOrder : defaultColumnOrder;
              const validatedOrder = savedOrder.filter((id: string) => allColumnIds.has(id));
              const missingIds = defaultColumnOrder.filter(id => !validatedOrder.includes(id));
              return [...validatedOrder, ...missingIds];
          } catch (e) {
              console.error("Failed to parse column order:", e);
          }
      }
      return defaultColumnOrder;
    }, [defaultColumnOrder]);
  
    const [sorting, setSorting] = useState<SortingState>(getInitialState().sorting);
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>(getInitialState().columnFilters);
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(getInitialState().columnVisibility);
    const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
    const [columnOrder, setColumnOrder] = useState<string[]>(getInitialColumnOrder);
    const [isMultiDeleteOpen, setIsMultiDeleteOpen] = useState(false);

    useEffect(() => {
      const state = { sorting, columnFilters, columnVisibility, columnOrder, rowSelection };
      localStorage.setItem(TABLE_STATE_KEY, JSON.stringify(state));
    }, [sorting, columnFilters, columnVisibility, columnOrder, rowSelection]);

    const fetchOverdue = useCallback(async () => {
      const result = await checkOverdueMaintenance();
      if(result?.success) {
          setOverdueMaintenance(result.overdueItems || []);
          if (result.overdueItems && result.overdueItems.length > 0) {
              setPanicMode(true);
          }
      }
    }, []);
  
    useEffect(() => {
        const search = searchParams.get('search');
        if (search) {
            setGlobalFilter(search);
        }
        const view = searchParams.get('view');
        if (view === 'schedule' && viewMode !== 'schedule') {
            setViewMode('schedule');
        }
        fetchOverdue();
        fetchActasAndSchedule();
    }, [searchParams, fetchOverdue, fetchActasAndSchedule, viewMode]);
  
    const uniqueEstados = useMemo(() => ['Todos', ...Array.from(new Set((inventario || []).map(item => item.estado).filter(Boolean))).sort()], [inventario]);
  
    const filteredData = useMemo(() => {
      let data = inventario || [];
  
      if (categoryFilter) {
        data = data.filter(item => item.category === categoryFilter);
      } else if (categoryFilterState !== 'Todos') {
          const lowerCaseCategory = categoryFilterState.toLowerCase();
          const computerTypes = ['laptop', 'portatil', 'escritorio', 'todo en uno', 'cpu'];
  
          switch (lowerCaseCategory) {
              case 'computadores':
                  data = data.filter(p => computerTypes.includes((p.tipo || '').toLowerCase()));
                  break;
              case 'impresoras':
                   data = data.filter(p => (p.tipo || '').toLowerCase().includes('impresora'));
                   break;
              case 'escáneres':
                   data = data.filter(p => (p.tipo || '').toLowerCase().includes('escaner'));
                   break;
              case 'monitores':
                   data = data.filter(p => (p.tipo || '').toLowerCase().includes('monitor'));
                   break;
          }
      } else if (!categoryFilter) {
        // Default view for general inventory: exclude telecomunicaciones
        data = data.filter(item => item.category !== 'Telecomunicaciones');
      }
      return data;
    }, [inventario, categoryFilter, categoryFilterState]);
  
    const table = useReactTable({
      data: filteredData,
      columns,
      globalFilterFn: customGlobalFilterFn,
      onSortingChange: setSorting,
      onColumnFiltersChange: setColumnFilters,
      getCoreRowModel: getCoreRowModel(),
      getPaginationRowModel: getPaginationRowModel(),
      getSortedRowModel: getSortedRowModel(),
      getFilteredRowModel: getFilteredRowModel(),
      onRowSelectionChange: setRowSelection,
      onColumnVisibilityChange: setColumnVisibility,
      onColumnOrderChange: setColumnOrder,
      state: { sorting, columnFilters, rowSelection, columnVisibility, globalFilter: globalFilter, columnOrder },
      onGlobalFilterChange: setGlobalFilter,
    });
  
    const selectedRegional = table.getColumn('regional')?.getFilterValue() as string | undefined;
  
    useEffect(() => {
      table.getColumn('ubicacion')?.setFilterValue(undefined);
    }, [selectedRegional, table]);
  
    const uniqueRegionalesOptions = useMemo(() => {
      const options = regions.flatMap(region => {
        if (region.subRegions) {
          return region.subRegions.map(sub => ({ label: sub.name, value: sub.name }));
        }
        if (region.slug !== 'general' && region.slug !== 'oficina-central' && region.slug !== 'bogota' ) {
          return [{ label: region.name, value: region.name }];
        }
        return [];
      }).flat();
  
      options.sort((a, b) => a.label.localeCompare(b.label));
  
      return [
        { value: 'Todos', label: 'Todas las Regionales' },
        ...options,
      ];
    }, []);
  
    const uniqueSedesOptions = useMemo(() => {
      let municipios: string[] = [];
  
      const subregionMap: Record<string, string[]> = {
          'BOLIVAR NORTE': bolivarNorteMunicipios,
          'BOLIVAR CENTRO': bolivarCentroMunicipios,
          'BOLIVAR SUR': bolivarSurMunicipios,
          'ATLÁNTICO': atlanticoMunicipios,
          'MAGDALENA': magdalenaMunicipios,
          'SUCRE': sucreMunicipios,
          'CÓRDOBA BAJO SINÚ': cordobaBajoSinuMunicipios,
          'CÓRDOBA ALTO SINÚ': cordobaAltoSinuMunicipios,
      };
  
      if (selectedRegional && selectedRegional !== 'Todos') {
          const municipiosForRegion = subregionMap[selectedRegional.toUpperCase()];
          if(municipiosForRegion) {
              municipios = municipiosForRegion;
          } else {
              // Fallback for regions that are not subregions
              municipios = (sedes || [])
                  .filter(s => s.regional?.toUpperCase() === selectedRegional.toUpperCase())
                  .map(s => s.municipio);
          }
      } else {
          municipios = [...new Set((sedes || []).map(s => s.municipio).filter(Boolean))];
      }
  
      return [
          { value: 'Todos', label: 'Todas las Sedes' },
          ...[...new Set(municipios)].filter(Boolean).sort().map(m => ({ value: m, label: m }))
      ];
    }, [sedes, selectedRegional]);
  
    const handleClearFilters = () => {
      setGlobalFilter('');
      table.resetColumnFilters();
    };
  
    const prepareDataForExport = (data: (InventarioEquipoData & { id: string })[]) => {
        const mainMappings: Record<string, keyof InventarioEquipoData> = {
            'Usuario': 'usuarioAsignado',
            'Cedula': 'cedula',
            'Correo Electronico Responsable': 'email',
            'Regional': 'regional',
            'Sede': 'ubicacion',
            'Area': 'area',
            'Tipo de Activo': 'tipo',
            'Categoria': 'category',
            'Nombre Equipo': 'nombreEquipo',
            'Placa de Inventario': 'placa',
            'No Serial': 'serial',
            'Fabricante': 'marca',
            'Modelo': 'modelo',
            'Fecha Compra': 'fechaCompra',
            'Garantia': 'fechaGarantia',
            'Tamaño de Disco': 'discoDuro',
            'Processor Type': 'processorType',
            'Memoria': 'memoria',
            'Sistema operativo': 'sistemaOperativo',
            'IP': 'ip',
            'Mac Addrress': 'macAddress',
            'Observaciones': 'observaciones',
            'Equipo Asociado': 'padreId',
            'Ultimo login': 'ultimoLogin',
            'Last Boot Time': 'ultimoArranque',
            'Last Scan Time': 'ultimoEscaneo',
            'Install Date': 'fechaInstalacion',
            'Estado': 'estado',
            'IMEI': 'imei',
            'PIN': 'pin',
            'Correo Asociado': 'correo_asociado'
        };
  
        const dataToExport = data.map(equipo => {
            const row: Record<string, any> = {};
  
            for (const header of mainHeadersOrdered) {
                const key = mainMappings[header];
                if (key) {
                    let value = equipo[key];
                    if ((key === 'fechaCompra' || key === 'fechaGarantia' || key === 'fechaInstalacion' || key === 'ultimoLogin' || key === 'ultimoArranque' || key === 'ultimoEscaneo') && value) {
                        try {
                            row[header] = format(new Date(value as string), 'yyyy-MM-dd');
                        } catch {
                            row[header] = value;
                        }
                    } else {
                        row[header] = value || '';
                    }
                }
            }
  
            const allPeripherals = equipo.dispositivosAdicionales || [];
  
            perifericosConfig.forEach(config => {
                const periferico = allPeripherals.find(p => p.tipo?.trim().toLowerCase() === config.tipo.trim().toLowerCase());
                Object.entries(config.headers).forEach(([header, key]) => {
                    row[header] = periferico ? (periferico as any)[key] || '' : '';
                });
            });
  
            return row;
        });
  
        return dataToExport;
    };
  
    const { globalFilter: currentTableFilter, columnFilters: currentColumnFilters } = table.getState();
    const isFiltered = !!currentTableFilter || currentColumnFilters.length > 0;
    const selectedCount = Object.keys(rowSelection).length;
  
    const kpiStats = useMemo(() => {
      const dataToCalculate = table.getFilteredRowModel().rows.map(row => row.original);
      const total = dataToCalculate.length;
      let asignados = 0;
      let bodega = 0;
      let mantenimiento = 0;
  
      dataToCalculate.forEach(item => {
          const est = (item.estado || '').toUpperCase();
  
          if (est === 'ASIGNADO' || est === 'ACTIVO') {
              asignados++;
          } else if (est.includes('BODEGA')) {
              bodega++;
          } else if (est.includes('MANTENIMIENTO') || est.includes('REPARACION') || est.includes('EN REPARACIÓN')) {
              mantenimiento++;
          }
      });
  
      return { total, asignados, bodega, enMantenimiento: mantenimiento };
    }, [table.getFilteredRowModel().rows]);
  
    const kpiTotalDescription = isFiltered
      ? `de ${inventario?.length || 0} activos en total`
      : `${inventario?.length || 0} activos en total`;
  
    const handleDelete = async () => {
      if (!itemToDelete) return;
      setIsDeleting(true);
      const result = await deleteInventarioEquipo(itemToDelete.id!);
      if (result.success) {
        toast({ title: "Éxito", description: "El equipo ha sido eliminado del inventario." });
        refreshProducts();
      } else {
        toast({ title: "Error", description: result.error, variant: "destructive" });
      }
      setIsDeleting(false);
      setItemToDelete(null);
    };
  
    const confirmDeleteMultiple = async () => {
        setIsDeleting(true);
        const idsToDelete = table.getSelectedRowModel().rows.map(row => row.original.id);
        const result = await deleteMultipleInventarioEquipos(idsToDelete);
         if (result.success) {
            toast({ title: "Éxito", description: `${result.deletedCount} equipos han sido eliminados.` });
            refreshProducts();
            setRowSelection({});
        } else {
            toast({ title: "Error", description: result.error, variant: "destructive" });
        }
        setIsDeleting(false);
        setIsMultiDeleteOpen(false);
    };
  
    const openNewModal = () => {
      setEditingItem(null);
      setIsFormModalOpen(true);
    };
  
    const handleFormSuccess = () => {
      setIsFormModalOpen(false);
      setEditingItem(null);
      refreshProducts();
    };
  
    const handleExportCsv = () => {
      const datos = table.getFilteredRowModel().rows.map(row => row.original);
      if (datos.length === 0) {
        const csv = Papa.unparse({
            fields: allExportHeaders,
            data: []
        }, { delimiter: ";" });
        const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
        saveAs(blob, `inventario_plantilla_${new Date().toISOString().split('T')[0]}.csv`);
        toast({ title: "Plantilla de inventario exportada", description: "El archivo contiene solo las cabeceras.", variant: "default" });
        return;
      }
  
      const dataToExport = prepareDataForExport(datos);
  
      const csv = Papa.unparse(dataToExport, {
          columns: allExportHeaders,
          delimiter: ";",
          header: true,
      });
  
      const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
      saveAs(blob, `inventario_export_${new Date().toISOString().split('T')[0]}.xlsx`);
    };
  
    const handleExportExcel = () => {
      const datos = table.getFilteredRowModel().rows.map(row => row.original);
      if (datos.length === 0) {
          const worksheet = XLSX.utils.aoa_to_sheet([allExportHeaders]);
          const workbook = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(workbook, worksheet, "Inventario");
          XLSX.writeFile(workbook, `inventario_plantilla_${new Date().toISOString().split('T')[0]}.xlsx`);
          toast({ title: "Plantilla de inventario exportada", description: "El archivo contiene solo las cabeceras.", variant: "default" });
          return;
      }
  
      const dataToExport = prepareDataForExport(datos);
  
      const worksheet = XLSX.utils.json_to_sheet(dataToExport, { header: allExportHeaders });
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Inventario");
      XLSX.writeFile(workbook, `inventario_export_${new Date().toISOString().split('T')[0]}.xlsx`);
    };
  
    const handleImportClick = () => {
      fileInputRef.current?.click();
    };
  
    const handleJsonImportClick = () => {
      jsonFileInputRef.current?.click();
    };
  
    const handleCsvImportClick = () => {
      csvFileInputRef.current?.click();
    };
  
    const handleCsvFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;
  
      setImportFileName(file.name);
      setIsImporting(true);
      setImportProgress(0);
      setImportStatusText('Leyendo archivo CSV...');
  
      Papa.parse(file, {
          header: true,
          skipEmptyLines: true,
          delimiter: ';',
          complete: async (results) => {
              try {
                  setImportStatusText(`Procesando ${results.data.length} filas...`);
  
                  const limpiar = (val: any): string | undefined => {
                      if (!val || typeof val !== 'string' || val.trim() === '' || ['nan', 'ninguna', 'no tiene', 'n/a', 'ninguno'].includes(val.trim().toLowerCase())) return undefined;
                      return val.trim();
                  };
  
                  const allItemsToUpload: InventarioEquipoData[] = [];
                  const allDocIds = new Set<string>();
  
                  for (const [index, row] of (results.data as any[]).entries()) {
                      setImportProgress((index / results.data.length) * 50);
  
                      const typedRow = row as Record<string, string>;
  
                      // --- A. PROCESAR EQUIPO PADRE ---
                      let serialPadre = limpiar(typedRow['No Serial']);
                      let placaPadre = limpiar(typedRow['Placa de Inventario']);
  
                      if (!serialPadre && !placaPadre) {
                          console.warn(`⚠️ Fila ${index + 2} omitida: Se requiere 'No Serial' o 'Placa de Inventario'.`);
                          continue;
                      }
  
                      const docIdPadre = (placaPadre || serialPadre)!.replace(/[^a-zA-Z0-9-_]/g, '').trim();
                      if (!docIdPadre || allDocIds.has(docIdPadre)) {
                          console.warn(`⚠️ Fila ${index + 2} omitida: ID de documento duplicado o inválido.`);
                          continue;
                      }
                      allDocIds.add(docIdPadre);
  
                      const dataPadre: InventarioEquipoData = {
                          placa: placaPadre,
                          serial: serialPadre,
                          tipo: limpiar(typedRow['Tipo de Activo']) || 'Equipo Principal',
                          nombreEquipo: limpiar(typedRow['Nombre']) || `${limpiar(typedRow['Tipo de Activo'])} ${limpiar(typedRow['Fabricante'])}`,
                          marca: limpiar(typedRow['Fabricante']),
                          modelo: limpiar(typedRow['Modelo']),
                          usuarioAsignado: limpiar(typedRow['Usuario']),
                          cedula: limpiar(typedRow['Cedula']),
                          email: limpiar(typedRow['Correo Electronico Responsable']),
                          regional: limpiar(typedRow['Regional']),
                          ubicacion: limpiar(typedRow['Sede']),
                          area: limpiar(typedRow['Area']),
                          discoDuro: limpiar(typedRow['Tamaño de Disco']),
                          processorType: limpiar(typedRow['Processor Type']),
                          memoria: limpiar(typedRow['Memoria']),
                          sistemaOperativo: limpiar(typedRow['Sistema operativo']),
                          estado: 'ASIGNADO',
                          padreId: null,
                          createdAt: new Date(),
                      };
                      allItemsToUpload.push(dataPadre);
  
                      // --- B. PROCESAR PERIFÉRICOS (HIJOS) ---
                      for (const p of perifericosConfig) {
                           const headers = p.headers as Record<string, keyof DispositivoAdicionalData>;
                           const serialKey = Object.keys(headers).find(h => h.toLowerCase().includes('serial'))!;
                           const modeloKey = Object.keys(headers).find(h => h.toLowerCase().includes('modelo') || h === 'Teléfono IP')!;
                           const marcaKey = Object.keys(headers).find(h => h.toLowerCase().includes('marca'))!;
                           const placaKey = Object.keys(headers).find(h => h.toLowerCase().includes('placa'))!;
  
                           let serialHijo = limpiar(typedRow[serialKey]);
                           let modeloHijo = limpiar(typedRow[modeloKey]);
                           let placaHijo = limpiar(typedRow[placaKey]);
  
                           if (serialHijo || placaHijo) {
                              const docIdHijo = (placaHijo || serialHijo)!.replace(/[^a-zA-Z0-9-_]/g, '').trim();
                              if (!docIdHijo || allDocIds.has(docIdHijo)) continue;
                              allDocIds.add(docIdHijo);
  
                              const dataHijo: InventarioEquipoData = {
                                  serial: serialHijo,
                                  placa: placaHijo,
                                  tipo: p.tipo,
                                  marca: limpiar(typedRow[marcaKey]),
                                  modelo: modeloHijo,
                                  nombreEquipo: `${p.tipo} ${limpiar(typedRow[marcaKey]) || ''}`.trim(),
                                  padreId: docIdPadre, // Vinculación clave
                                  estado: 'ASIGNADO',
                                  // Hereda datos del padre
                                  usuarioAsignado: dataPadre.usuarioAsignado,
                                  cedula: dataPadre.cedula,
                                  email: dataPadre.email,
                                  regional: dataPadre.regional,
                                  ubicacion: dataPadre.ubicacion,
                                  area: dataPadre.area,
                                  createdAt: new Date(),
                              };
                              allItemsToUpload.push(dataHijo);
                           }
                      }
                  }
  
                  setImportProgress(50);
                  setImportStatusText(`Enviando ${allItemsToUpload.length} registros a la base de datos...`);
  
                  const result = await importInventarioEquipos(allItemsToUpload);
  
                  if (result.success) {
                      setImportProgress(100);
                      setImportStatusText('¡Completado!');
                      toast({ title: "Importación CSV Exitosa", description: `${result.updatedCount || 0} activos procesados. Omitidos: ${result.skippedCount || 0}.` });
                      await refreshProducts();
                      table.setPageIndex(0);
                  } else {
                      throw new Error(result.error);
                  }
  
              } catch (error: any) {
                  console.error("Error processing CSV data:", error);
                  toast({ title: "Error de Procesamiento", description: error.message, variant: "destructive" });
              } finally {
                  setTimeout(() => setIsImporting(false), 2000);
                  if (event.target) event.target.value = '';
              }
          },
          error: (error: Error) => {
              toast({ title: "Error al leer archivo CSV", description: error.message, variant: "destructive" });
              setIsImporting(false);
          }
      });
    };
  
    const handleJsonFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;
  
      setJsonImportFileName(file.name);
      setIsJsonImporting(true);
      setJsonImportProgress(0);
      setImportStatusText('Leyendo archivo JSON...');
  
      const reader = new FileReader();
      reader.onload = async (evt) => {
          try {
              const fileContent = evt.target!.result as string;
              const items = JSON.parse(fileContent);
  
              if (!Array.isArray(items)) {
                  throw new Error("El archivo JSON debe contener un array de objetos.");
              }
  
              setJsonImportProgress(25);
              setImportStatusText(`Enviando ${items.length} documentos...`);
  
              const batchSize = 400;
              let total = 0;
  
              for (let i = 0; i < items.length; i += batchSize) {
                  const chunk = items.slice(i, i + batchSize);
                  const batch = writeBatch(db);
  
                  chunk.forEach((item: any) => {
                      if (item.collection && item.docId && item.data) {
                          const docRef = doc(db, item.collection, item.docId);
                          batch.set(docRef, item.data);
                      }
                  });
  
                  await batch.commit();
                  total += chunk.length;
                  setJsonImportProgress(25 + (total / items.length) * 75);
                  setImportStatusText(`Subidos ${total} de ${items.length} documentos...`);
              }
  
              setJsonImportProgress(100);
              setImportStatusText('¡Completado!');
              toast({ title: "Importación JSON Exitosa", description: `${total} documentos fueron procesados.` });
              await refreshProducts();
  
          } catch (error: any) {
              console.error("Error importing JSON:", error);
              toast({ title: "Error de Importación JSON", description: error.message, variant: "destructive" });
          } finally {
              setTimeout(() => setIsJsonImporting(false), 2000);
              if (event.target) event.target.value = '';
          }
      };
      reader.readAsText(file);
    };
  
    const handleSedeClick = (sede: string) => {
      setGlobalFilter(sede);
      setViewMode('grid');
    };
  
    const handleScan = (code: string) => {
      setGlobalFilter(code);
      setIsScannerOpen(false);
      toast({ title: "Código Escaneado", description: `Buscando activo con serial/placa: ${code}`});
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
  
    const sensors = useSensors(
      useSensor(PointerSensor),
      useSensor(KeyboardSensor, {
        coordinateGetter: sortableKeyboardCoordinates,
      })
    );
  
    function handleDragEnd(event: DragEndEvent) {
      const { active, over } = event;
      if (active && over && active.id !== over.id) {
        setColumnOrder((currentOrder) => {
          const oldIndex = currentOrder.indexOf(active.id as string);
          const newIndex = currentOrder.indexOf(over.id as string);
          return arrayMove(currentOrder, oldIndex, newIndex);
        });
      }
    }
  
    const onSuccess = useCallback(() => {
      refreshProducts();
      handleOpenModal(null);
    }, [refreshProducts, handleOpenModal]);
  
    return (
      <div className="flex h-full overflow-hidden">
          <div className={cn("flex-grow p-6 overflow-y-auto transition-all duration-300 ease-in-out", selectedItem ? "pr-0" : "pr-6")}>
            <PageHeader
                title={t(pageTitle || 'general_inventory_title' as any)}
                description={t(pageDescription || 'general_inventory_description' as any)}
            >
              <div className="flex items-center gap-2">
                  <Button size="sm" onClick={() => openNewModal()}>
                      <PlusCircle className="mr-2 h-4 w-4"/>
                      {t('new_equipment')}
                  </Button>
              </div>
            </PageHeader>
            <Tabs defaultValue="grid" value={viewMode} onValueChange={(value) => setViewMode(value as any)}>
                <div className="toolbar-container sticky top-0 z-10 bg-background/95 backdrop-blur-sm -mx-6 px-6 py-4 mb-4 flex flex-col md:flex-row gap-4 items-center border-b">
                  <div className="relative flex-grow">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                      <Input id="txtBuscador" className="pl-10 h-12 w-full" placeholder="Buscar por Serial, Placa, Responsable o Modelo..." value={globalFilter} onChange={(e) => setGlobalFilter(e.target.value)} />
                      <Button variant="ghost" size="icon" className="absolute right-2 top-1/2 -translate-y-1/2" onClick={() => setIsScannerOpen(true)}><BarcodeIcon className="h-5 w-5"/></Button>
                  </div>
                   <TabsList>
                      <TabsTrigger value="grid"><LayoutGrid className="h-4 w-4" /></TabsTrigger>
                      <TabsTrigger value="table"><List className="h-4 w-4" /></TabsTrigger>
                      <TabsTrigger value="schedule">
                          <Calendar className="h-4 w-4" />
                          {overdueMaintenance.length > 0 && <span className="relative flex h-2 w-2 ml-1.5"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span><span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span></span>}
                      </TabsTrigger>
                  </TabsList>
                  <div className="flex flex-col sm:flex-row items-center gap-2">
                      <Button onClick={handleClearFilters} variant="secondary" className="h-12">Limpiar Filtros</Button>
                  </div>
                </div>
                 <div className="mb-4">
                   <div className="flex items-center gap-2 mb-4">
                       <Select onValueChange={(value) => table.getColumn('estado')?.setFilterValue(value === 'Todos' ? undefined : value)}><SelectTrigger className="h-9 w-auto min-w-[150px]"><SelectValue placeholder="📋 Todos los Estados" /></SelectTrigger><SelectContent>{uniqueEstados.map(s => <SelectItem key={s} value={s}>{s === 'Todos' ? '📋 Todos los Estados' : (t((s?.toLowerCase() || '') as any) || s)}</SelectItem>)}</SelectContent></Select>
                      <Select onValueChange={(value) => table.getColumn('regional')?.setFilterValue(value === 'Todos' ? undefined : value)}><SelectTrigger className="h-9 w-auto min-w-[180px]"><SelectValue placeholder="🌍 Todas las Regionales" /></SelectTrigger><SelectContent>{uniqueRegionalesOptions.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent></Select>
                      <Select onValueChange={(value) => table.getColumn('ubicacion')?.setFilterValue(value === 'Todos' ? undefined : value)} disabled={!selectedRegional}><SelectTrigger className="h-9 w-auto min-w-[180px]"><SelectValue placeholder="📍 Todas las Sedes" /></SelectTrigger><SelectContent><ScrollArea className="h-60">{uniqueSedesOptions.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</ScrollArea></SelectContent></Select>
                       {!categoryFilter && (
                        <Select onValueChange={setCategoryFilterState} value={categoryFilterState}>
                            <SelectTrigger className="h-9 flex-1 min-w-[150px]"><SelectValue placeholder="Categoría"/></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Todos">Todos los Equipos</SelectItem>
                                <SelectItem value="Computadores">Computadores</SelectItem>
                                <SelectItem value="Impresoras">Impresoras</SelectItem>
                                <SelectItem value="Escáneres">Escáneres</SelectItem>
                                <SelectItem value="Monitores">Monitores</SelectItem>
                            </SelectContent>
                        </Select>
                      )}
                   </div>
                   <div className="kpi-grid">
                      <KpiCard title="Total" value={kpiStats.total} description={kpiTotalDescription} icon={Boxes} colorClass="text-blue-500" />
                      <KpiCard title="Asignados" value={kpiStats.asignados} icon={User} colorClass="text-green-500" />
                      <KpiCard title="En Bodega" value={kpiStats.bodega} icon={Package} colorClass="text-gray-500" />
                      <KpiCard title="En Taller" value={kpiStats.enMantenimiento} icon={Wrench} colorClass="text-orange-500" />
                   </div>
                </div>
                <TabsContent value="grid">
                   {inventoryLoading ? <div className="loader-container"><div className="spinner"></div></div> : (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
                          {table.getRowModel().rows.length > 0 ? (
                              table.getRowModel().rows.map(row => (
                                  <EquipoCard key={row.id} equipo={row.original} onSelect={() => handleOpenModal(row.original)} />
                              ))
                          ) : (
                            <EmptyState onClearFilters={handleClearFilters} />
                          )}
                      </div>
                      <CardFooter className="sticky bottom-0 bg-background/80 backdrop-blur-sm flex items-center justify-between py-2 border-t mt-4 -mx-6 -mb-6 px-6">
                        <div className="text-xs text-muted-foreground">{t('selected_rows', table.getFilteredSelectedRowModel().rows.length, table.getFilteredRowModel().rows.length)}</div>
                        <div className="flex items-center space-x-2">
                            <Select value={`${table.getState().pagination.pageSize}`} onValueChange={(value) => { table.setPageSize(Number(value)) }}><SelectTrigger className="h-8 w-[70px] text-xs"><SelectValue placeholder={table.getState().pagination.pageSize} /></SelectTrigger><SelectContent side="top">{[10, 25, 50, 100, 500, 1000].map(pageSize => (<SelectItem key={pageSize} value={`${pageSize}`}>{pageSize}</SelectItem>))}</SelectContent></Select>
                            <p className="text-xs">{t('page_x_of_y', table.getState().pagination.pageIndex + 1, table.getPageCount())}</p>
                            <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>{t('previous')}</Button>
                            <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>{t('next')}</Button>
                        </div>
                      </CardFooter>
                    </>
                  )}
                </TabsContent>
                <TabsContent value="table">
                    <Card>
                         <div className="p-4 border-b">
                              <div className="flex flex-col sm:flex-row gap-2">
                                  <div className="ml-auto flex items-center">
                                      <DataTableViewOptions table={table} />
                                  </div>
                              </div>
                           </div>
                        <CardContent className="p-0">
                          <div className="table-responsive">
                              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                                  <Table className="text-xs">
                                      <TableHeader className="sticky top-0 bg-background z-10">
                                          {table.getHeaderGroups().map(headerGroup => (
                                              <TableRow key={headerGroup.id}>
                                                  <SortableContext items={columnOrder} strategy={horizontalListSortingStrategy}>
                                                      {headerGroup.headers.map(header => (
                                                          <DraggableColumnHeader key={header.id} header={header} />
                                                      ))}
                                                  </SortableContext>
                                              </TableRow>
                                          ))}
                                      </TableHeader>
                                      <TableBody>
                                          {inventoryLoading ? (
                                              <TableRow>
                                                <TableCell colSpan={columns.length} className="h-24 text-center">
                                                  <div className="loader-container"><div className="spinner"></div></div>
                                                </TableCell>
                                              </TableRow>
                                          ) : table.getRowModel().rows.length > 0 ? (
                                              table.getRowModel().rows.map(row => (
                                                  <TableRow key={row.id} data-state={row.getIsSelected() && "selected"} onClick={() => handleOpenModal(row.original)} className="cursor-pointer h-12">
                                                      {row.getVisibleCells().map(cell => (
                                                          <TableCell key={cell.id} className="px-2 py-1">{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                                                      ))}
                                                  </TableRow>
                                              ))
                                          ) : (
                                              <TableRow>
                                                  <TableCell colSpan={columns.length} className="h-64">
                                                      <EmptyState onClearFilters={handleClearFilters} />
                                                  </TableCell>
                                              </TableRow>
                                          )}
                                      </TableBody>
                                  </Table>
                              </DndContext>
                            </div>
                        </CardContent>
                        <CardFooter className="sticky bottom-0 bg-card z-10 flex items-center justify-between py-2 border-t">
                              <div className="text-xs text-muted-foreground">{t('selected_rows', table.getFilteredSelectedRowModel().rows.length, table.getFilteredRowModel().rows.length)}</div>
                              <div className="flex items-center space-x-2">
                                  <Select value={`${table.getState().pagination.pageSize}`} onValueChange={(value) => { table.setPageSize(Number(value)) }}><SelectTrigger className="h-8 w-[70px] text-xs"><SelectValue placeholder={table.getState().pagination.pageSize} /></SelectTrigger><SelectContent side="top">{[10, 25, 50, 100, 500, 1000].map(pageSize => (<SelectItem key={pageSize} value={`${pageSize}`}>{pageSize}</SelectItem>))}</SelectContent></Select>
                                  <p className="text-xs">{t('page_x_of_y', table.getState().pagination.pageIndex + 1, table.getPageCount())}</p>
                                  <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>{t('previous')}</Button>
                                  <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>{t('next')}</Button>
                              </div>
                        </CardFooter>
                    </Card>
                </TabsContent>
                 <TabsContent value="schedule" className="mt-4 space-y-4">
                     <div className="flex justify-end">
                       <Dialog open={isScheduleModalOpen} onOpenChange={setIsScheduleModalOpen}>
                         <DialogTrigger asChild>
                             <Button>
                                 <PlusCircle className="mr-2 h-4 w-4" /> Programar Nueva Visita
                             </Button>
                         </DialogTrigger>
                         <DialogContent className="max-w-2xl">
                             <DialogHeader>
                                 <DialogTitle>Programar Visita de Mantenimiento</DialogTitle>
                                 <DialogDescription>Define los detalles de la visita para añadirla al cronograma.</DialogDescription>
                             </DialogHeader>
                             <ScheduleVisitForm onSuccess={() => { setIsScheduleModalOpen(false); fetchSchedule(); }} />
                         </DialogContent>
                       </Dialog>
                    </div>
                    <MaintenanceSchedule
                      equipos={inventario || []}
                      onSedeClick={handleSedeClick}
                      onVisitClick={handleOpenVisitManager}
                      panicMode={panicMode}
                      overdueItems={overdueMaintenance.map(item => item.id)}
                      scheduledVisits={scheduledVisits}
                      loadingSchedule={loadingSchedule}
                    />
                     <div className="mt-6">
                        <MaintenanceReportTable equipos={inventario || []} sedes={sedes || []} actas={actas} loading={loadingActas} />
                    </div>
                </TabsContent>
            </Tabs>
          </div>
          <motion.div
              initial={{ x: "100%" }}
              animate={{ x: selectedItem ? "0%" : "100%" }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
              className="fixed inset-y-0 right-0 z-50 w-full lg:w-1/3 bg-background shadow-2xl border-l overflow-y-auto"
          >
              {selectedItem && (
                   <ViewModeDisplay
                      item={selectedItem}
                      onSuccess={onSuccess}
                      onClose={() => setSelectedItem(null)}
                  />
              )}
          </motion.div>
           <Dialog open={isScannerOpen} onOpenChange={setIsScannerOpen}>
               <DialogContent>
                  <DialogHeader><DialogTitle>Escanear Código</DialogTitle></DialogHeader>
                  <BarcodeScanner onScan={handleScan} />
               </DialogContent>
           </Dialog>
           <Dialog open={isActaFormOpen} onOpenChange={setIsActaFormOpen}>
              <DialogContent className="max-w-5xl">
                  <DialogHeader>
                      <DialogTitle>Nueva Acta de Mantenimiento</DialogTitle>
                      <DialogDescription>Diligencia la información para el equipo seleccionado.</DialogDescription>
                  </DialogHeader>
                  <ActaForm initialData={actaInitialData || {}} onSaveDraft={handleSaveActa} onFinalize={handleSaveActa} isLoading={isSavingActa} userNameForSignature={user?.displayName} />
              </DialogContent>
            </Dialog>
          <AlertDialog open={itemToDelete !== null} onOpenChange={(open) => !open && setItemToDelete(null)}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Estás absolutamente seguro?</AlertDialogTitle>
                  <AlertDialogDescription>Esta acción no se puede deshacer. Esto eliminará permanentemente el activo <span className="font-bold">{itemToDelete?.nombreEquipo}</span>.</AlertDialogDescription>
                </AlertDialogHeader>
                <ShadcnAlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
                      {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                      Confirmar Eliminación
                  </AlertDialogAction>
                </ShadcnAlertDialogFooter>
              </AlertDialogContent>
          </AlertDialog>
           <Dialog open={isVisitManagerOpen} onOpenChange={setIsVisitManagerOpen}>
              <DialogContent className="max-w-2xl">
                  {managingVisit && (
                      isEditingVisit ? (
                          <VisitManagerForm
                              visit={managingVisit}
                              onSave={handleUpdateVisit}
                              onDelete={() => {
                                  handleDeleteVisit(managingVisit.id);
                                  setIsVisitManagerOpen(false);
                              }}
                              onClose={() => setIsEditingVisit(false)}
                          />
                      ) : (
                          <VisitDetailView
                              visit={managingVisit}
                              onEdit={() => setIsEditingVisit(true)}
                              onDelete={() => {
                                  handleDeleteVisit(managingVisit.id);
                                  setIsVisitManagerOpen(false);
                              }}
                              onClose={() => setIsVisitManagerOpen(false)}
                              onCreateActa={handleCreateActaFromVisit}
                          />
                      )
                  )}
              </DialogContent>
          </Dialog>
        </div>
    );
  }

    
