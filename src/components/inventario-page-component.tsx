"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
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
    checkOverdueMaintenance
} from '@/lib/actions/maintenance-schedule';
import { findActas, saveActa } from '@/lib/actions/actas';
import { analyzeEquipment } from '@/ai/flows/analyze-equipment-flow';
import { redactarSolicitudSoporte } from '@/ai/flows/redactar-solicitud-flow';
import type { InventarioEquipoData, MantenimientoProgramadoData, DispositivoAdicionalData, ActaData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuCheckboxItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MoreHorizontal, PlusCircle, User, FileDown, FileUp, Pencil, Trash2, Loader2, Calendar, ChevronRight, Wrench, CheckCircle, Package, AlertTriangle, XCircle, SlidersHorizontal, MapPin, Building, ShieldCheck, Info, Barcode, Eye, QrCode, X, ChevronDown, List, LayoutGrid, Mail, Copy, Check, HeartPulse, Barcode as BarcodeIcon, FileText, Printer, BarChart, ChevronLeft, Boxes, Network, Laptop, Monitor, Scan, GripVertical } from 'lucide-react';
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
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
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { InventarioForm } from '@/components/inventario-form';
import { EquipoCard } from '@/components/equipo-card';
import { differenceInDays, format, isToday, isValid, addMonths, startOfWeek, endOfWeek, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay } from 'date-fns';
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
import { Cpu, HardDrive } from 'lucide-react';
import { writeBatch, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { saveAs } from 'file-saver';
import { es } from 'date-fns/locale';
import { Skeleton } from '@/components/ui/skeleton';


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
    customColumns?: ColumnDef<InventarioEquipoData &amp; { id: string }>[];
}

const KpiCard = ({ title, value, icon: Icon, colorClass, description }: { title: string; value: string | number | React.ReactNode; icon: React.ElementType; colorClass: string, description?: string }) => (
    <div className="flex items-center justify-between rounded-lg border bg-card p-4 shadow-sm">
        <div>
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <div className="flex items-baseline gap-x-2">
                <span className="text-2xl font-bold text-foreground">{value}</span>
                {description &amp;&amp; <p className="text-xs text-muted-foreground">{description}</p>}
            </div>
        </div>
        <div className="kpi-icon opacity-80">
            <Icon className={cn("h-6 w-6", colorClass)} />
        </div>
    </div>
);

const customGlobalFilterFn: FilterFn<InventarioEquipoData &amp; { id: string }> = (row, columnId, filterValue, addMeta) => {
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

const allExportHeaders = [...mainHeadersOrdered, ...perifericosConfig.flatMap(p =&gt; Object.keys(p.headers))];

interface MaintenanceScheduleProps {
  equipos: (InventarioEquipoData &amp; { id: string })[];
  onSedeClick: (sede: string) =&gt; void;
  panicMode: boolean;
  overdueItems: string[];
}

const MaintenanceSchedule = ({ equipos, onSedeClick, panicMode, overdueItems }: MaintenanceScheduleProps) =&gt; {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [scheduledVisits, setScheduledVisits] = useState&lt;(MantenimientoProgramadoData &amp; { id: string })[]&gt;([]);
  const [loadingSchedule, setLoadingSchedule] = useState(true);

  useEffect(() =&gt; {
    const fetchSchedule = async () =&gt; {
      setLoadingSchedule(true);
      const visits = await getMantenimientosProgramados();
      setScheduledVisits(visits);
      setLoadingSchedule(false);
    };
    fetchSchedule();
  }, []);

  const start = startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 });
  const end = endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start, end });
  const weekdays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

  const changeMonth = (amount: number) =&gt; {
    setCurrentDate(prev =&gt; addMonths(prev, amount));
  };
  
  if (loadingSchedule) {
    return &lt;Skeleton className="h-[500px] w-full" /&gt;;
  }

  // Group overdue items by 'ubicacion'
  const overdueByLocation = overdueItems.reduce((acc, itemId) =&gt; {
    const item = equipos.find(e =&gt; e.id === itemId);
    if (item &amp;&amp; item.ubicacion) {
        if (!acc[item.ubicacion]) {
            acc[item.ubicacion] = 0;
        }
        acc[item.ubicacion]++;
    }
    return acc;
  }, {} as Record&lt;string, number&gt;);

  return (
    &lt;div className="grid grid-cols-1 md:grid-cols-3 gap-6"&gt;
        &lt;div className="md:col-span-2"&gt;
            &lt;Card&gt;
                &lt;CardHeader&gt;
                    &lt;div className="flex justify-between items-center"&gt;
                        &lt;div&gt;
                            &lt;CardTitle&gt;Cronograma de Mantenimiento&lt;/CardTitle&gt;
                            &lt;CardDescription&gt;Visualización de visitas programadas.&lt;/CardDescription&gt;
                        &lt;/div&gt;
                        &lt;div className="flex items-center gap-2"&gt;
                            &lt;Button variant="outline" size="icon" onClick={() =&gt; changeMonth(-1)}&gt;&lt;ChevronLeft className="h-4 w-4" /&gt;&lt;/Button&gt;
                            &lt;h2 className="text-lg font-semibold capitalize w-36 text-center"&gt;
                                {format(currentDate, 'MMMM yyyy', { locale: es })}
                            &lt;/h2&gt;
                            &lt;Button variant="outline" size="icon" onClick={() =&gt; changeMonth(1)}&gt;&lt;ChevronRight className="h-4 w-4" /&gt;&lt;/Button&gt;
                        &lt;/div&gt;
                    &lt;/div&gt;
                &lt;/CardHeader&gt;
                &lt;CardContent&gt;
                    &lt;div className="grid grid-cols-7 border-t border-l"&gt;
                        {weekdays.map(day =&gt; (
                            &lt;div key={day} className="text-center font-semibold text-xs p-2 border-b border-r bg-muted"&gt;
                                {day}
                            &lt;/div&gt;
                        ))}
                        {days.map(day =&gt; {
                            const isCurrentMonth = isSameMonth(day, currentDate);
                            const isTodayFlag = isSameDay(day, new Date());
                            const dayVisits = scheduledVisits.filter(v =&gt; isSameDay(new Date(v.startDate), day));
                            
                            return (
                                &lt;div key={day.toString()} className={cn("h-24 border-b border-r p-1 flex flex-col gap-1 overflow-y-auto text-xs", !isCurrentMonth &amp;&amp; "bg-gray-50 text-muted-foreground")}&gt;
                                     &lt;span className={cn("font-medium", isTodayFlag &amp;&amp; "bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center")}&gt;
                                        {format(day, 'd')}
                                    &lt;/span&gt;
                                    &lt;div className="space-y-1"&gt;
                                        {dayVisits.map(visit =&gt; (
                                            &lt;div key={visit.id} className="p-1 rounded bg-blue-100 text-blue-800 text-[10px] truncate cursor-pointer" onClick={() =&gt; onSedeClick(visit.municipio)}&gt;
                                                {visit.title}
                                            &lt;/div&gt;
                                        ))}
                                    &lt;/div&gt;
                                &lt;/div&gt;
                            );
                        })}
                    &lt;/div&gt;
                &lt;/CardContent&gt;
            &lt;/Card&gt;
        &lt;/div&gt;
        &lt;div className="md:col-span-1"&gt;
             &lt;Card className={cn(panicMode &amp;&amp; 'panic-mode')}&gt;
                &lt;CardHeader&gt;
                    &lt;CardTitle className="flex items-center gap-2 text-destructive"&gt;&lt;AlertTriangle/&gt; Alertas de Mantenimiento&lt;/CardTitle&gt;
                &lt;/CardHeader&gt;
                &lt;CardContent&gt;
                    &lt;p className="text-sm mb-4"&gt;Sedes con equipos que tienen más de 180 días sin mantenimiento.&lt;/p&gt;
                    &lt;div className="space-y-2"&gt;
                        {Object.entries(overdueByLocation).length &gt; 0 ? Object.entries(overdueByLocation).map(([sede, count]) =&gt; (
                            &lt;div key={sede} onClick={() =&gt; onSedeClick(sede)} className="flex justify-between items-center p-2 rounded-md bg-red-50 hover:bg-red-100 cursor-pointer"&gt;
                                &lt;span className="font-semibold text-red-800"&gt;{sede}&lt;/span&gt;
                                &lt;Badge variant="destructive"&gt;{count} {count &gt; 1 ? 'equipos' : 'equipo'}&lt;/Badge&gt;
                            &lt;/div&gt;
                        )) : &lt;p className="text-sm text-muted-foreground text-center py-4"&gt;¡Todo al día! No hay equipos con mantenimiento vencido.&lt;/p&gt;}
                    &lt;/div&gt;
                &lt;/CardContent&gt;
            &lt;/Card&gt;
        &lt;/div&gt;
    &lt;/div&gt;
  );
};

const DraggableColumnHeader = ({ header }: { header: Header&lt;InventarioEquipoData &amp; { id: string }, unknown&gt; }) =&gt; {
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
    &lt;TableHead
      ref={setNodeRef}
      style={style}
      colSpan={header.colSpan}
      className={cn('p-0 text-xs h-10', isDragging &amp;&amp; 'bg-primary/20')}
    &gt;
      &lt;div className="flex items-center h-full"&gt;
        &lt;Button variant="ghost" size="sm" {...attributes} {...listeners} className="cursor-grab p-1 h-full rounded-none"&gt;
          &lt;GripVertical className="h-4 w-4" /&gt;
        &lt;/Button&gt;
        &lt;div className="flex-grow"&gt;
            {header.isPlaceholder
            ? null
            : flexRender(header.column.columnDef.header, header.getContext())}
        &lt;/div&gt;
      &lt;/div&gt;
    &lt;/TableHead&gt;
  );
};

const TABLE_STATE_KEY = 'inventario-table-state-v1';

export function InventarioPageComponent({ categoryFilter, pageTitle, pageDescription, customColumns }: InventarioPageComponentProps) {
  const { products: inventario, refreshProducts, loading: inventoryLoading, sedes } = useInventory();
  
  const [itemToDelete, setItemToDelete] = useState&lt;(InventarioEquipoData &amp; { id: string }) | null&gt;(null);
  const [isDeleting, setIsDeleting] = useState(false);
  
  const [selectedItem, setSelectedItem] = useState&lt;(InventarioEquipoData &amp; { id: string; dispositivosAdicionales: any[] }) | null&gt;(null);
  const fileInputRef = useRef&lt;HTMLInputElement&gt;(null);
  const jsonFileInputRef = useRef&lt;HTMLInputElement&gt;(null);
  const csvFileInputRef = useRef&lt;HTMLInputElement&gt;(null);
  
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importFileName, setImportFileName] = useState("");
  const [importStatusText, setImportStatusText] = useState('Esperando...');

  const [isJsonImporting, setIsJsonImporting] = useState(false);
  const [jsonImportProgress, setJsonImportProgress] = useState(0);
  const [jsonImportFileName, setJsonImportFileName] = useState("");
  
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState&lt;(InventarioEquipoData &amp; { id: string }) | null&gt;(null);
  
  const [globalFilter, setGlobalFilter] = useState('');
  const [viewMode, setViewMode] = useState&lt;'grid' | 'table' | 'schedule'&gt;('grid');
  const [categoryFilterState, setCategoryFilterState] = useState('Todos');

  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useLanguage();
  const { user, userProfile } = useAuth();

  const [isActaFormOpen, setIsActaFormOpen] = useState(false);
  const [actaInitialData, setActaInitialData] = useState&lt;Partial&lt;ActaData&gt; | null&gt;(null);
  const [isSavingActa, setIsSavingActa] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [overdueMaintenance, setOverdueMaintenance] = useState&lt;(InventarioEquipoData &amp; { id: string })[]&gt;([]);
  
  const [sedeGestion, setSedeGestion] = useState&lt;string | null&gt;(null);
  const [panicMode, setPanicMode] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  const openEditModal = useCallback((item: InventarioEquipoData &amp; { id: string }) =&gt; {
    setEditingItem(item);
    setIsFormModalOpen(true);
  }, []);

  const handleOpenModal = useCallback((item: any) =&gt; {
    setSelectedItem(item);
  }, []);

  const defaultColumns: ColumnDef&lt;InventarioEquipoData &amp; { id: string }&gt;[] = useMemo(() =&gt; [
    { id: 'select', header: ({ table }) =&gt; &lt;Checkbox checked={table.getIsAllPageRowsSelected()} onCheckedChange={(value) =&gt; table.toggleAllPageRowsSelected(!!value)} aria-label="Select all" /&gt;, cell: ({ row }) =&gt; &lt;Checkbox checked={row.getIsSelected()} onCheckedChange={(value) =&gt; row.toggleSelected(!!value)} aria-label="Select row" onClick={(e) =&gt; e.stopPropagation()} /&gt;, enableSorting: false, enableHiding: false },
    { accessorKey: 'usuarioAsignado', header: ({ column }) =&gt; &lt;DataTableColumnHeader column={column} title={t('assigned_user')} /&gt; },
    { accessorKey: 'nombreEquipo', header: ({ column }) =&gt; &lt;DataTableColumnHeader column={column} title={t('equipment_name')} /&gt;, cell: ({ row }) =&gt; &lt;span className="font-semibold"&gt;{row.original.nombreEquipo || row.original.nombre}&lt;/span&gt; },
    { accessorKey: 'cedula', header: ({ column }) =&gt; &lt;DataTableColumnHeader column={column} title={t('id_document')} /&gt; },
    { id: 'tipo', accessorKey: 'tipo', header: ({ column }) =&gt; &lt;DataTableColumnHeader column={column} title={t('type')} /&gt; },
    { id: 'marca', accessorKey: 'marca', header: ({ column }) =&gt; &lt;DataTableColumnHeader column={column} title={t('brand')} /&gt; },
    { accessorKey: 'modelo', header: ({ column }) =&gt; &lt;DataTableColumnHeader column={column} title={t('model')} /&gt; },
    { accessorKey: 'placa', header: ({ column }) =&gt; &lt;DataTableColumnHeader column={column} title={t('plate')} /&gt; },
    { accessorKey: 'serial', header: ({ column }) =&gt; &lt;DataTableColumnHeader column={column} title={t('serial')} /&gt; },
    { 
      id: 'estado', 
      accessorKey: 'estado', 
      header: ({ column }) =&gt; &lt;DataTableColumnHeader column={column} title={t('status')} /&gt;, 
      cell: ({row}) =&gt; &lt;Badge variant={row.original.estado === 'Activo' ? 'default' : 'destructive'} className={cn(row.original.estado === 'Activo' ? 'bg-green-100 text-green-700': 'bg-red-100 text-red-700' )}&gt;{t((row.original.estado?.toLowerCase() || '') as any) || row.original.estado}&lt;/Badge&gt;,
      filterFn: (row, id, value) =&gt; {
        if (!value) return true;
        const rowValue = row.getValue(id) as string | undefined;
        if (!rowValue) return false;
        return rowValue.toLocaleLowerCase('es').normalize("NFD").replace(/[\u0300-\u036f]/g, "") === (value as string).toLocaleLowerCase('es').normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      },
    },
    { accessorKey: 'ultimoLogin', header: ({ column }) =&gt; &lt;DataTableColumnHeader column={column} title='Último Login' /&gt;, cell: ({row}) =&gt; row.original.ultimoLogin ? format(new Date(row.original.ultimoLogin), 'dd/MM/yyyy HH:mm') : '-' },
    { accessorKey: 'ultimoArranque', header: ({ column }) =&gt; &lt;DataTableColumnHeader column={column} title='Último Arranque' /&gt;, cell: ({row}) =&gt; row.original.ultimoArranque ? format(new Date(row.original.ultimoArranque), 'dd/MM/yyyy HH:mm') : '-' },
    { accessorKey: 'ultimoEscaneo', header: ({ column }) =&gt; &lt;DataTableColumnHeader column={column} title='Último Escaneo' /&gt;, cell: ({row}) =&gt; row.original.ultimoEscaneo ? format(new Date(row.original.ultimoEscaneo), 'dd/MM/yyyy HH:mm') : '-' },
    { accessorKey: 'fechaInstalacion', header: ({ column }) =&gt; &lt;DataTableColumnHeader column={column} title='Fecha Instalación' /&gt;, cell: ({row}) =&gt; row.original.fechaInstalacion ? format(new Date(row.original.fechaInstalacion), 'dd/MM/yyyy') : '-' },
    { accessorKey: 'padreId', header: ({ column }) =&gt; &lt;DataTableColumnHeader column={column} title='Equipo Asociado (Padre)' /&gt; },
    { accessorKey: 'imei', header: ({ column }) =&gt; &lt;DataTableColumnHeader column={column} title='IMEI' /&gt; },
    { accessorKey: 'pin', header: ({ column }) =&gt; &lt;DataTableColumnHeader column={column} title='PIN' /&gt; },
    { accessorKey: 'correo_asociado', header: ({ column }) =&gt; &lt;DataTableColumnHeader column={column} title='Correo Asociado' /&gt; },
    {
      accessorKey: 'dispositivosAdicionales',
      header: t('peripherals'),
      cell: ({ row }) =&gt; {
        const dispositivos = row.original.dispositivosAdicionales;
        if (!dispositivos || dispositivos.length === 0) {
          return &lt;span className="text-muted-foreground"&gt;-&lt;/span&gt;;
        }
        return (
          &lt;span className="text-xs"&gt;
            {dispositivos.map(d =&gt; t((d.tipo || '') as any) || d.tipo).join(', ')}
          &lt;/span&gt;
        );
      },
    },
    { 
      id: 'regional', 
      accessorKey: 'regional', 
      header: ({ column }) =&gt; &lt;DataTableColumnHeader column={column} title={t('regional')} /&gt;,
      filterFn: (row, id, value) =&gt; {
        if (!value || value === 'Todos') return true;
        const rowValue = row.getValue(id) as string | undefined;
        if (!rowValue) return false;
        return rowValue.toLocaleLowerCase('es').normalize("NFD").replace(/[\u0300-\u036f]/g, "") === (value as string).toLocaleLowerCase('es').normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      },
    },
    { id: 'area', accessorKey: 'area', header: ({ column }) =&gt; &lt;DataTableColumnHeader column={column} title={t('area')} /&gt; },
    { 
        id: 'ubicacion', 
        accessorKey: 'ubicacion', 
        header: ({ column }) =&gt; &lt;DataTableColumnHeader column={column} title={t('location')} /&gt;,
        filterFn: (row, id, value) =&gt; {
            if (!value || value === 'Todos') return true;
            const rowValue = row.getValue(id) as string | undefined;
            if (!rowValue) return false;
            // Case-insensitive and accent-insensitive comparison
            const normalizedRowValue = rowValue.toLocaleLowerCase('es').normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            const normalizedFilterValue = (value as string).toLocaleLowerCase('es').normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            return normalizedRowValue === normalizedFilterValue;
        },
    },
     { accessorKey: 'fechaCompra', header: ({ column }) =&gt; &lt;DataTableColumnHeader column={column} title={t('purchase_date')} /&gt;, cell: ({row}) =&gt; row.original.fechaCompra ? format(new Date(row.original.fechaCompra), 'dd/MM/yyyy') : '-' },
    { accessorKey: 'fechaGarantia', header: ({ column }) =&gt; &lt;DataTableColumnHeader column={column} title={t('warranty_expiration')} /&gt;, cell: ({row}) =&gt; row.original.fechaGarantia ? format(new Date(row.original.fechaGarantia), 'dd/MM/yyyy') : '-' },
    { accessorKey: 'ip', header: ({ column }) =&gt; &lt;DataTableColumnHeader column={column} title={t('ip_address')} /&gt; },
    { id: 'actions', enableHiding: false, cell: ({ row }) =&gt; (
        &lt;div className="flex justify-end items-center"&gt;
            &lt;DropdownMenu&gt;
              &lt;DropdownMenuTrigger asChild&gt;&lt;Button variant="ghost" className="h-8 w-8 p-0"&gt;&lt;span className="sr-only"&gt;Abrir menú&lt;/span&gt;&lt;MoreHorizontal className="h-4 w-4" /&gt;&lt;/Button&gt;&lt;/DropdownMenuTrigger&gt;
              &lt;DropdownMenuContent align="end"&gt;
                &lt;DropdownMenuItem onSelect={() =&gt; handleOpenModal(row.original)}&gt;&lt;Eye className="mr-2 h-4 w-4"/&gt;Ver Detalles&lt;/DropdownMenuItem&gt;
                &lt;DropdownMenuItem onSelect={() =&gt; openEditModal(row.original)}&gt;&lt;Pencil className="mr-2 h-4 w-4"/&gt;Editar&lt;/DropdownMenuItem&gt;
                &lt;DropdownMenuSeparator /&gt;
                &lt;DropdownMenuItem onClick={() =&gt; setItemToDelete(row.original)} className="text-destructive focus:text-destructive"&gt;&lt;Trash2 className="mr-2 h-4 w-4" /&gt; Eliminar&lt;/DropdownMenuItem&gt;
              &lt;/DropdownMenuContent&gt;
            &lt;/DropdownMenu&gt;
        &lt;/div&gt;
      ),
    },
  ], [t, handleOpenModal, openEditModal]);

  const defaultColumnOrder = useMemo(() =&gt; columns.map(c =&gt; c.id!).filter(Boolean), [columns]);

  const getInitialState = useCallback(() =&gt; {
    if (typeof window === 'undefined') {
      return { sorting: [], columnFilters: [], columnVisibility: {}, columnOrder: defaultColumnOrder };
    }
    try {
      const saved = localStorage.getItem(TABLE_STATE_KEY);
      const parsed = saved ? JSON.parse(saved) : {};
      
      const allColumnIds = new Set(defaultColumnOrder);
      const savedOrder = Array.isArray(parsed.columnOrder) &amp;&amp; parsed.columnOrder.length &gt; 0 ? parsed.columnOrder : defaultColumnOrder;
      const validatedOrder = savedOrder.filter((id: string) =&gt; allColumnIds.has(id));
      const missingIds = defaultColumnOrder.filter(id =&gt; !validatedOrder.includes(id));
      
      return {
        sorting: parsed.sorting || [],
        columnFilters: parsed.columnFilters || [],
        columnVisibility: { ...columnVisibility, ...parsed.columnVisibility } || {},
        columnOrder: [...validatedOrder, ...missingIds],
      };
    } catch (e) {
      return { sorting: [], columnFilters: [], columnVisibility: {}, columnOrder: defaultColumnOrder };
    }
  }, [defaultColumnOrder, columnVisibility]);

  const [sorting, setSorting] = useState&lt;SortingState&gt;(() =&gt; getInitialState().sorting);
  const [columnFilters, setColumnFilters] = useState&lt;ColumnFiltersState&gt;(() =&gt; getInitialState().columnFilters);
  const [columnVisibility, setColumnVisibility] = useState&lt;VisibilityState&gt;(() =&gt; getInitialState().columnVisibility);
  const [columnOrder, setColumnOrder] = useState&lt;string[]&gt;(() =&gt; getInitialState().columnOrder);

  useEffect(() =&gt; {
    const state = { sorting, columnFilters, columnVisibility, columnOrder };
    localStorage.setItem(TABLE_STATE_KEY, JSON.stringify(state));
  }, [sorting, columnFilters, columnVisibility, columnOrder]);

  const fetchOverdue = useCallback(async () =&gt; {
    const result = await checkOverdueMaintenance();
    if(result?.success) {
        setOverdueMaintenance(result.overdueItems || []);
        if (result.overdueItems &amp;&amp; result.overdueItems.length &gt; 0) {
            setPanicMode(true);
        }
    }
  }, []);
  
  useEffect(() =&gt; {
    const search = searchParams.get('search');
    if (search) {
        setGlobalFilter(search);
    }
    fetchOverdue();
  }, [searchParams, fetchOverdue]);

  const uniqueEstados = useMemo(() =&gt; ['Todos', ...Array.from(new Set((inventario || []).map(item =&gt; item.estado).filter(Boolean))).sort()], [inventario]);
  
  const columns = useMemo(() =&gt; customColumns || defaultColumns, [customColumns, defaultColumns]);

  const filteredData = useMemo(() =&gt; {
    let data = inventario || [];

    if (categoryFilter) {
      data = data.filter(item =&gt; item.category === categoryFilter);
    } else if (categoryFilterState !== 'Todos') {
        const lowerCaseCategory = categoryFilterState.toLowerCase();
        const computerTypes = ['laptop', 'portatil', 'escritorio', 'todo en uno', 'cpu'];
        
        switch (lowerCaseCategory) {
            case 'computadores':
                data = data.filter(p =&gt; computerTypes.includes((p.tipo || '').toLowerCase()));
                break;
            case 'impresoras':
                 data = data.filter(p =&gt; (p.tipo || '').toLowerCase().includes('impresora'));
                 break;
            case 'escáneres':
                 data = data.filter(p =&gt; (p.tipo || '').toLowerCase().includes('escaner'));
                 break;
            case 'monitores':
                 data = data.filter(p =&gt; (p.tipo || '').toLowerCase().includes('monitor'));
                 break;
        }
    } else if (!categoryFilter) {
      // Default view for general inventory: exclude telecomunicaciones
      data = data.filter(item =&gt; item.category !== 'Telecomunicaciones');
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

  useEffect(() =&gt; {
    table.getColumn('ubicacion')?.setFilterValue(undefined);
  }, [selectedRegional, table]);

  const uniqueRegionalesOptions = useMemo(() =&gt; {
    const options = regions.flatMap(region =&gt; {
      if (region.subRegions) {
        return region.subRegions.map(sub =&gt; ({ label: sub.name, value: sub.name }));
      }
      if (region.slug !== 'general' &amp;&amp; region.slug !== 'oficina-central' &amp;&amp; region.slug !== 'bogota' ) {
        return [{ label: region.name, value: region.name }];
      }
      return [];
    }).flat();

    options.sort((a, b) =&gt; a.label.localeCompare(b.label));

    return [
      { value: 'Todos', label: 'Todas las Regionales' },
      ...options,
    ];
  }, []);

  const uniqueSedesOptions = useMemo(() =&gt; {
    let municipios: string[] = [];
  
    const subregionMap: Record&lt;string, string[]&gt; = {
        'BOLIVAR NORTE': bolivarNorteMunicipios,
        'BOLIVAR CENTRO': bolivarCentroMunicipios,
        'BOLIVAR SUR': bolivarSurMunicipios,
        'ATLÁNTICO': atlanticoMunicipios,
        'MAGDALENA': magdalenaMunicipios,
        'SUCRE': sucreMunicipios,
        'CÓRDOBA BAJO SINÚ': cordobaBajoSinuMunicipios,
        'CÓRDOBA ALTO SINÚ': cordobaAltoSinuMunicipios,
    };
    
    if (selectedRegional &amp;&amp; selectedRegional !== 'Todos') {
        const municipiosForRegion = subregionMap[selectedRegional.toUpperCase()];
        if(municipiosForRegion) {
            municipios = municipiosForRegion;
        } else {
            // Fallback for regions that are not subregions
            municipios = sedes
                .filter(s =&gt; s.regional?.toUpperCase() === selectedRegional.toUpperCase())
                .map(s =&gt; s.municipio);
        }
    } else {
        municipios = [...new Set(sedes.map(s =&gt; s.municipio).filter(Boolean))];
    }
    
    return [
        { value: 'Todos', label: 'Todas las Sedes' }, 
        ...[...new Set(municipios)].filter(Boolean).sort().map(m =&gt; ({ value: m, label: m }))
    ];
  }, [sedes, selectedRegional]);

  const handleClearFilters = () =&gt; {
    setGlobalFilter('');
    table.resetColumnFilters();
  };
  
  const prepareDataForExport = (data: (InventarioEquipoData &amp; { id: string })[]) =&gt; {
      const mainMappings: Record&lt;string, keyof InventarioEquipoData&gt; = {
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

      const dataToExport = data.map(equipo =&gt; {
          const row: Record&lt;string, any&gt; = {};

          for (const header of mainHeadersOrdered) {
              const key = mainMappings[header];
              if (key) {
                  let value = equipo[key];
                  if ((key === 'fechaCompra' || key === 'fechaGarantia' || key === 'fechaInstalacion' || key === 'ultimoLogin' || key === 'ultimoArranque' || key === 'ultimoEscaneo') &amp;&amp; value) {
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

          perifericosConfig.forEach(config =&gt; {
              const periferico = allPeripherals.find(p =&gt; p.tipo?.trim().toLowerCase() === config.tipo.trim().toLowerCase());
              Object.entries(config.headers).forEach(([header, key]) =&gt; {
                  row[header] = periferico ? (periferico as any)[key] || '' : '';
              });
          });

          return row;
      });

      return dataToExport;
  };

  const { globalFilter: currentTableFilter, columnFilters: currentColumnFilters } = table.getState();
  const isFiltered = !!currentTableFilter || currentColumnFilters.length &gt; 0;
  const selectedCount = Object.keys(rowSelection).length;
  
  const kpiStats = useMemo(() =&gt; {
    const dataToCalculate = table.getFilteredRowModel().rows.map(row =&gt; row.original);
    const total = dataToCalculate.length;
    let asignados = 0;
    let bodega = 0;
    let mantenimiento = 0;
  
    dataToCalculate.forEach(item =&gt; {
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

  const handleDelete = async () =&gt; {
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
  
  const confirmDeleteMultiple = async () =&gt; {
      setIsDeleting(true);
      const idsToDelete = table.getFilteredSelectedRowModel().rows.map(row =&gt; row.original.id);
      const result = await deleteMultipleInventarioEquipos(idsToDelete);
       if (result.success) {
          toast({ title: "Éxito", description: `${result.deletedCount} equipos han sido eliminados.` });
          refreshProducts();
          setRowSelection({});
      } else {
          toast({ title: "Error", description: result.error, variant: "destructive" });
      }
      setIsDeleting(false);
      setItemToDelete(null);
  };
  
  const openNewModal = () =&gt; {
    setEditingItem(null);
    setIsFormModalOpen(true);
  };

  const handleFormSuccess = () =&gt; {
    setIsFormModalOpen(false);
    setEditingItem(null);
    refreshProducts();
  };

  const handleExportCsv = () =&gt; {
    const datos = table.getFilteredRowModel().rows.map(row =&gt; row.original);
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
  
  const handleExportExcel = () =&gt; {
    const datos = table.getFilteredRowModel().rows.map(row =&gt; row.original);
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

  const handleImportClick = () =&gt; {
    fileInputRef.current?.click();
  };
  
  const handleJsonImportClick = () =&gt; {
    jsonFileInputRef.current?.click();
  };

  const handleCsvImportClick = () =&gt; {
    csvFileInputRef.current?.click();
  };

  const handleCsvFileChange = (event: React.ChangeEvent&lt;HTMLInputElement&gt;) =&gt; {
    const file = event.target.files?.[0];
    if (!file) return;

    setImportFileName(file.name);
    setIsImporting(true);
    setImportProgress(0);
    setImportStatusText('Leyendo archivo CSV...');

    Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        separator: ';',
        complete: async (results) =&gt; {
            try {
                setImportStatusText(`Procesando ${results.data.length} filas...`);
                
                const limpiar = (val: any): string | undefined =&gt; {
                    if (!val || typeof val !== 'string' || val.trim() === '' || ['nan', 'ninguna', 'no tiene', 'n/a', 'ninguno'].includes(val.trim().toLowerCase())) return undefined;
                    return val.trim();
                };

                const allItemsToUpload: InventarioEquipoData[] = [];

                for (const [index, row] of (results.data as any[]).entries()) {
                    const typedRow = row as Record&lt;string, string&gt;;

                    let serialPadre = limpiar(typedRow['No Serial']);
                    let placaPadre = limpiar(typedRow['Placa de Inventario']);

                    if (!serialPadre &amp;&amp; !placaPadre) {
                        console.warn(`⚠️ Fila ${index + 2} omitida: Se requiere 'No Serial' o 'Placa de Inventario'.`);
                        continue;
                    }
                    
                    const dispositivosAdicionalesSummary: DispositivoAdicionalData[] = [];
                    for (const p of perifericosConfig) {
                         const headers = p.headers as Record&lt;string, keyof DispositivoAdicionalData&gt;;
                         const serialKey = Object.keys(headers).find(h =&gt; h.toLowerCase().includes('serial'))!;
                         const modeloKey = Object.keys(headers).find(h =&gt; h.toLowerCase().includes('modelo') || h === 'Teléfono IP')!;
                         const marcaKey = Object.keys(headers).find(h =&gt; h.toLowerCase().includes('marca'))!;
                         const placaKey = Object.keys(headers).find(h =&gt; h.toLowerCase().includes('placa'))!;
                         
                         let serialHijo = limpiar(typedRow[serialKey]);
                         let modeloHijo = limpiar(typedRow[modeloKey]);

                         if (serialHijo || modeloHijo) {
                            dispositivosAdicionalesSummary.push({
                                serial: serialHijo,
                                placa: limpiar(typedRow[placaKey]),
                                tipo: p.tipo,
                                marca: limpiar(typedRow[marcaKey]),
                                modelo: modeloHijo,
                            });
                         }
                    }

                    const dataPadre: InventarioEquipoData = {
                        serial: serialPadre,
                        placa: placaPadre,
                        tipo: limpiar(typedRow['Tipo de Activo']) || 'Equipo Principal',
                        nombreEquipo: limpiar(typedRow['Nombre']) || `${limpiar(typedRow['Tipo de Activo'])} ${limpiar(typedRow['Fabricante'])}`,
                        marca: limpiar(typedRow['Fabricante']),
                        modelo: limpiar(typedRow['Modelo']),
                        
                        usuarioAsignado: limpiar(typedRow['Usuario']) || 'PENDIENTE POR ASIGNAR',
                        cedula: limpiar(typedRow['Cedula']),
                        email: limpiar(typedRow['Correo Electronico Responsable']),
                        
                        regional: limpiar(typedRow['Regional']),
                        ubicacion: limpiar(typedRow['Sede']),
                        area: limpiar(typedRow['Area']),
                        
                        discoDuro: limpiar(typedRow['Tamaño de Disco']),
                        processorType: limpiar(typedRow['Processor Type']),
                        memoria: limpiar(typedRow['Memoria']),
                        sistemaOperativo: limpiar(typedRow['Sistema operativo']),
                        category: categoryFilter || limpiar(typedRow['Categoria']) || 'General',
                        
                        estado: 'ASIGNADO',
                        padreId: null,
                        createdAt: new Date(),
                        dispositivosAdicionales: dispositivosAdicionalesSummary,
                    };
                    
                    allItemsToUpload.push(dataPadre);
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
                setTimeout(() =&gt; setIsImporting(false), 2000);
                if (event.target) event.target.value = '';
            }
        },
        error: (error: Error) =&gt; {
            toast({ title: "Error al leer archivo CSV", description: error.message, variant: "destructive" });
            setIsImporting(false);
        }
    });
  };
  
  const handleJsonFileChange = async (event: React.ChangeEvent&lt;HTMLInputElement&gt;) =&gt; {
    const file = event.target.files?.[0];
    if (!file) return;

    setJsonImportFileName(file.name);
    setIsJsonImporting(true);
    setJsonImportProgress(0);
    setImportStatusText('Leyendo archivo JSON...');

    const reader = new FileReader();
    reader.onload = async (evt) =&gt; {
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

            for (let i = 0; i &lt; items.length; i += batchSize) {
                const chunk = items.slice(i, i + batchSize);
                const batch = writeBatch(db);

                chunk.forEach((item: any) =&gt; {
                    if (item.collection &amp;&amp; item.docId &amp;&amp; item.data) {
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
            setTimeout(() =&gt; setIsJsonImporting(false), 2000);
            if (event.target) event.target.value = '';
        }
    };
    reader.readAsText(file);
  };

  const handleSedeClick = (sede: string) =&gt; {
    setGlobalFilter(sede);
    setViewMode('grid');
  };
  
  const handleScan = (code: string) =&gt; {
    setGlobalFilter(code);
    setIsScannerOpen(false);
    toast({ title: "Código Escaneado", description: `Buscando activo con serial/placa: ${code}`});
  };

  const handleSaveActa = async (data: ActaData, status: 'Borrador' | 'Finalizado') =&gt; {
      setIsSavingActa(true);
      const result = await saveActa(data);
      setIsSavingActa(false);
      if(result.id) {
          toast({ title: `Acta ${status === 'Borrador' ? 'guardada como borrador' : 'finalizada'}`, description: 'El acta se ha creado exitosamente.' });
          setIsActaFormOpen(false);
          refreshProducts();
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
    if (active &amp;&amp; over &amp;&amp; active.id !== over.id) {
      setColumnOrder((currentOrder) =&gt; {
        const oldIndex = currentOrder.indexOf(active.id as string);
        const newIndex = currentOrder.indexOf(over.id as string);
        return arrayMove(currentOrder, oldIndex, newIndex);
      });
    }
  }
  
  return (
    &lt;div className="flex h-full overflow-hidden"&gt;
        &lt;div className={cn("flex-grow p-6 overflow-y-auto transition-all duration-300 ease-in-out", selectedItem ? "pr-0" : "pr-6")}&gt;
          &lt;PageHeader
              title={t(pageTitle || 'general_inventory_title' as any)}
              description={t(pageDescription || 'general_inventory_description' as any)}
          /&gt;
          &lt;Tabs defaultValue="grid" value={viewMode} onValueChange={(value) =&gt; setViewMode(value as any)}&gt;
              &lt;div className="toolbar-container sticky top-0 z-10 bg-background/95 backdrop-blur-sm -mx-6 px-6 py-4 mb-4 flex flex-col md:flex-row gap-4 items-center border-b"&gt;
                &lt;div className="relative flex-grow"&gt;
                    &lt;Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" /&gt;
                    &lt;Input id="txtBuscador" className="pl-10 h-12 w-full" placeholder="Buscar por Serial, Placa, Responsable o Modelo..." value={globalFilter} onChange={(e) =&gt; setGlobalFilter(e.target.value)} /&gt;
                    &lt;Button variant="ghost" size="icon" className="absolute right-2 top-1/2 -translate-y-1/2" onClick={() =&gt; setIsScannerOpen(true)}&gt;&lt;BarcodeIcon className="h-5 w-5"/&gt;&lt;/Button&gt;
                &lt;/div&gt;
                 &lt;TabsList&gt;
                    &lt;TabsTrigger value="grid"&gt;&lt;LayoutGrid className="h-4 w-4" /&gt;&lt;/TabsTrigger&gt;
                    &lt;TabsTrigger value="table"&gt;&lt;List className="h-4 w-4" /&gt;&lt;/TabsTrigger&gt;
                    &lt;TabsTrigger value="schedule"&gt;&lt;Calendar className="h-4 w-4" /&gt;&lt;/TabsTrigger&gt;
                &lt;/TabsList&gt;
                &lt;div className="flex flex-col sm:flex-row items-center gap-2"&gt;
                    {!categoryFilter &amp;&amp; (
                      &lt;Select onValueChange={setCategoryFilterState} value={categoryFilterState}&gt;
                          &lt;SelectTrigger className="h-12 flex-1 min-w-[150px]"&gt;&lt;SelectValue placeholder="Categoría"/&gt;&lt;/SelectTrigger&gt;
                          &lt;SelectContent&gt;
                              &lt;SelectItem value="Todos"&gt;Todos los Equipos&lt;/SelectItem&gt;
                              &lt;SelectItem value="Computadores"&gt;Computadores&lt;/SelectItem&gt;
                              &lt;SelectItem value="Impresoras"&gt;Impresoras&lt;/SelectItem&gt;
                              &lt;SelectItem value="Escáneres"&gt;Escáneres&lt;/SelectItem&gt;
                              &lt;SelectItem value="Monitores"&gt;Monitores&lt;/SelectItem&gt;
                          &lt;/SelectContent&gt;
                      &lt;/Select&gt;
                    )}
                    &lt;Select onValueChange={(value) =&gt; table.getColumn('estado')?.setFilterValue(value === 'Todos' ? undefined : value)}&gt;&lt;SelectTrigger className="h-12 flex-1 min-w-[150px]"&gt;&lt;SelectValue placeholder="📋 Todos los Estados" /&gt;&lt;/SelectTrigger&gt;&lt;SelectContent&gt;{uniqueEstados.map(s =&gt; &lt;SelectItem key={s} value={s}&gt;{s === 'Todos' ? '📋 Todos los Estados' : (t((s?.toLowerCase() || '') as any) || s)}&lt;/SelectItem&gt;)}&lt;/SelectContent&gt;&lt;/Select&gt;
                    &lt;Select onValueChange={(value) =&gt; table.getColumn('regional')?.setFilterValue(value === 'Todos' ? undefined : value)}&gt;&lt;SelectTrigger className="h-12 flex-1 min-w-[150px]"&gt;&lt;SelectValue placeholder="🌍 Todas las Regionales" /&gt;&lt;/SelectTrigger&gt;&lt;SelectContent&gt;{uniqueRegionalesOptions.map(r =&gt; &lt;SelectItem key={r.value} value={r.value}&gt;{r.label}&lt;/SelectItem&gt;)}&lt;/SelectContent&gt;&lt;/Select&gt;
                    &lt;Select onValueChange={(value) =&gt; table.getColumn('ubicacion')?.setFilterValue(value === 'Todos' ? undefined : value)} disabled={!selectedRegional}&gt;&lt;SelectTrigger className="h-12 flex-1 min-w-[150px]"&gt;&lt;SelectValue placeholder="📍 Todas las Sedes" /&gt;&lt;/SelectTrigger&gt;&lt;SelectContent&gt;&lt;ScrollArea className="h-60"&gt;{uniqueSedesOptions.map(s =&gt; &lt;SelectItem key={s.value} value={s.value}&gt;{s.label}&lt;/SelectItem&gt;)}&lt;/ScrollArea&gt;&lt;/SelectContent&gt;&lt;/Select&gt;
                    &lt;Button onClick={handleClearFilters} variant="secondary" className="h-12"&gt;Limpiar Filtros&lt;/Button&gt;
                &lt;/div&gt;
              &lt;/div&gt;
              &lt;TabsContent value="grid"&gt;
                 {inventoryLoading ? &lt;div className="loader-container"&gt;&lt;div className="spinner"&gt;&lt;/div&gt;&lt;/div&gt; : (
                  &lt;&gt;
                    &lt;div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4"&gt;
                        {table.getRowModel().rows.length &gt; 0 ? (
                            table.getRowModel().rows.map(row =&gt; (
                                &lt;EquipoCard key={row.id} equipo={row.original} onSelect={() =&gt; handleOpenModal(row.original)} /&gt;
                            ))
                        ) : (
                          &lt;EmptyState onClearFilters={handleClearFilters} /&gt;
                        )}
                    &lt;/div&gt;
                    &lt;CardFooter className="sticky bottom-0 bg-background/80 backdrop-blur-sm flex items-center justify-between py-2 border-t mt-4 -mx-6 -mb-6 px-6"&gt;
                      &lt;div className="text-xs text-muted-foreground"&gt;{t('selected_rows', table.getFilteredSelectedRowModel().rows.length, table.getFilteredRowModel().rows.length)}&lt;/div&gt;
                      &lt;div className="flex items-center space-x-2"&gt;
                          &lt;Select value={`${table.getState().pagination.pageSize}`} onValueChange={(value) =&gt; { table.setPageSize(Number(value)) }}&gt;&lt;SelectTrigger className="h-8 w-[70px] text-xs"&gt;&lt;SelectValue placeholder={table.getState().pagination.pageSize} /&gt;&lt;/SelectTrigger&gt;&lt;SelectContent side="top"&gt;{[10, 25, 50, 100, 500, 1000].map(pageSize =&gt; (&lt;SelectItem key={pageSize} value={`${pageSize}`}&gt;{pageSize}&lt;/SelectItem&gt;))}&lt;/SelectContent&gt;&lt;/Select&gt;
                          &lt;p className="text-xs"&gt;{t('page_x_of_y', table.getState().pagination.pageIndex + 1, table.getPageCount())}&lt;/p&gt;
                          &lt;Button variant="outline" size="sm" onClick={() =&gt; table.previousPage()} disabled={!table.getCanPreviousPage()}&gt;{t('previous')}&lt;/Button&gt;
                          &lt;Button variant="outline" size="sm" onClick={() =&gt; table.nextPage()} disabled={!table.getCanNextPage()}&gt;{t('next')}&lt;/Button&gt;
                      &lt;/div&gt;
                    &lt;/CardFooter&gt;
                  &lt;/&gt;
                )}
              &lt;/TabsContent&gt;
              &lt;TabsContent value="table"&gt;
                  &lt;Card&gt;
                       &lt;div className="p-4 border-b"&gt;
                            &lt;div className="flex flex-col sm:flex-row gap-2"&gt;
                                &lt;div className="ml-auto flex items-center"&gt;
                                    &lt;DataTableViewOptions table={table} /&gt;
                                &lt;/div&gt;
                            &lt;/div&gt;
                         &lt;/div&gt;
                      &lt;CardContent className="p-0"&gt;
                        &lt;div className="table-responsive"&gt;
                            &lt;DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}&gt;
                                &lt;Table className="text-xs"&gt;
                                    &lt;TableHeader className="sticky top-0 bg-background z-10"&gt;
                                        {table.getHeaderGroups().map(headerGroup =&gt; (
                                            &lt;TableRow key={headerGroup.id}&gt;
                                                &lt;SortableContext items={columnOrder} strategy={horizontalListSortingStrategy}&gt;
                                                    {headerGroup.headers.map(header =&gt; (
                                                        &lt;DraggableColumnHeader key={header.id} header={header} /&gt;
                                                    ))}
                                                &lt;/SortableContext&gt;
                                            &lt;/TableRow&gt;
                                        ))}
                                    &lt;/TableHeader&gt;
                                    &lt;TableBody&gt;
                                        {inventoryLoading ? (
                                            &lt;TableRow&gt;
                                              &lt;TableCell colSpan={columns.length} className="h-24 text-center"&gt;
                                                &lt;div className="loader-container"&gt;&lt;div className="spinner"&gt;&lt;/div&gt;&lt;/div&gt;
                                              &lt;/TableCell&gt;
                                            &lt;/TableRow&gt;
                                        ) : table.getRowModel().rows.length &gt; 0 ? (
                                            table.getRowModel().rows.map(row =&gt; (
                                                &lt;TableRow key={row.id} data-state={row.getIsSelected() &amp;&amp; "selected"} onClick={() =&gt; handleOpenModal(row.original)} className="cursor-pointer h-12"&gt;
                                                    {row.getVisibleCells().map(cell =&gt; (
                                                        &lt;TableCell key={cell.id} className="px-2 py-1"&gt;{flexRender(cell.column.columnDef.cell, cell.getContext())}&lt;/TableCell&gt;
                                                    ))}
                                                &lt;/TableRow&gt;
                                            ))
                                        ) : (
                                            &lt;TableRow&gt;
                                                &lt;TableCell colSpan={columns.length} className="h-64"&gt;
                                                    &lt;EmptyState onClearFilters={handleClearFilters} /&gt;
                                                &lt;/TableCell&gt;
                                            &lt;/TableRow&gt;
                                        )}
                                    &lt;/TableBody&gt;
                                &lt;/Table&gt;
                            &lt;/DndContext&gt;
                          &lt;/div&gt;
                      &lt;/CardContent&gt;
                      &lt;CardFooter className="sticky bottom-0 bg-card z-10 flex items-center justify-between py-2 border-t"&gt;
                            &lt;div className="text-xs text-muted-foreground"&gt;{t('selected_rows', table.getFilteredSelectedRowModel().rows.length, table.getFilteredRowModel().rows.length)}&lt;/div&gt;
                            &lt;div className="flex items-center space-x-2"&gt;
                                &lt;Select value={`${table.getState().pagination.pageSize}`} onValueChange={(value) =&gt; { table.setPageSize(Number(value)) }}&gt;&lt;SelectTrigger className="h-8 w-[70px] text-xs"&gt;&lt;SelectValue placeholder={table.getState().pagination.pageSize} /&gt;&lt;/SelectTrigger&gt;&lt;SelectContent side="top"&gt;{[10, 25, 50, 100, 500, 1000].map(pageSize =&gt; (&lt;SelectItem key={pageSize} value={`${pageSize}`}&gt;{pageSize}&lt;/SelectItem&gt;))}&lt;/SelectContent&gt;&lt;/Select&gt;
                                &lt;p className="text-xs"&gt;{t('page_x_of_y', table.getState().pagination.pageIndex + 1, table.getPageCount())}&lt;/p&gt;
                                &lt;Button variant="outline" size="sm" onClick={() =&gt; table.previousPage()} disabled={!table.getCanPreviousPage()}&gt;{t('previous')}&lt;/Button&gt;
                                &lt;Button variant="outline" size="sm" onClick={() =&gt; table.nextPage()} disabled={!table.getCanNextPage()}&gt;{t('next')}&lt;/Button&gt;
                            &lt;/div&gt;
                      &lt;/CardFooter&gt;
                  &lt;/Card&gt;
              &lt;/TabsContent&gt;
               &lt;TabsContent value="schedule" className="mt-4"&gt;
                  &lt;MaintenanceSchedule equipos={inventario || []} onSedeClick={handleSedeClick} panicMode={panicMode} overdueItems={overdueMaintenance.map(item =&gt; item.id)} /&gt;
              &lt;/TabsContent&gt;
          &lt;/Tabs&gt;
        &lt;/div&gt;
        &lt;div className={cn("fixed inset-y-0 right-0 z-50 w-full lg:w-1/3 bg-background shadow-2xl transform transition-transform duration-300 ease-in-out border-l border-gray-200 overflow-y-auto", selectedItem ? 'translate-x-0' : 'translate-x-full')}&gt;
            {selectedItem &amp;&amp; (
                 &lt;ViewModeDisplay
                    item={selectedItem}
                    onSuccess={onSuccess}
                    onClose={() =&gt; setSelectedItem(null)}
                /&gt;
            )}
        &lt;/div&gt;
      &lt;/div&gt;
  );
}

    