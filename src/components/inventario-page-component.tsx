

"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef, Suspense } from 'react';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, horizontalListSortingStrategy, useSortable, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
    deleteInventarioEquipo,
    importInventarioEquipos,
    deleteMultipleInventarioEquipos,
    updateMultipleInventarioEquipos,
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
import { SaveMantenimientoProgramadoSchema, equipoEstados, equipoTipos, equipoMarcas } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuCheckboxItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
    MoreHorizontal, PlusCircle, User, FileDown, FileUp, Pencil, Trash2, Loader2, Calendar,
    ChevronRight, Wrench, CheckCircle, Package, AlertTriangle, X, SlidersHorizontal,
    MapPin, Building, ShieldCheck, Info, Barcode, Eye, QrCode, ChevronDown, List, LayoutGrid, Mail, Copy, Check, HeartPulse,
    Barcode as BarcodeIcon, FileText, Printer, BarChart, ChevronLeft, Boxes, Network, Laptop, Monitor, Scan,
    GripVertical, Save, Cpu, HardDrive, ArrowRight, ArrowLeftRight, Link as LinkIcon, Server
  } from 'lucide-react';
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
import { format, differenceInDays, isValid, addMonths, startOfWeek, endOfWeek, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay } from 'date-fns';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import type { UserOptions } from 'jspdf-autotable';
import { useLanguage } from '@/context/language-context';
import { useInventory } from '@/contexts/inventory-context';
import * as XLSX from 'xlsx';
import {
    regions,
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
import { dependenciaOptions } from '@/lib/options';
import { Separator } from '@/components/ui/separator';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
        (pc.ubicacion || '').toLowerCase().includes(search) ||
        (pc.cedula || '').toLowerCase().includes(search);

    return match;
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
  
export function InventarioPageComponent({ categoryFilter, pageTitle, pageDescription, customColumns }: InventarioPageComponentProps) {
    const {
        equipos: inventario,
        sedes,
        loading: inventoryLoading,
        refreshEquipos,
    } = useInventory();
    
    const [itemToDelete, setItemToDelete] = useState<(InventarioEquipoData & { id: string | 'multiple' }) | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [selectedItem, setSelectedItem] = useState<(InventarioEquipoData & { id: string; dispositivosAdicionales: any[]; }) | null>(null);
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
    const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
    const [categoryFilterState, setCategoryFilterState] = useState('Todos');
    const { toast } = useToast();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { t } = useLanguage();
    const { user, userProfile } = useAuth();
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [isMassUpdateOpen, setIsMassUpdateOpen] = useState(false);
    const [massUpdatePayload, setMassUpdatePayload] = useState<Partial<InventarioEquipoData>>({});
    const [isSaving, setIsSaving] = useState(false);
  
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
        id: 'dispositivosAdicionales',
        accessorKey: 'dispositivosAdicionales',
        header: t('peripherals'),
        cell: ({ row }) => {
          const dispositivos = row.original.dispositivosAdicionales;
          if (!dispositivos || dispositivos.length === 0) {
            return <span className="text-muted-foreground">-</span>;
          }
          return (
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="sm" className="h-auto p-1" onClick={(e) => e.stopPropagation()}>
                  <Badge variant="secondary">{dispositivos.length} periférico(s)</Badge>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80" onClick={(e) => e.stopPropagation()}>
                <div className="space-y-2">
                  <h4 className="font-medium leading-none">Periféricos Vinculados</h4>
                  <div className="space-y-3 pt-2">
                    {dispositivos.map((device, index) => {
                        const DeviceIcon = getIconForDeviceType(device.tipo);
                        return (
                            <div key={index} className="flex items-start gap-3 text-xs">
                                <DeviceIcon className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                                <div>
                                    <p className="font-semibold text-sm">{device.tipo} {device.marca}</p>
                                    <p className="text-muted-foreground">Modelo: {device.modelo || 'N/A'}</p>
                                    <p className="text-muted-foreground">S/N: {device.serial || 'N/A'} | Placa: {device.placa || 'N/A'}</p>
                                </div>
                            </div>
                        )
                    })}
                  </div>
                </div>
              </PopoverContent>
            </Popover>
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
            
            const regionInfo = regions.find(r => r.name === value);
            if (regionInfo && regionInfo.subRegions) {
                const subRegionNames = regionInfo.subRegions.map(sr => sr.name);
                return subRegionNames.includes(rowValue);
            }
            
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
    const [columnOrder, setColumnOrder] = useState<string[]>(getInitialColumnOrder());
  
    useEffect(() => {
      const state = { sorting, columnFilters, columnVisibility, columnOrder, rowSelection };
      localStorage.setItem(TABLE_STATE_KEY, JSON.stringify(state));
    }, [sorting, columnFilters, columnVisibility, columnOrder, rowSelection]);

    useEffect(() => {
        const search = searchParams.get('search');
        if (search) {
            setGlobalFilter(search);
        }
    }, [searchParams]);
  
    const uniqueEstados = useMemo(() => ['Todos', ...Array.from(new Set((inventario || []).map(item => item.estado).filter(Boolean))).sort()], [inventario]);
  
    const dataForTable = useMemo(() => {
        if (!inventario) return [];
        let data = inventario;
    
        if (categoryFilter) {
            const lowerCaseCategoryFilter = categoryFilter.toLowerCase();
            data = data.filter(item => item.category?.toLowerCase() === lowerCaseCategoryFilter);
        }
        
        const hasActiveFilters = !!globalFilter || columnFilters.length > 0 || categoryFilterState !== 'Todos';

        if (!hasActiveFilters && !categoryFilter) {
            data = data.filter(p => (p.tipo || '').toLowerCase() !== 'telecomunicaciones');
        }
        
        if(categoryFilterState !== 'Todos') {
            const lowerCaseCategory = categoryFilterState.toLowerCase();
            if (lowerCaseCategory === 'computadores') {
                data = data.filter(p => ['laptop', 'escritorio', 'todo en uno', 'portatil'].includes((p.tipo || '').toLowerCase()));
            } else if (lowerCaseCategory === 'impresoras') {
                 data = data.filter(p => (p.tipo || '').toLowerCase().includes('impresora'));
            } else if (lowerCaseCategory === 'escaneres') {
                 data = data.filter(p => (p.tipo || '').toLowerCase().includes('escaner'));
            } else if (lowerCaseCategory === 'monitores') {
                 data = data.filter(p => (p.tipo || '').toLowerCase().includes('monitor'));
            }
        }

        return data;
    }, [inventario, categoryFilter, categoryFilterState, globalFilter, columnFilters]);
    
    const table = useReactTable({
      data: dataForTable,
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
  
    const uniqueRegionalesOptions = useMemo(() => {
        if (!sedes) return [{ value: 'Todos', label: t('all_regionals') }];
        const unique = [...new Set(sedes.map(s => s.regional).filter(Boolean))];
        return [
            { value: 'Todos', label: t('all_regionals') },
            ...unique.sort().map(r => ({ value: r, label: r })),
        ];
    }, [sedes, t]);
  
    const uniqueSedesOptions = useMemo(() => {
        if (!sedes) return [];
        let municipios = new Set<string>();

        if (selectedRegional && selectedRegional !== 'Todos') {
            const regionInfo = regions.find(r => r.name === selectedRegional);
            if (regionInfo?.subRegions) {
                const regionalSedes = sedes.filter(s => regionInfo.subRegions.some(sub => sub.name === s.regional));
                regionalSedes.forEach(s => {
                    if (s.municipio) municipios.add(s.municipio);
                });
            } else {
                 sedes.forEach(s => {
                    if (s.regional?.toUpperCase() === selectedRegional.toUpperCase() && s.municipio) {
                        municipios.add(s.municipio);
                    }
                });
            }
        } else {
             sedes.forEach(s => {
                if(s.municipio) municipios.add(s.municipio);
            });
        }
        return [
          { value: 'Todos', label: 'Todas las Sedes' },
          ...Array.from(municipios).sort().map(m => ({ value: m, label: m }))
      ];
    }, [sedes, selectedRegional]);
  
    const handleClearFilters = () => {
      setGlobalFilter('');
      table.resetColumnFilters();
      setCategoryFilterState('Todos');
    };
  
     const prepareDataForExport = (data: (InventarioEquipoData & { id: string })[]) => {
      const headers = [
        'nombre equipo', 'activo fijo', 'serial_no', 'hardware', 'estado', 'manufacturer', 'in_service', 'type', 'physicalsubtype', 'service_level', 'notes', 'Usuario', 'Cédula', 'customer', 'building_id', 'storage_room', 'Service Tag', 'Precio de Compra', 'Fecha de Compra', 'FECHA DE GARANTIA',
        'Escáner', 'Escáner placa', 'Escáner serial', 'ESTADO Escáner',
        'Impresora', 'Impresora Placa', 'Impresora Serial', 'ESTADO Impresora',
        'Monitor', 'Monitor Placa', 'Monitor Serial', 'ESTADO Monitor',
        'Teléfono IP', 'Teléfono IP Placa', 'Teléfono IP Serial', 'ESTADO Teléfono IP',
        'OTRO DISPOSITIVO', 'Placa', 'Serial', 'ESTADO Otro'
      ];
    
      const dataToExport = data.map(equipo => {
          const row: Record<string, string | number | undefined> = {
            'nombre equipo': equipo.nombreEquipo || '',
            'activo fijo': equipo.activoFijo || '',
            'serial_no': equipo.serial || '',
            'hardware': equipo.tipo || '',
            'estado': equipo.estado || '',
            'manufacturer': equipo.marca || '',
            'in_service': equipo.fechaInstalacion ? format(new Date(equipo.fechaInstalacion as string), 'yyyy-MM-dd') : '',
            'type': equipo.tipo || '',
            'physicalsubtype': '',
            'service_level': '',
            'notes': equipo.observaciones || '',
            'Usuario': equipo.usuarioAsignado || '',
            'Cédula': equipo.cedula || '',
            'customer': equipo.area || '',
            'building_id': equipo.regional || '',
            'storage_room': equipo.ubicacion || '',
            'Service Tag': equipo.serial || '',
            'Precio de Compra': equipo.purchasePrice || '',
            'Fecha de Compra': equipo.fechaCompra ? format(new Date(equipo.fechaCompra as string), 'yyyy-MM-dd') : '',
            'FECHA DE GARANTIA': equipo.fechaGarantia ? format(new Date(equipo.fechaGarantia as string), 'yyyy-MM-dd') : ''
          };
          
          const peripherals = equipo.dispositivosAdicionales || [];
          const peripheralTypes = [
            { type: 'Escáner', header: 'Escáner', placaKey: 'Escáner placa', serialKey: 'Escáner serial', estadoKey: 'ESTADO Escáner' },
            { type: 'Impresora', header: 'Impresora', placaKey: 'Impresora Placa', serialKey: 'Impresora Serial', estadoKey: 'ESTADO Impresora' },
            { type: 'Monitor', header: 'Monitor', placaKey: 'Monitor Placa', serialKey: 'Monitor Serial', estadoKey: 'ESTADO Monitor' },
            { type: 'Teléfono IP', header: 'Teléfono IP', placaKey: 'Teléfono IP Placa', serialKey: 'Teléfono IP Serial', estadoKey: 'ESTADO Teléfono IP' },
            { type: 'OTRO DISPOSITIVO', header: 'OTRO DISPOSITIVO', placaKey: 'Placa', serialKey: 'Serial', estadoKey: 'ESTADO Otro' }
          ];
                        
          peripheralTypes.forEach(p => {
              const device = peripherals.find(dev => dev.tipo === p.type);
              if (device) {
                  row[p.header] = `${device.marca || ''} ${device.modelo || ''}`.trim();
                  row[p.placaKey] = device.placa || '';
                  row[p.serialKey] = device.serial || '';
                  row[p.estadoKey] = ''; // Estado for peripherals not implemented yet
              } else {
                  row[p.header] = '';
                  row[p.placaKey] = '';
                  row[p.serialKey] = '';
                  row[p.estadoKey] = '';
              }
          });

          return row;
      });

      return { headers, dataToExport };
    };
  
    const handleExportExcel = () => {
        const datos = table.getFilteredRowModel().rows.map(row => row.original);
        const { headers, dataToExport } = prepareDataForExport(datos);
        
        const worksheet = XLSX.utils.json_to_sheet(dataToExport, { header: headers, skipHeader: true });
        // Manually prepend headers
        XLSX.utils.sheet_add_aoa(worksheet, [headers], { origin: "A1" });

        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Inventario");
        
        // Using PapaParse to generate CSV with semicolon delimiter, as xlsx library might default to comma.
        const csvOutput = Papa.unparse(dataToExport, { header: true, columns: headers, delimiter: ';' });
        const blob = new Blob([`\uFEFF${csvOutput}`], { type: 'text/csv;charset=utf-8;' });
        
        const filename = (datos.length === 0) ? `plantilla_inventario_${new Date().toISOString().split('T')[0]}.csv` : `inventario_export_${new Date().toISOString().split('T')[0]}.csv`;
        
        saveAs(blob, filename);

        if (datos.length === 0) {
            toast({ title: "Plantilla de inventario exportada", description: "El archivo contiene solo las cabeceras.", variant: "default" });
        } else {
             toast({ title: "Exportación completada", description: `${datos.length} registros exportados.` });
        }
    };
  
    const handleFormSuccessAndRefresh = useCallback(() => {
        setIsFormModalOpen(false);
        setEditingItem(null);
        refreshEquipos();
        if (selectedItem) {
          const updatedItem = inventario.find(i => i.id === selectedItem.id);
          if (updatedItem) {
              setSelectedItem(updatedItem as InventarioEquipoData & { id: string; dispositivosAdicionales: any[]; });
          }
        }
    }, [refreshEquipos, selectedItem, inventario]);
  
    const handleDelete = async () => {
        if (!itemToDelete) return;
        setIsDeleting(true);
        let result;
        let successMessage = '';
        const currentSelectedCount = Object.keys(rowSelection).length;
    
        if (itemToDelete.id === 'multiple' && currentSelectedCount > 0) {
            const idsToDelete = table.getSelectedRowModel().rows.map(row => row.original.id);
            result = await deleteMultipleInventarioEquipos(idsToDelete);
            if (result.success) {
                successMessage = `${result.deletedCount} equipos han sido eliminados.`;
                setRowSelection({});
            }
        } else if(itemToDelete.id !== 'multiple') {
            result = await deleteInventarioEquipo(itemToDelete.id!);
            if (result.success) {
                successMessage = `El equipo "${itemToDelete.nombreEquipo}" ha sido eliminado.`;
            }
        } else {
            result = { success: false, error: 'No se seleccionaron elementos para eliminar.' };
        }
    
        if (result.success) {
            toast({ title: "Éxito", description: successMessage });
            refreshEquipos();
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

    const handleCsvImportClick = () => {
      csvFileInputRef.current?.click();
    };

    const handleJsonImportClick = () => {
      jsonFileInputRef.current?.click();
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
                  let skippedCount = 0;
                  const allItemsToUpload: InventarioEquipoData[] = [];
                  const allDocIds = new Set<string>();
  
                  const getVal = (row: any, key: string) => {
                      const foundKey = Object.keys(row).find(k => k.trim().toLowerCase() === key.toLowerCase());
                      return foundKey ? row[foundKey]?.trim() : '';
                  };

                  for (const [index, row] of (results.data as any[]).entries()) {
                      setImportProgress((index / results.data.length) * 50);
  
                      let serialPadre = getVal(row, 'serial_no') || getVal(row, 'Service Tag');
                      let placaPadre = getVal(row, 'activo fijo');

                      if (!serialPadre && !placaPadre) {
                          console.warn(`⚠️ Fila ${index + 2} omitida: Se requiere 'serial_no' o 'activo fijo'.`);
                          skippedCount++;
                          continue;
                      }
  
                      const docIdPadre = (placaPadre || serialPadre)!.replace(/[^a-zA-Z0-9-_]/g, '').trim();
                      if (!docIdPadre || allDocIds.has(docIdPadre)) {
                          console.warn(`⚠️ Fila ${index + 2} omitida: ID de documento duplicado o inválido: ${docIdPadre}.`);
                          skippedCount++;
                          continue;
                      }
                      allDocIds.add(docIdPadre);
  
                      const dispositivosAdicionales: DispositivoAdicionalData[] = [];
                       const peripheralTypes = [
                        { type: 'Escáner', header: 'Escáner', placaKey: 'Escáner placa', serialKey: 'Escáner serial' },
                        { type: 'Impresora', header: 'Impresora', placaKey: 'Impresora Placa', serialKey: 'Impresora Serial' },
                        { type: 'Monitor', header: 'Monitor', placaKey: 'Monitor Placa', serialKey: 'Monitor Serial' },
                        { type: 'Teléfono IP', header: 'Teléfono IP', placaKey: 'Teléfono IP Placa', serialKey: 'Teléfono IP Serial' },
                        { type: 'OTRO DISPOSITIVO', header: 'OTRO DISPOSITIVO', placaKey: 'Placa', serialKey: 'Serial' }
                      ];
                        
                      peripheralTypes.forEach(p => {
                          const nombre = getVal(row, p.header);
                          const placa = getVal(row, p.placaKey);
                          const serial = getVal(row, p.serialKey);
                          
                          if(nombre || placa || serial) {
                              const [marca, ...modeloParts] = nombre.split(' ');
                              const modelo = modeloParts.join(' ');
                              dispositivosAdicionales.push({
                                  tipo: p.type === 'OTRO DISPOSITIVO' ? nombre.split(' ')[0] || 'Otro' : p.type,
                                  marca: marca,
                                  modelo: modelo,
                                  placa: placa,
                                  serial: serial
                              });
                          }
                      });
  
                      const physicalSubtype = getVal(row, 'physicalsubtype');
                      const serviceLevel = getVal(row, 'service_level');
                      let notes = getVal(row, 'notes');
                      if (physicalSubtype) notes = `Physical Subtype: ${physicalSubtype}\n${notes}`;
                      if (serviceLevel) notes = `Service Level: ${serviceLevel}\n${notes}`;

                      const fechaCompraStr = getVal(row, 'Fecha de Compra');
                      const fechaGarantiaStr = getVal(row, 'FECHA DE GARANTIA');

                      const dataPadre: InventarioEquipoData = {
                          placa: placaPadre,
                          serial: serialPadre,
                          tipo: getVal(row, 'hardware') || getVal(row, 'type'),
                          nombreEquipo: getVal(row, 'nombre equipo'),
                          marca: getVal(row, 'manufacturer'),
                          modelo: '', 
                          usuarioAsignado: getVal(row, 'Usuario'),
                          cedula: getVal(row, 'Cédula'),
                          email: '',
                          regional: getVal(row, 'building_id'),
                          ubicacion: getVal(row, 'storage_room'),
                          area: getVal(row, 'customer'),
                          discoDuro: '',
                          processorType: '',
                          memoria: '',
                          sistemaOperativo: '',
                          estado: getVal(row, 'estado'),
                          padreId: null,
                          createdAt: new Date(),
                          fechaCompra: fechaCompraStr ? new Date(fechaCompraStr) : undefined,
                          fechaGarantia: fechaGarantiaStr ? new Date(fechaGarantiaStr) : undefined,
                          observaciones: notes,
                          activoFijo: getVal(row, 'activo fijo'),
                          dispositivosAdicionales: dispositivosAdicionales
                      };
                      allItemsToUpload.push(dataPadre);
                  }
  
                  setImportProgress(50);
                  setImportStatusText(`Enviando ${allItemsToUpload.length} registros a la base de datos...`);
  
                  const result = await importInventarioEquipos(allItemsToUpload);
  
                  if (result.success) {
                      setImportProgress(100);
                      setImportStatusText('¡Completado!');
                      toast({ title: "Importación CSV Exitosa", description: `${result.updatedCount || 0} activos procesados. Omitidos: ${skippedCount}.` });
                      await refreshEquipos();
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
              await refreshEquipos();
  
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

    const handleScan = (code: string) => {
      setGlobalFilter(code);
      setIsScannerOpen(false);
      toast({ title: "Código Escaneado", description: `Buscando activo con serial/placa: ${code}`});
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
    
    const handleMassUpdatePayloadChange = (key: keyof InventarioEquipoData, value: any) => {
        setMassUpdatePayload(prev => ({...prev, [key]: value }));
    };

    const handleMassUpdate = async () => {
        const updateData: Partial<InventarioEquipoData> = {};
        
        for (const key in massUpdatePayload) {
            const value = massUpdatePayload[key as keyof typeof massUpdatePayload];
            if (value !== '' && value !== null && value !== undefined) {
                updateData[key as keyof InventarioEquipoData] = value as any;
            }
        }
    
        if (Object.keys(updateData).length === 0) {
            toast({ title: "No hay cambios", description: "Por favor, especifica al menos un campo para actualizar.", variant: "default" });
            return;
        }

        if (selectedCount === 0) {
            toast({ title: "No hay equipos seleccionados", description: "Por favor, selecciona al menos un equipo de la tabla.", variant: "destructive" });
            return;
        }
    
        if (!user) {
            toast({ title: "Error", description: "Debes iniciar sesión para realizar esta acción.", variant: "destructive" });
            return;
        }
    
        setIsSaving(true);
    
        const updates = selectedItems.map(item => {
            const finalUpdateData = { ...updateData };

            if (updateData.nombreEquipo && typeof updateData.nombreEquipo === 'string') {
                finalUpdateData.nombreEquipo = updateData.nombreEquipo.replace(/\{(\w+)\}/g, (_match, key) => {
                    return (item as any)[key] || '';
                });
            }
            
            return {
                id: item.id,
                data: finalUpdateData
            };
        });
        
        const result = await updateMultipleInventarioEquipos(updates, user.uid);
    
        if (result.success) {
            toast({ title: "Éxito", description: `${result.updatedCount} equipos han sido actualizados.` });
            await refreshEquipos();
            setIsMassUpdateOpen(false);
            setMassUpdatePayload({}); // Reset payload
            table.resetRowSelection();
        } else {
            toast({ title: "Error", description: result.error, variant: "destructive" });
        }
    
        setIsSaving(false);
    };

    const selectedCount = table.getFilteredSelectedRowModel().rows.length;
    const selectedItems = table.getSelectedRowModel().rows.map(row => row.original);
  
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
  
    const isFiltered = !!globalFilter || columnFilters.length > 0;
    const kpiTotalDescription = isFiltered
      ? `de ${inventario?.length || 0} activos en total`
      : `${inventario?.length || 0} activos en total`;

    return (
        <div className="w-full">
            {selectedItem && (
                <div 
                    className="fixed inset-0 bg-black/40 z-40 animate-in fade-in-50"
                    onClick={() => setSelectedItem(null)} 
                />
            )}
            <PageHeader
                title={t(pageTitle || 'general_inventory_title' as any)}
                description={t(pageDescription || 'general_inventory_description' as any)}
            >
              <div className="flex items-center gap-2">
                  {selectedCount > 0 && (
                      <>
                        <Button variant="destructive" size="sm" onClick={() => setItemToDelete({ id: 'multiple' } as any)}>
                            <Trash2 className="mr-2 h-4 w-4" /> Eliminar ({selectedCount})
                        </Button>
                        <Button size="sm" onClick={() => setIsMassUpdateOpen(true)}>
                            <Pencil className="mr-2 h-4 w-4" /> Actualización Masiva
                        </Button>
                      </>
                  )}
                  <Button asChild variant="outline" size="sm">
                      <Link href="/operaciones/cronograma-mantenimiento">
                          <Calendar className="mr-2 h-4 w-4" />
                          Cronograma
                      </Link>
                  </Button>
                  <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm">
                              <FileUp className="mr-2 h-4 w-4" />
                              {t('import')}
                          </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                          <DropdownMenuItem onSelect={handleCsvImportClick}>
                              {t('import_from_csv')}
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={handleJsonImportClick}>
                              {t('import_from_json')}
                          </DropdownMenuItem>
                      </DropdownMenuContent>
                  </DropdownMenu>
                  
                  <input
                    type="file"
                    ref={csvFileInputRef}
                    onChange={handleCsvFileChange}
                    className="hidden"
                    accept=".csv"
                  />
                  <input
                    type="file"
                    ref={jsonFileInputRef}
                    onChange={handleJsonFileChange}
                    className="hidden"
                    accept=".json"
                  />

                  <Button variant="outline" size="sm" onClick={handleExportExcel}>
                      <FileDown className="mr-2 h-4 w-4" />
                      {t('export_excel')}
                  </Button>
                  
                  <Button size="sm" onClick={() => openNewModal()}>
                      <PlusCircle className="mr-2 h-4 w-4"/>
                      {t('new_equipment')}
                  </Button>
              </div>
            </PageHeader>
            <Tabs defaultValue="grid" value={viewMode} onValueChange={(value) => setViewMode(value as any)}>
                <div className="toolbar-container sticky top-16 z-20 bg-background/95 backdrop-blur-sm -mx-6 px-6 py-4 mb-4 flex flex-col md:flex-row gap-4 items-center border-b">
                  <div className="relative flex-grow">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                      <Input id="txtBuscador" className="pl-10 h-12 w-full" placeholder="Buscar por Serial, Placa, Responsable o Modelo..." value={globalFilter} onChange={(e) => setGlobalFilter(e.target.value)} />
                      <Button variant="ghost" size="icon" className="absolute right-2 top-1/2 -translate-y-1/2" onClick={() => setIsScannerOpen(true)}><BarcodeIcon className="h-5 w-5"/></Button>
                  </div>
                   <TabsList>
                      <TabsTrigger value="grid"><LayoutGrid className="h-4 w-4" /></TabsTrigger>
                      <TabsTrigger value="table"><List className="h-4 w-4" /></TabsTrigger>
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
                        <Select onValueChange={(value) => setCategoryFilterState(value)} value={categoryFilterState}>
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
                          <div className="overflow-auto max-h-[70vh]">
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
            </Tabs>
          
        <motion.div 
            className={cn("fixed inset-y-0 right-0 z-50 w-full max-w-4xl bg-background shadow-2xl border-l transition-transform duration-300 ease-in-out", selectedItem ? "translate-x-0" : "translate-x-full")}
            initial={{ x: "100%" }}
            animate={{ x: selectedItem ? "0%" : "100%" }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
        >
            {selectedItem && <ViewModeDisplay item={selectedItem} onSuccess={handleFormSuccessAndRefresh} onClose={() => setSelectedItem(null)} />}
        </motion.div>
        
      <AlertDialog open={itemToDelete !== null} onOpenChange={(open) => !open && setItemToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás absolutamente seguro?</AlertDialogTitle>
            <AlertDialogDescription>
                {itemToDelete?.id === 'multiple'
                  ? `Esta acción eliminará permanentemente ${selectedCount} registro(s).`
                  : `Esta acción no se puede deshacer. Esto eliminará permanentemente el activo ${itemToDelete?.nombreEquipo}.`
                }
            </AlertDialogDescription>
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
    <Dialog open={isMassUpdateOpen} onOpenChange={(open) => {
        if (!open) setMassUpdatePayload({});
        setIsMassUpdateOpen(open);
    }}>
        <DialogContent className="max-w-2xl">
            <DialogHeader>
                <DialogTitle>Actualización Masiva de Equipos</DialogTitle>
                <DialogDescription>
                    Se actualizarán {selectedCount} equipos. Completa solo los campos que deseas modificar en lote.
                </DialogDescription>
            </DialogHeader>
             <div className="py-4 space-y-4 max-h-[60vh] overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label>Estado</Label>
                        <Select onValueChange={(v) => handleMassUpdatePayloadChange('estado', v === 'NONE' ? '' : v)}>
                            <SelectTrigger><SelectValue placeholder="No cambiar" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="NONE">(No cambiar)</SelectItem>
                                {equipoEstados.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                     <div className="space-y-2">
                        <Label>Usuario Asignado</Label>
                        <Input placeholder="Dejar en blanco para no cambiar" onChange={(e) => handleMassUpdatePayloadChange('usuarioAsignado', e.target.value)} />
                    </div>
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <div className="space-y-2">
                        <Label>Regional</Label>
                        <Select onValueChange={(v) => handleMassUpdatePayloadChange('regional', v === 'NONE' ? '' : v)}>
                            <SelectTrigger><SelectValue placeholder="No cambiar" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="NONE">(No cambiar)</SelectItem>
                                {uniqueRegionalesOptions.slice(1).map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                     <div className="space-y-2">
                        <Label>Sede/Municipio</Label>
                         <Select onValueChange={(v) => handleMassUpdatePayloadChange('ubicacion', v === 'NONE' ? '' : v)}>
                            <SelectTrigger><SelectValue placeholder="No cambiar" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="NONE">(No cambiar)</SelectItem>
                                {uniqueSedesOptions.slice(1).map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                 </div>
                  <div className="space-y-2">
                    <Label>Área/Dependencia</Label>
                    <Select onValueChange={(v) => handleMassUpdatePayloadChange('area', v === 'NONE' ? '' : v)}>
                        <SelectTrigger><SelectValue placeholder="No cambiar" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="NONE">(No cambiar)</SelectItem>
                            {dependenciaOptions.map(d => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>

                <Separator />

                <div className="space-y-2">
                    <Label htmlFor="name-template">Plantilla para Nombre de Equipo (Opcional)</Label>
                    <Input 
                        id="name-template"
                        onChange={(e) => handleMassUpdatePayloadChange('nombreEquipo', e.target.value)}
                        placeholder="Ej: {tipo}-{ubicacion}-{placa}"
                    />
                    <p className="text-xs text-muted-foreground">
                        Variables: {`{tipo}, {marca}, {modelo}, {serial}, {placa}, {ubicacion}, {usuarioAsignado}`}
                    </p>
                </div>
                 <div className="py-4">
                    <h4 className="text-sm font-semibold mb-2">Vista Previa (primeros 5)</h4>
                    <div className="space-y-1 text-xs p-2 border rounded-md bg-muted">
                        {selectedItems.slice(0, 5).map(item => {
                            let newName = massUpdatePayload.nombreEquipo || item.nombreEquipo;
                            if (massUpdatePayload.nombreEquipo && typeof massUpdatePayload.nombreEquipo === 'string') {
                                newName = massUpdatePayload.nombreEquipo.replace(/\{(\w+)\}/g, (_match, key) => {
                                    return (item as any)[key] || '';
                                });
                            }
                            return (
                                <div key={item.id} className="text-xs flex items-center gap-2">
                                    <span className="text-muted-foreground truncate w-40">{item.nombreEquipo}</span>
                                    <ArrowRight className="h-3 w-3 shrink-0"/>
                                    <span className="font-semibold truncate">{newName}</span>
                                </div>
                            )
                        })}
                    </div>
                </div>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => setIsMassUpdateOpen(false)}>Cancelar</Button>
                <Button onClick={handleMassUpdate} disabled={isSaving}>
                    {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                    Actualizar {selectedCount} Equipos
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>

    <Dialog open={isFormModalOpen} onOpenChange={setIsFormModalOpen}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <PageHeader
          title={editingItem ? 'Editar Equipo' : 'Nuevo Equipo'}
          description="Diligencia los detalles del activo tecnológico."
        />
         <InventarioForm
            initialData={editingItem || undefined}
            onSuccess={handleFormSuccessAndRefresh}
            onCancel={() => setIsFormModalOpen(false)}
            userId={user?.uid}
        />
      </DialogContent>
     </Dialog>
     <Dialog open={isScannerOpen} onOpenChange={setIsScannerOpen}>
          <DialogContent>
              <DialogHeader>
                  <DialogTitle>Escanear Código de Barras / QR</DialogTitle>
              </DialogHeader>
              <BarcodeScanner onScan={handleScan} />
          </DialogContent>
     </Dialog>

     <Dialog open={isImporting}>
          <DialogContent hideCloseButton>
              <DialogHeader><DialogTitle>Importando Archivo CSV</DialogTitle><DialogDescription>Procesando <strong>{importFileName}</strong>... por favor espere.</DialogDescription></DialogHeader>
              <div className="py-4 space-y-2"><Progress value={importProgress} /><p className="text-sm text-muted-foreground text-center">{importStatusText}</p></div>
          </DialogContent>
     </Dialog>
     <Dialog open={isJsonImporting}>
          <DialogContent hideCloseButton>
              <DialogHeader><DialogTitle>Importando Archivo JSON</DialogTitle><DialogDescription>Procesando <strong>{jsonImportFileName}</strong>... por favor espere.</DialogDescription></DialogHeader>
              <div className="py-4 space-y-2"><Progress value={jsonImportProgress} /><p className="text-sm text-muted-foreground text-center">{importStatusText}</p></div>
          </DialogContent>
     </Dialog>
    </div>
  );
}
