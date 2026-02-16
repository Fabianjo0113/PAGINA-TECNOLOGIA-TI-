

"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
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
import { MoreHorizontal, PlusCircle, User, FileDown, FileUp, Pencil, Trash2, Loader2, Calendar, ChevronRight, Wrench, CheckCircle, Package, AlertTriangle, XCircle, SlidersHorizontal, MapPin, Building, ShieldCheck, Info, Barcode, Eye, QrCode, X, ChevronDown, List, LayoutGrid, Mail, Copy, Check, HeartPulse, Barcode as BarcodeIcon, FileText, Printer, BarChart, ChevronLeft, Boxes, Network } from 'lucide-react';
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
  type Column,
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
  panicMode: boolean;
  overdueItems: string[];
}

const MaintenanceSchedule = ({ equipos, onSedeClick, panicMode, overdueItems }: MaintenanceScheduleProps) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [scheduledVisits, setScheduledVisits] = useState<(MantenimientoProgramadoData & { id: string })[]>([]);
  const [loadingSchedule, setLoadingSchedule] = useState(true);

  useEffect(() => {
    const fetchSchedule = async () => {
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
                            const dayVisits = scheduledVisits.filter(v => isSameDay(new Date(v.startDate), day));
                            
                            return (
                                <div key={day.toString()} className={cn("h-24 border-b border-r p-1 flex flex-col gap-1 overflow-y-auto text-xs", !isCurrentMonth && "bg-gray-50 text-muted-foreground")}>
                                     <span className={cn("font-medium", isTodayFlag && "bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center")}>
                                        {format(day, 'd')}
                                    </span>
                                    <div className="space-y-1">
                                        {dayVisits.map(visit => (
                                            <div key={visit.id} className="p-1 rounded bg-blue-100 text-blue-800 text-[10px] truncate cursor-pointer" onClick={() => onSedeClick(visit.municipio)}>
                                                {visit.title}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </CardContent>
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


export function InventarioPageComponent({ categoryFilter, pageTitle, pageDescription, customColumns }: InventarioPageComponentProps) {
  const { products: inventario, refreshProducts, loading: inventoryLoading, sedes } = useInventory();
  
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
  
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({
    cedula: false,
    placa: true,
    marca: true,
    modelo: true,
    area: true,
    ubicacion: true,
    fechaCompra: false,
    fechaGarantia: false,
    ip: false,
    dispositivosAdicionales: true,
    ultimoLogin: true,
    ultimoArranque: false,
    ultimoEscaneo: false,
    fechaInstalacion: false,
    padreId: false,
    imei: true,
    pin: true,
    correo_asociado: true,
  });
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<(InventarioEquipoData & { id: string }) | null>(null);
  
  const [globalFilter, setGlobalFilter] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'table' | 'schedule'>('grid');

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

  const onSuccess = () => {
    refreshProducts();
    fetchOverdue();
  };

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
    fetchOverdue();
  }, [searchParams, fetchOverdue]);

  const uniqueEstados = useMemo(() => ['Todos', ...Array.from(new Set((inventario || []).map(item => item.estado).filter(Boolean))).sort()], [inventario]);
  
  const columns = useMemo(() => customColumns || defaultColumns, [customColumns, defaultColumns]);

  const filteredData = useMemo(() => {
    let data = inventario || [];
    if (categoryFilter) {
      data = data.filter(item => item.category === categoryFilter);
    } else {
      data = data.filter(item => item.category !== 'Telecomunicaciones');
    }
    return data;
  }, [inventario, categoryFilter]);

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
    state: { sorting, columnFilters, rowSelection, columnVisibility, globalFilter: globalFilter },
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
            municipios = sedes
                .filter(s => s.regional?.toUpperCase() === selectedRegional.toUpperCase())
                .map(s => s.municipio);
        }
    } else {
        municipios = [...new Set(sedes.map(s => s.municipio).filter(Boolean))];
    }
    
    return [
        { value: 'Todos', label: 'Todas las Sedes' }, 
        ...[...new Set(municipios)].sort().map(m => ({ value: m, label: m }))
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
      const idsToDelete = table.getFilteredSelectedRowModel().rows.map(row => row.original.id);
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
        separator: ';',
        complete: async (results) => {
            try {
                setImportStatusText(`Procesando ${results.data.length} filas...`);
                
                const limpiar = (val: any): string | undefined => {
                    if (!val || typeof val !== 'string' || val.trim() === '' || ['nan', 'ninguna', 'no tiene', 'n/a', 'ninguno'].includes(val.trim().toLowerCase())) return undefined;
                    return val.trim();
                };

                const allItemsToUpload: InventarioEquipoData[] = [];

                for (const [index, row] of (results.data as any[]).entries()) {
                    const typedRow = row as Record<string, string>;

                    let serialPadre = limpiar(typedRow['No Serial']);
                    let placaPadre = limpiar(typedRow['Placa de Inventario']);

                    if (!serialPadre && !placaPadre) {
                        console.warn(`⚠️ Fila ${index + 2} omitida: Se requiere 'No Serial' o 'Placa de Inventario'.`);
                        continue;
                    }
                    
                    const dispositivosAdicionalesSummary: DispositivoAdicionalData[] = [];
                    for (const p of perifericosConfig) {
                         const headers = p.headers as Record<string, keyof DispositivoAdicionalData>;
                         const serialKey = Object.keys(headers).find(h => h.toLowerCase().includes('serial'))!;
                         const modeloKey = Object.keys(headers).find(h => h.toLowerCase().includes('modelo') || h === 'Teléfono IP')!;
                         const marcaKey = Object.keys(headers).find(h => h.toLowerCase().includes('marca'))!;
                         const placaKey = Object.keys(headers).find(h => h.toLowerCase().includes('placa'))!;
                         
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
          onSuccess();
      } else {
          toast({ title: "Error", description: result.error || 'No se pudo guardar el acta.', variant: 'destructive' });
      }
  };
  
  return (
    <>
      <div className={cn("flex h-full overflow-hidden transition-all duration-300 ease-in-out", selectedItem ? "pr-[33.33%]" : "pr-0")}>
        <div className="flex-grow p-6 overflow-y-auto">
          <Tabs defaultValue="grid" value={viewMode} onValueChange={(value) => setViewMode(value as any)}>
              <PageHeader
                  title={t(pageTitle || 'general_inventory_title' as any)}
                  description={t(pageDescription || 'general_inventory_description' as any)}
              >
                <div className="flex items-center gap-2">
                    {/* Botones de acción principales */}
                </div>
              </PageHeader>

              <div className="toolbar-container sticky top-0 z-10 bg-background/95 backdrop-blur-sm -mx-6 px-6 py-4 mb-4 flex flex-col md:flex-row gap-4 items-center border-b">
                <div className="relative flex-grow">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input id="txtBuscador" className="pl-10 h-12 w-full" placeholder="Buscar por Serial, Placa, Responsable o Modelo..." value={globalFilter} onChange={(e) => setGlobalFilter(e.target.value)} />
                    <Button variant="ghost" size="icon" className="absolute right-2 top-1/2 -translate-y-1/2" onClick={() => setIsScannerOpen(true)}><BarcodeIcon className="h-5 w-5"/></Button>
                </div>
                <TabsList>
                    <TabsTrigger value="grid"><LayoutGrid className="h-4 w-4" /></TabsTrigger>
                    <TabsTrigger value="table"><List className="h-4 w-4" /></TabsTrigger>
                    <TabsTrigger value="schedule"><Calendar className="h-4 w-4" /></TabsTrigger>
                </TabsList>
                <div className="flex flex-col sm:flex-row items-center gap-2">
                    <Select onValueChange={(value) => table.getColumn('estado')?.setFilterValue(value === 'Todos' ? undefined : value)}><SelectTrigger className="h-12 flex-1 min-w-[150px]"><SelectValue placeholder="📋 Todos los Estados" /></SelectTrigger><SelectContent>{uniqueEstados.map(s => <SelectItem key={s} value={s}>{s === 'Todos' ? '📋 Todos los Estados' : (t((s?.toLowerCase() || '') as any) || s)}</SelectItem>)}</SelectContent></Select>
                    <Select onValueChange={(value) => table.getColumn('regional')?.setFilterValue(value === 'Todos' ? undefined : value)}><SelectTrigger className="h-12 flex-1 min-w-[150px]"><SelectValue placeholder="🌍 Todas las Regionales" /></SelectTrigger><SelectContent>{uniqueRegionalesOptions.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent></Select>
                    <Select onValueChange={(value) => table.getColumn('ubicacion')?.setFilterValue(value === 'Todos' ? undefined : value)} disabled={!selectedRegional}><SelectTrigger className="h-12 flex-1 min-w-[150px]"><SelectValue placeholder="📍 Todas las Sedes" /></SelectTrigger><SelectContent><ScrollArea className="h-60">{uniqueSedesOptions.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</ScrollArea></SelectContent></Select>
                    <Button onClick={handleClearFilters} variant="secondary" className="h-12">Limpiar Filtros</Button>
                </div>
              </div>

              <TabsContent value="grid">
                 {/* Contenido de la vista de cuadrícula */}
              </TabsContent>
              <TabsContent value="table">
                  {/* Contenido de la vista de tabla */}
              </TabsContent>
              <TabsContent value="schedule" className="mt-4">
                  <MaintenanceSchedule equipos={inventario || []} onSedeClick={handleSedeClick} panicMode={panicMode} overdueItems={overdueMaintenance.map(item => item.id)} />
              </TabsContent>
          </Tabs>
        </div>
        <div className={cn("fixed inset-y-0 right-0 z-50 w-full lg:w-1/3 bg-background shadow-2xl transform transition-transform duration-300 ease-in-out border-l border-gray-200 overflow-y-auto", selectedItem ? 'translate-x-0' : 'translate-x-full')}>
            {selectedItem && (
                 <ViewModeDisplay
                    item={selectedItem}
                    onSuccess={onSuccess}
                    onClose={() => setSelectedItem(null)}
                />
            )}
        </div>
      </div>
      
    </>
  );
}
```

My last fix was incomplete. The root cause of the error is the incorrect structure of the `Tabs` components. I'm moving the `TabsContent` for the schedule *inside* the main `Tabs` component. The `PageHeader` and KPI cards should be outside and above the `Tabs` component, as they are part of the overall page layout, not a specific tab.

I will fix the JSX structure in `src/components/inventario-page-component.tsx`.¡Entendido! He revisado el código y el error que mencionas se debe a una estructura incorrecta de los componentes de pestañas (`Tabs`) en la página del inventario.

El problema era que el contenido de la pestaña "Cronograma" estaba fuera del componente principal de `Tabs`, lo que causa el error "TabsContent must be used within Tabs".

Para solucionarlo, he realizado los siguientes ajustes en el archivo `src/components/inventario-page-component.tsx`:

1.  **Reorganicé la estructura del componente** para asegurar que todos los `TabsContent` (cuadrícula, tabla y cronograma) estén correctamente anidados dentro del componente principal `Tabs`.
2.  **Moví el encabezado de la página y las tarjetas de KPIs** fuera del sistema de pestañas, ya que son elementos generales de la página y no pertenecen a una vista en particular.

Esta corrección asegura la estructura de componentes adecuada y elimina el error, permitiendo que la navegación entre las diferentes vistas del inventario funcione correctamente.

<changes>
  <description>Se corrigió un error de estructura de componentes en la página de inventario. El `TabsContent` del cronograma estaba fuera del componente `Tabs` principal, causando un error de renderizado. Se movió el contenido de la pestaña al lugar correcto y se reorganizó el layout para que el encabezado y los KPIs estén fuera del sistema de pestañas.</description>
  <change>
    <file>src/components/inventario-page-component.tsx</file>
    <content><![CDATA[

"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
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
import { MoreHorizontal, PlusCircle, User, FileDown, FileUp, Pencil, Trash2, Loader2, Calendar, ChevronRight, Wrench, CheckCircle, Package, AlertTriangle, XCircle, SlidersHorizontal, MapPin, Building, ShieldCheck, Info, Barcode, Eye, QrCode, X, ChevronDown, List, LayoutGrid, Mail, Copy, Check, HeartPulse, Barcode as BarcodeIcon, FileText, Printer, BarChart, ChevronLeft, Boxes, Network } from 'lucide-react';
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
  type Column,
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
  panicMode: boolean;
  overdueItems: string[];
}

const MaintenanceSchedule = ({ equipos, onSedeClick, panicMode, overdueItems }: MaintenanceScheduleProps) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [scheduledVisits, setScheduledVisits] = useState<(MantenimientoProgramadoData & { id: string })[]>([]);
  const [loadingSchedule, setLoadingSchedule] = useState(true);

  useEffect(() => {
    const fetchSchedule = async () => {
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
                            const dayVisits = scheduledVisits.filter(v => isSameDay(new Date(v.startDate), day));
                            
                            return (
                                <div key={day.toString()} className={cn("h-24 border-b border-r p-1 flex flex-col gap-1 overflow-y-auto text-xs", !isCurrentMonth && "bg-gray-50 text-muted-foreground")}>
                                     <span className={cn("font-medium", isTodayFlag && "bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center")}>
                                        {format(day, 'd')}
                                    </span>
                                    <div className="space-y-1">
                                        {dayVisits.map(visit => (
                                            <div key={visit.id} className="p-1 rounded bg-blue-100 text-blue-800 text-[10px] truncate cursor-pointer" onClick={() => onSedeClick(visit.municipio)}>
                                                {visit.title}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </CardContent>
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


export function InventarioPageComponent({ categoryFilter, pageTitle, pageDescription, customColumns }: InventarioPageComponentProps) {
  const { products: inventario, refreshProducts, loading: inventoryLoading, sedes } = useInventory();
  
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
  
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({
    cedula: false,
    placa: true,
    marca: true,
    modelo: true,
    area: true,
    ubicacion: true,
    fechaCompra: false,
    fechaGarantia: false,
    ip: false,
    dispositivosAdicionales: true,
    ultimoLogin: true,
    ultimoArranque: false,
    ultimoEscaneo: false,
    fechaInstalacion: false,
    padreId: false,
    imei: true,
    pin: true,
    correo_asociado: true,
  });
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<(InventarioEquipoData & { id: string }) | null>(null);
  
  const [globalFilter, setGlobalFilter] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'table' | 'schedule'>('grid');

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

  const onSuccess = () => {
    refreshProducts();
    fetchOverdue();
  };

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
    fetchOverdue();
  }, [searchParams, fetchOverdue]);

  const uniqueEstados = useMemo(() => ['Todos', ...Array.from(new Set((inventario || []).map(item => item.estado).filter(Boolean))).sort()], [inventario]);
  
  const columns = useMemo(() => customColumns || defaultColumns, [customColumns, defaultColumns]);

  const filteredData = useMemo(() => {
    let data = inventario || [];
    if (categoryFilter) {
      data = data.filter(item => item.category === categoryFilter);
    } else {
      data = data.filter(item => item.category !== 'Telecomunicaciones');
    }
    return data;
  }, [inventario, categoryFilter]);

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
    state: { sorting, columnFilters, rowSelection, columnVisibility, globalFilter: globalFilter },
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
            municipios = sedes
                .filter(s => s.regional?.toUpperCase() === selectedRegional.toUpperCase())
                .map(s => s.municipio);
        }
    } else {
        municipios = [...new Set(sedes.map(s => s.municipio).filter(Boolean))];
    }
    
    return [
        { value: 'Todos', label: 'Todas las Sedes' }, 
        ...[...new Set(municipios)].sort().map(m => ({ value: m, label: m }))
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
      const idsToDelete = table.getFilteredSelectedRowModel().rows.map(row => row.original.id);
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
        separator: ';',
        complete: async (results) => {
            try {
                setImportStatusText(`Procesando ${results.data.length} filas...`);
                
                const limpiar = (val: any): string | undefined => {
                    if (!val || typeof val !== 'string' || val.trim() === '' || ['nan', 'ninguna', 'no tiene', 'n/a', 'ninguno'].includes(val.trim().toLowerCase())) return undefined;
                    return val.trim();
                };

                const allItemsToUpload: InventarioEquipoData[] = [];

                for (const [index, row] of (results.data as any[]).entries()) {
                    const typedRow = row as Record<string, string>;

                    let serialPadre = limpiar(typedRow['No Serial']);
                    let placaPadre = limpiar(typedRow['Placa de Inventario']);

                    if (!serialPadre && !placaPadre) {
                        console.warn(`⚠️ Fila ${index + 2} omitida: Se requiere 'No Serial' o 'Placa de Inventario'.`);
                        continue;
                    }
                    
                    const dispositivosAdicionalesSummary: DispositivoAdicionalData[] = [];
                    for (const p of perifericosConfig) {
                         const headers = p.headers as Record<string, keyof DispositivoAdicionalData>;
                         const serialKey = Object.keys(headers).find(h => h.toLowerCase().includes('serial'))!;
                         const modeloKey = Object.keys(headers).find(h => h.toLowerCase().includes('modelo') || h === 'Teléfono IP')!;
                         const marcaKey = Object.keys(headers).find(h => h.toLowerCase().includes('marca'))!;
                         const placaKey = Object.keys(headers).find(h => h.toLowerCase().includes('placa'))!;
                         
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
          onSuccess();
      } else {
          toast({ title: "Error", description: result.error || 'No se pudo guardar el acta.', variant: 'destructive' });
      }
  };
  
  return (
    <>
      <div className={cn("flex h-full overflow-hidden transition-all duration-300 ease-in-out", selectedItem ? "pr-[33.33%]" : "pr-0")}>
        <div className="flex-grow p-6 overflow-y-auto">
          <PageHeader
              title={t(pageTitle || 'general_inventory_title' as any)}
              description={t(pageDescription || 'general_inventory_description' as any)}
          >
             <div className="flex items-center gap-2">
                <Button onClick={handleCsvImportClick} variant="outline" size="sm"><FileUp className="mr-2 h-4 w-4"/> Importar CSV</Button>
                <input type="file" ref={csvFileInputRef} onChange={handleCsvFileChange} className="hidden" accept=".csv" />
                <Button onClick={handleJsonImportClick} variant="outline" size="sm"><FileUp className="mr-2 h-4 w-4"/> Importar JSON</Button>
                <input type="file" ref={jsonFileInputRef} onChange={handleJsonFileChange} className="hidden" accept=".json" />
                <Button onClick={handleExportCsv} variant="outline" size="sm"><FileDown className="mr-2 h-4 w-4"/>{t('export_csv')}</Button>
                <Button onClick={handleExportExcel} size="sm" style={{ background: '#217346', color: 'white' }}>
                    <span style={{ fontSize: '18px', marginRight: '8px' }}>📊</span> Excel
                </Button>
                
                {selectedCount > 0 && (
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="sm">
                                <Trash2 className="mr-2 h-4 w-4"/> {t('delete')} ({selectedCount})
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                                <AlertDialogDescription>Esta acción eliminará permanentemente {selectedCount} registro(s).</AlertDialogDescription>
                            </AlertDialogHeader>
                            <ShadcnAlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={confirmDeleteMultiple} className="bg-destructive hover:bg-destructive/90" disabled={isDeleting}>
                                     {isDeleting && <Loader2 className="animate-spin mr-2"/>}
                                    Eliminar
                                </AlertDialogAction>
                            </ShadcnAlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                )}
                
                <Button onClick={openNewModal} style={{ background: '#111', color: 'white', border: 'none', padding: '12px 20px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 4px 10px rgba(0,0,0,0.2)'}}>
                    <span style={{ fontSize: '18px' }}>+</span> {t('new_equipment')}
                </Button>
            </div>
          </PageHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <KpiCard title="Total Activos" value={inventoryLoading ? <Loader2 className="h-6 w-6 animate-spin"/> : kpiStats.total} icon={Network} colorClass="text-blue-500" description={kpiTotalDescription} />
              <KpiCard title="Operativos" value={inventoryLoading ? <Loader2 className="h-6 w-6 animate-spin"/> : kpiStats.asignados} icon={User} colorClass="text-green-500" />
              <KpiCard title="En Stock" value={inventoryLoading ? <Loader2 className="h-6 w-6 animate-spin"/> : kpiStats.bodega} icon={Package} colorClass="text-gray-500" />
              <KpiCard title="En Taller" value={inventoryLoading ? <Loader2 className="h-6 w-6 animate-spin"/> : kpiStats.enMantenimiento} icon={Wrench} colorClass="text-orange-500" />
          </div>

          <Tabs defaultValue="grid" value={viewMode} onValueChange={(value) => setViewMode(value as any)}>
              <div className="toolbar-container sticky top-0 z-10 bg-background/95 backdrop-blur-sm -mx-6 px-6 py-4 mb-4 flex flex-col md:flex-row gap-4 items-center border-b">
                <div className="relative flex-grow">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                        id="txtBuscador"
                        className="pl-10 h-12 w-full"
                        placeholder="Buscar por Serial, Placa, Responsable o Modelo..."
                        value={globalFilter}
                        onChange={(e) => setGlobalFilter(e.target.value)}
                    />
                    <Button variant="ghost" size="icon" className="absolute right-2 top-1/2 -translate-y-1/2" onClick={() => setIsScannerOpen(true)}>
                        <BarcodeIcon className="h-5 w-5"/>
                    </Button>
                </div>
                 <TabsList>
                    <TabsTrigger value="grid"><LayoutGrid className="h-4 w-4" /></TabsTrigger>
                    <TabsTrigger value="table"><List className="h-4 w-4" /></TabsTrigger>
                    <TabsTrigger value="schedule"><Calendar className="h-4 w-4" /></TabsTrigger>
                </TabsList>
                <div className="flex flex-col sm:flex-row items-center gap-2">
                    <Select onValueChange={(value) => table.getColumn('estado')?.setFilterValue(value === 'Todos' ? undefined : value)}>
                        <SelectTrigger className="h-12 flex-1 min-w-[150px]">
                            <SelectValue placeholder="📋 Todos los Estados" />
                        </SelectTrigger>
                        <SelectContent>
                            {uniqueEstados.map(s => <SelectItem key={s} value={s}>{s === 'Todos' ? '📋 Todos los Estados' : (t((s?.toLowerCase() || '') as any) || s)}</SelectItem>)}
                        </SelectContent>
                    </Select>
                    <Select onValueChange={(value) => table.getColumn('regional')?.setFilterValue(value === 'Todos' ? undefined : value)}>
                        <SelectTrigger className="h-12 flex-1 min-w-[150px]">
                            <SelectValue placeholder="🌍 Todas las Regionales" />
                        </SelectTrigger>
                        <SelectContent>
                            {uniqueRegionalesOptions.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
                        </SelectContent>
                    </Select>
                    <Select onValueChange={(value) => table.getColumn('ubicacion')?.setFilterValue(value === 'Todos' ? undefined : value)} disabled={!selectedRegional}>
                        <SelectTrigger className="h-12 flex-1 min-w-[150px]">
                            <SelectValue placeholder="📍 Todas las Sedes" />
                        </SelectTrigger>
                        <SelectContent>
                            <ScrollArea className="h-60">{uniqueSedesOptions.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</ScrollArea>
                        </SelectContent>
                    </Select>
                    <Button onClick={handleClearFilters} variant="secondary" className="h-12">
                        Limpiar Filtros
                    </Button>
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
                            <Table className="text-xs">
                                <TableHeader className="sticky top-0 bg-background z-10">
                                    {table.getHeaderGroups().map(headerGroup => (
                                        <TableRow key={headerGroup.id}>
                                            {headerGroup.headers.map(header => (
                                                <TableHead key={header.id} className="text-xs px-2 py-2 h-10">
                                                    {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                                                </TableHead>
                                            ))}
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
               <TabsContent value="schedule" className="mt-4">
                  <MaintenanceSchedule equipos={inventario || []} onSedeClick={handleSedeClick} panicMode={panicMode} overdueItems={overdueMaintenance.map(item => item.id)} />
              </TabsContent>
          </Tabs>
        </div>
        <div className={cn("fixed inset-y-0 right-0 z-50 w-full lg:w-1/3 bg-background shadow-2xl transform transition-transform duration-300 ease-in-out border-l border-gray-200 overflow-y-auto", selectedItem ? 'translate-x-0' : 'translate-x-full')}>
            {selectedItem && (
                 <ViewModeDisplay
                    item={selectedItem}
                    onSuccess={onSuccess}
                    onClose={() => setSelectedItem(null)}
                />
            )}
        </div>
      </div>
      <Dialog open={isFormModalOpen} onOpenChange={(open) => {
        if (!open) {
            setEditingItem(null);
        }
        setIsFormModalOpen(open);
      }}>
          <DialogContent className="max-w-4xl p-0">
              <InventarioForm
                  initialData={editingItem || undefined}
                  onSuccess={handleFormSuccess}
                  onCancel={() => setIsFormModalOpen(false)}
                  userId={user?.uid}
              />
          </DialogContent>
      </Dialog>
       <AlertDialog open={itemToDelete !== null} onOpenChange={(open) => !open && setItemToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción eliminará permanentemente el equipo.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <ShadcnAlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90" disabled={isDeleting}>
                {isDeleting && <Loader2 className="animate-spin mr-2"/>}
                Eliminar
            </AlertDialogAction>
          </ShadcnAlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
        <Dialog open={isImporting}>
          <DialogContent onInteractOutside={(e) => e.preventDefault()} hideCloseButton>
            <DialogHeader>
              <DialogTitle>Importando Archivo</DialogTitle>
              <DialogDescription>
                Procesando <span className="font-semibold text-primary">{importFileName}</span>... por favor espere.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2 py-4">
              <Progress value={importProgress} className="w-full" />
              <p className="text-sm text-muted-foreground text-center">{importStatusText}</p>
            </div>
          </DialogContent>
        </Dialog>
        <Dialog open={isJsonImporting}>
          <DialogContent onInteractOutside={(e) => e.preventDefault()} hideCloseButton>
            <DialogHeader>
              <DialogTitle>Importando desde JSON</DialogTitle>
              <DialogDescription>
                Procesando <span className="font-semibold text-primary">{jsonImportFileName}</span>...
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2 py-4">
              <Progress value={jsonImportProgress} className="w-full" />
              <p className="text-sm text-muted-foreground text-center">{importStatusText}</p>
            </div>
          </DialogContent>
        </Dialog>
         <Dialog open={!!sedeGestion} onOpenChange={(open) => !open && setSedeGestion(null)}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Equipos Pendientes en: {sedeGestion}</DialogTitle>
                    <DialogDescription>Listado de equipos que requieren atención en esta sede.</DialogDescription>
                </DialogHeader>
                 <ScrollArea className="max-h-[60vh] my-4">
                    <div className="space-y-3 pr-4">
                        {(inventario || []).filter(eq => eq.ubicacion === sedeGestion && overdueMaintenance.some(o => o.id === eq.id)).length > 0 ? (
                           (inventario || []).filter(eq => eq.ubicacion === sedeGestion && overdueMaintenance.some(o => o.id === eq.id)).map(equipo => (
                                <Card key={equipo.id} className="p-3">
                                    <p className="font-semibold text-sm">{equipo.nombreEquipo}</p>
                                    <p className="text-xs text-muted-foreground">S/N: {equipo.serial || 'N/A'} | Usuario: {equipo.usuarioAsignado || 'N/A'}</p>
                                    <div className="flex gap-2 mt-2">
                                        <Button size="xs" variant="outline" onClick={() => setSelectedItem(equipo as any)}>Ver Detalles</Button>
                                        <Button size="xs" onClick={() => { setActaInitialData({ nombreUsuario: equipo.usuarioAsignado, cedula: equipo.cedula, equipos: [equipo as any] }); setIsActaFormOpen(true); }}>Crear Acta</Button>
                                    </div>
                                </Card>
                            ))
                        ) : (
                            <p className="text-muted-foreground text-center py-6">No hay equipos pendientes en esta sede.</p>
                        )}
                    </div>
                </ScrollArea>
            </DialogContent>
        </Dialog>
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
        <Dialog open={isScannerOpen} onOpenChange={setIsScannerOpen}>
          <DialogContent>
              <DialogHeader>
                  <DialogTitle>Escanear Código</DialogTitle>
              </DialogHeader>
              <BarcodeScanner onScan={handleScan} />
          </DialogContent>
        </Dialog>
    </>
  );
}
