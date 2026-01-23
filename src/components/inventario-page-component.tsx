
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
import { MoreHorizontal, PlusCircle, User, FileDown, FileUp, Pencil, Trash2, Loader2, Calendar, ChevronRight, Wrench, CheckCircle, Package, AlertTriangle, XCircle, SlidersHorizontal, MapPin, Building, ShieldCheck, Info, Barcode, Eye, QrCode, X, ChevronDown, List, LayoutGrid, Mail, Copy, Check, HeartPulse, Barcode as BarcodeIcon, FileText, Printer, BarChart } from 'lucide-react';
import Link from 'next/link';
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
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
import { differenceInDays, format, isToday, isValid } from 'date-fns';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import type { UserOptions } from 'jspdf-autotable';
import { useLanguage } from '@/context/language-context';
import { useInventory } from '@/contexts/inventory-context';
import * as XLSX from 'xlsx';
import {
    regions,
    bolivarNorteMunicipios,
    bolivarCentroMunicipios,
    bolivarSurMunicipios,
    cordobaAltoSinuMunicipios,
    cordobaBajoSinuMunicipios,
    sucreMunicipios,
    atlanticoMunicipios,
    magdalenaMunicipios,
    centralMunicipios
} from '@/lib/regional-data';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import Papa from 'papaparse';
import { useAuth } from '@/hooks/use-auth';
import { EmptyState } from '@/components/empty-state';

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

const MaintenanceSchedule = ({ equipos, onSedeClick, panicMode, overdueItems }: { equipos: (InventarioEquipoData & { id: string })[], onSedeClick: (sede: string) => void, panicMode: boolean, overdueItems: string[] }) => {
    const { equiposPendientesPorSede, sedesOrdenadas, totalEquiposPorSede } = useMemo(() => {
        const porSede: Record<string, (InventarioEquipoData & { id: string })[]> = {};
        const totalPorSede: Record<string, number> = {};
        
        equipos.forEach(eq => {
            const sede = eq.ubicacion || 'Sin Ubicación';
            if (!totalPorSede[sede]) totalPorSede[sede] = 0;
            totalPorSede[sede]++;
            
            const isOverdue = overdueItems.includes(eq.id);
            if (isOverdue) {
                if (!porSede[sede]) porSede[sede] = [];
                porSede[sede].push(eq);
            }
        });

        const sedesOrdenadas = Object.keys(totalPorSede).sort((a, b) => (porSede[b]?.length || 0) - (porSede[a]?.length || 0));

        return { totalEquiposPorSede: totalPorSede, equiposPendientesPorSede: porSede, sedesOrdenadas };
    }, [equipos, overdueItems]);

    if (sedesOrdenadas.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-64 text-center border-2 border-dashed rounded-lg">
                <CheckCircle className="w-12 h-12 text-green-500 mb-4" />
                <h3 className="text-xl font-semibold">¡Todo al día!</h3>
                <p className="text-muted-foreground">No hay equipos con estado crítico en el inventario.</p>
            </div>
        );
    }
    
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {sedesOrdenadas.map(sede => {
                const pendientes = equiposPendientesPorSede[sede]?.length || 0;
                const total = totalEquiposPorSede[sede] || pendientes;
                
                return (
                    <div key={sede} className="card-standard group" onClick={() => onSedeClick(sede)}>
                         <div className={cn("card-status-bar", pendientes > 0 ? "status-falla" : "status-activo")}></div>
                        <div className="p-4 flex flex-col gap-2 flex-grow">
                             <h3 className="font-bold text-slate-800 uppercase tracking-wide">{sede}</h3>
                             <p className="text-[11px] text-slate-500 mb-4">{pendientes} equipo(s) pendiente(s) de {total} totales</p>
                             <Button
                                size="xs"
                                className="w-full mt-auto"
                            >
                                <Eye className="mr-2 h-3 w-3" />
                                Gestionar Sede
                            </Button>
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

const KpiCard = ({ title, value, icon, colorClass, description }: { title: string; value: string | number | React.ReactNode; icon: React.ReactNode; colorClass: string, description?: string }) => (
    <div className={cn("kpi-card", colorClass)}>
        <div className="kpi-info">
            <h4>{title}</h4>
            <span>{value}</span>
            {description && <p className="text-xs text-muted-foreground mt-1">{description}</p>}
        </div>
        <div className="kpi-icon">{icon}</div>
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


export function InventarioPageComponent({ categoryFilter, pageTitle, pageDescription, customColumns }: InventarioPageComponentProps) {
  const { products: inventario, refreshProducts, loading: inventoryLoading } = useInventory();
  
  const [itemToDelete, setItemToDelete] = useState<(InventarioEquipoData & { id: string }) | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  
  const [selectedItem, setSelectedItem] = useState<(InventarioEquipoData & { id: string; dispositivosAdicionales: any[] }) | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importFileName, setImportFileName] = useState("");
  const [importStatusText, setImportStatusText] = useState('Esperando...');

  
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({
    cedula: true,
    placa: false,
    marca: true,
    modelo: false,
    area: true,
    ubicacion: false,
    fechaCompra: false,
    fechaGarantia: false,
    ip: false,
    dispositivosAdicionales: true,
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

  const handleSaveActa = async (data: ActaData, status: 'Borrador' | 'Finalizado') => {
      setIsSavingActa(true);
      const result = await saveActa(data);
      setIsSavingActa(false);
      if(result.id) {
          toast({ title: `Acta ${status === 'Borrador' ? 'guardada como borrador' : 'finalizada'}`, description: 'El acta se ha creado exitosamente.' });
          setIsActaFormOpen(false);
          onSuccess(); // Refresh parent
      } else {
          toast({ title: "Error", description: result.error || 'No se pudo guardar el acta.', variant: "destructive" });
      }
  };

  const onSuccess = () => {
    refreshProducts();
    fetchOverdue();
  }

  useEffect(() => {
      const search = searchParams.get('search');
      if (search) {
          setGlobalFilter(search);
      }
  }, [searchParams]);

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
    fetchOverdue();
  }, [fetchOverdue]);

  const uniqueEstados = useMemo(() => ['Todos', ...Array.from(new Set((inventario || []).map(item => item.estado).filter(Boolean))).sort()], [inventario]);
  const uniqueSedes = useMemo(() => ['Todos', ...Array.from(new Set((inventario || []).map(item => item.ubicacion).filter(Boolean))).sort()], [inventario]);
  
  const handleClearFilters = () => {
    setGlobalFilter('');
    table.resetColumnFilters();
  };
  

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
    { id: 'estado', accessorKey: 'estado', header: ({ column }) => <DataTableColumnHeader column={column} title={t('status')} />, cell: ({row}) => <Badge variant={row.original.estado === 'Activo' ? 'default' : 'destructive'} className={cn(row.original.estado === 'Activo' ? 'bg-green-100 text-green-700': 'bg-red-100 text-red-700' )}>{t((row.original.estado?.toLowerCase() || '') as any) || row.original.estado}</Badge> },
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
    { id: 'regional', accessorKey: 'regional', header: ({ column }) => <DataTableColumnHeader column={column} title={t('regional')} /> },
    { id: 'area', accessorKey: 'area', header: ({ column }) => <DataTableColumnHeader column={column} title={t('area')} /> },
    { id: 'ubicacion', accessorKey: 'ubicacion', header: ({ column }) => <DataTableColumnHeader column={column} title={t('location')} /> },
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
  ], [t]);

  const columns = useMemo(() => customColumns || defaultColumns, [customColumns, defaultColumns]);

  const filteredData = useMemo(() => {
    let data = inventario || [];
    if (categoryFilter) {
      data = data.filter(item => item.category === categoryFilter);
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

  const { globalFilter: currentGlobalFilter, columnFilters: currentColFilters } = table.getState();
  const isFiltered = currentGlobalFilter || currentColFilters.length > 0;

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
    ? `de ${inventario.length} activos en total`
    : `${inventario.length} activos en total`;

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
  
  const openEditModal = (item: InventarioEquipoData & { id: string }) => {
    setEditingItem(item);
    setIsFormModalOpen(true);
  }

  const openNewModal = () => {
    setEditingItem(null);
    setIsFormModalOpen(true);
  }

  const handleOpenModal = (item: (InventarioEquipoData & { id: string }) | null) => {
    if (!item) return;
    const itemWithExtras = { ...item, dispositivosAdicionales: item.dispositivosAdicionales || [] };
    setSelectedItem(itemWithExtras);
  };
  
  const handleFormSuccess = () => {
    setIsFormModalOpen(false);
    setEditingItem(null);
    refreshProducts();
  };

  const handleExportCsv = () => {
    const datos = table.getFilteredRowModel().rows.map(row => row.original);
    if (datos.length === 0) {
      toast({ title: "No hay datos para exportar.", variant: "default" });
      return;
    }
    const encabezados = [
      "Usuario", "Cedula", "Correo Electronico", "Regional", "Sede", "Area",
      "Tipo de Activo", "Nombre Equipo", "Placa de Inventario", "No Serial",
      "Fabricante", "Modelo", "Fecha Compra", "tipo de garantía", "tiempo de Garantia",
      "Tamaño de Disco", "Processor Type", "Memoria", "Sistema operativo",
      "IP", "Mac Address",
      "Monitor Modelo", "Monitor Serial", "Monitor Placa", "Monitor Estado",
      "Impresora Modelo", "Impresora Serial", "Impresora Placa", "Impresora Estado",
      "Escaner Modelo", "Escáner placa", "Escáner serial", "Escaner Estado",
      "Teléfono IP Modelo", "Teléfono IP Placa", "Teléfono IP Serial", "Teléfono IP Estado",
      "Observaciones", "Equipo Asociado", "Ultimo login", "Last Boot Time",
      "Last Scan Time", "Install Date", "IMEI", "PIN", "Correo Asociado"
    ];
    let csvContent = encabezados.join(";") + "\n";
    const getPeriferico = (pc: InventarioEquipoData, tipo: string, campo: 'Modelo' | 'Serial' | 'Placa' | 'Estado') => {
      if (pc.dispositivosAdicionales && Array.isArray(pc.dispositivosAdicionales)) {
        const encontrado = pc.dispositivosAdicionales.find(p => p.tipo && p.tipo.toUpperCase().includes(tipo.toUpperCase()));
        if (encontrado) {
          if (campo === 'Modelo') return encontrado.modelo || '';
          if (campo === 'Serial') return encontrado.serial || '';
          if (campo === 'Placa') return encontrado.placa || '';
          if (campo === 'Estado') return 'Asignado';
        }
      }
      return "";
    };
    datos.forEach(pc => {
      const limpiar = (txt: any) => (txt || '').toString().replace(/(\r\n|\n|\r|;)/gm, " ").trim();
      const row = [
        limpiar(pc.usuarioAsignado),
        limpiar(pc.cedula),
        '', // Correo Electronico not in data
        limpiar(pc.regional),
        limpiar(pc.ubicacion),
        limpiar(pc.area),
        limpiar(pc.tipo),
        limpiar(pc.nombreEquipo || pc.nombre),
        limpiar(pc.placa || pc.activoFijo),
        limpiar(pc.serial),
        limpiar(pc.marca),
        limpiar(pc.modelo),
        pc.fechaCompra ? limpiar(format(new Date(pc.fechaCompra), 'yyyy-MM-dd')) : '',
        '', // tipo de garantía not in data
        pc.fechaGarantia ? limpiar(format(new Date(pc.fechaGarantia), 'yyyy-MM-dd')) : '',
        limpiar(pc.discoDuro),
        limpiar(pc.processorType),
        limpiar(pc.memoria),
        limpiar(pc.sistemaOperativo),
        limpiar(pc.ip),
        limpiar(pc.macAddress),
        limpiar(getPeriferico(pc, 'MONITOR', 'Modelo')),
        limpiar(getPeriferico(pc, 'MONITOR', 'Serial')),
        limpiar(getPeriferico(pc, 'MONITOR', 'Placa')),
        limpiar(getPeriferico(pc, 'MONITOR', 'Estado')),
        limpiar(getPeriferico(pc, 'IMPRESORA', 'Modelo')),
        limpiar(getPeriferico(pc, 'IMPRESORA', 'Serial')),
        limpiar(getPeriferico(pc, 'IMPRESORA', 'Placa')),
        limpiar(getPeriferico(pc, 'IMPRESORA', 'Estado')),
        limpiar(getPeriferico(pc, 'ESCANER', 'Modelo')),
        limpiar(getPeriferico(pc, 'ESCANER', 'Placa')),
        limpiar(getPeriferico(pc, 'ESCANER', 'Serial')),
        limpiar(getPeriferico(pc, 'ESCANER', 'Estado')),
        limpiar(getPeriferico(pc, 'TELÉFONO IP', 'Modelo')),
        limpiar(getPeriferico(pc, 'TELÉFONO IP', 'Placa')),
        limpiar(getPeriferico(pc, 'TELÉFONO IP', 'Serial')),
        limpiar(getPeriferico(pc, 'TELÉFONO IP', 'Estado')),
        limpiar(pc.observaciones),
        '', // Equipo Asociado
        pc.ultimoLogin ? limpiar(format(new Date(pc.ultimoLogin), 'yyyy-MM-dd HH:mm')) : '',
        pc.ultimoArranque ? limpiar(format(new Date(pc.ultimoArranque), 'yyyy-MM-dd HH:mm')) : '',
        pc.ultimoEscaneo ? limpiar(format(new Date(pc.ultimoEscaneo), 'yyyy-MM-dd HH:mm')) : '',
        pc.fechaInstalacion ? limpiar(format(new Date(pc.fechaInstalacion), 'yyyy-MM-dd')) : '',
        '', // IMEI
        '', // PIN
        '' // Correo Asociado
      ].join(";");
      csvContent += row + "\n";
    });
    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    const fecha = new Date().toISOString().slice(0, 10);
    link.setAttribute("download", `Inventario_Maestro_${fecha}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  const handleExportExcel = () => {
    const datos = table.getFilteredRowModel().rows.map(row => row.original);
    if (datos.length === 0) {
      toast({ title: "No hay datos para exportar.", variant: "default" });
      return;
    }
    
    toast({ title: "Generando Excel...", description: "Por favor espera." });
    
    const datosExcel = datos.map(item => ({
      'Placa/ID': item.placa || item.activoFijo || item.id,
      'Nombre Equipo': item.nombreEquipo || item.nombre || "Sin Nombre",
      'Serial': item.serial || "S/N",
      'Estado': item.estado || "Desconocido",
      'Responsable': item.usuarioAsignado || "Sin asignar",
      'Tiene Foto': item.fotoUrl ? "SÍ" : "NO"
    }));

    const hoja = XLSX.utils.json_to_sheet(datosExcel);
    const libro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(libro, hoja, "Inventario");
    
    try {
      XLSX.writeFile(libro, "Inventario_Completo.xlsx");
      toast({ title: "Exportación Completa", description: "El inventario ha sido exportado a Excel." });
    } catch(e) {
        console.error(e);
        toast({ title: "Error de Exportación", description: "No se pudo generar el archivo Excel.", variant: "destructive" });
    }
  };


  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImportFileName(file.name);
    setIsImporting(true);
    setImportProgress(10);
    setImportStatusText("Leyendo archivo...");

    const reader = new FileReader();
    reader.onload = async (e) => {
        const csvText = e.target?.result as string;
        await ejecutarImportacion(csvText);
    };
    reader.readAsText(file, 'ISO-8859-1');

    if (event.target) event.target.value = '';
  };
  
  const ejecutarImportacion = async (contenidoCSV: string) => {
    setImportStatusText("⚙️ Procesando registros...");
    setImportProgress(30);
    try {
        const parseResult = Papa.parse<any>(contenidoCSV, { header: true, skipEmptyLines: true, delimiter: ";" });
        if (parseResult.errors.length) {
            throw new Error(`Error en CSV en la fila ${parseResult.errors[0].row}: ${parseResult.errors[0].message}`);
        }
        
        setImportStatusText(`Mapeando ${parseResult.data.length} filas...`);
        setImportProgress(50);
        
        const dataToImport: InventarioEquipoData[] = parseResult.data.map((fila: any) => {
            const tieneUsuario = fila['Usuario'] && fila['Usuario'].trim() !== '';
            const estado = fila['Estado'] || (tieneUsuario ? 'Activo' : 'En bodega');
            
            const agregarSiExiste = (tipo: string, modelo: any, serial: any, placa: any) => {
                if (modelo || serial || placa) {
                    return { tipo, modelo: modelo || "", serial: serial || "", placa: placa || "" };
                }
                return null;
            };

            const dispositivosAdicionales: DispositivoAdicionalData[] = [
                agregarSiExiste("MONITOR", fila["Monitor Modelo"], fila["Monitor Serial"], fila["Monitor Placa"]),
                agregarSiExiste("IMPRESORA", fila["Impresora Modelo"], fila["Impresora Serial"], fila["Impresora Placa"]),
                agregarSiExiste("ESCANER", fila["Escaner Modelo"], fila["Escáner serial"], fila["Escáner placa"]),
                agregarSiExiste("TELEFONO IP", fila["Teléfono IP Modelo"], fila["Teléfono IP Placa"], fila["Teléfono IP Serial"]),
            ].filter((d): d is DispositivoAdicionalData => d !== null);

            return {
                placa: (fila["Placa de Inventario"] || fila["Placa"])?.toString().trim(),
                activoFijo: (fila["Placa de Inventario"] || fila["Placa"])?.toString().trim(),
                serial: (fila["No Serial"] || "").toString(),
                nombreEquipo: fila["Nombre Equipo"] || "",
                nombre: fila["Nombre Equipo"] || "",
                tipo: fila["Tipo de Activo"] || "Equipo",
                marca: fila["Fabricante"] || "",
                modelo: fila["Modelo"] || "",
                estado: estado,
                usuarioAsignado: fila["Usuario"] || "Sin Asignar",
                cedula: (fila["Cedula"] || "").toString(),
                regional: fila["Regional"] || "",
                ubicacion: fila["Sede"] || "",
                area: fila["Area"] || "",
                fechaCompra: fila["Fecha Compra"] || undefined,
                fechaGarantia: fila["tiempo de Garantia"] || undefined,
                discoDuro: (fila["Tamaño de Disco"] || "").toString(),
                processorType: fila["Processor Type"] || "",
                memoria: (fila["Memoria"] || "").toString(),
                sistemaOperativo: fila["Sistema operativo"] || "",
                ip: fila["IP"] || "",
                macAddress: fila["Mac Address"] || "",
                observaciones: fila["Observaciones"] || "",
                ultimoLogin: fila["Ultimo login"] || "",
                ultimoArranque: fila["Last Boot Time"] || "",
                ultimoEscaneo: fila["Last Scan Time"] || "",
                fechaInstalacion: fila["Install Date"] || "",
                dispositivosAdicionales,
            };
        }).filter((item): item is InventarioEquipoData => !!(item.placa || item.activoFijo));

        setImportProgress(70);
        setImportStatusText(`Enviando ${dataToImport.length} registros a la base de datos...`);
        
        const result = await importInventarioEquipos(dataToImport);
        if (result.success) {
            let description = `Procesados: ${result.updatedCount || 0}. Omitidos: ${result.skippedCount || 0}.`;
            toast({ title: "Importación Completa", description });
            await refreshProducts();
        } else {
            throw new Error(result.error || "Error desconocido durante la importación.");
        }
    } catch (error: any) {
        toast({ title: "Error de Importación", description: error.message, variant: "destructive" });
    } finally {
        setImportProgress(100);
        setImportStatusText("¡Completado!");
        setTimeout(() => setIsImporting(false), 2000);
    }
  };


  const selectedCount = Object.keys(rowSelection).length;
  
  const handleScan = (code: string) => {
    setGlobalFilter(code);
    setIsScannerOpen(false);
    toast({ title: "Código Escaneado", description: `Buscando activo con serial/placa: ${code}`});
  }

  const handleSedeClick = (sede: string) => {
    setSedeGestion(sede);
    setSelectedItem(null); // Close item details when opening sede management
  };

  return (
    <div>
      <Sheet open={!!selectedItem} onOpenChange={(open) => { if (!open) setSelectedItem(null); }}>
          <SheetContent className="w-full max-w-4xl p-0 sm:max-w-4xl">
              {selectedItem && (
                  <ViewModeDisplay
                      item={selectedItem}
                      onSuccess={() => {
                          refreshProducts();
                          setSelectedItem(null);
                      }}
                      onClose={() => setSelectedItem(null)}
                  />
              )}
          </SheetContent>
      </Sheet>

      <div className={cn("w-full space-y-6", panicMode && 'panic-mode')}>
          <PageHeader
              title={t(pageTitle || 'general_inventory_title' as any)}
              description={t(pageDescription || 'general_inventory_description' as any)}
          >
             <div className="flex items-center gap-2">
                <Button onClick={handleImportClick} variant="outline" size="sm"><FileUp className="mr-2 h-4 w-4"/> {t('import')}</Button>
                <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".csv" />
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
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={confirmDeleteMultiple} className="bg-destructive hover:bg-destructive/90" disabled={isDeleting}>
                                     {isDeleting && <Loader2 className="animate-spin mr-2"/>}
                                    Eliminar
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                )}
                
                <Button onClick={openNewModal} style={{ background: '#111', color: 'white', border: 'none', padding: '12px 20px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 4px 10px rgba(0,0,0,0.2)'}}>
                    <span style={{ fontSize: '18px' }}>+</span> {t('new_equipment')}
                </Button>
            </div>
          </PageHeader>
          
           {userProfile?.role === 'admin' && (
            <Card className="bg-yellow-50 border-yellow-200">
                <CardHeader>
                    <CardTitle>Estado del Sistema de Inventario (Debug)</CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-yellow-800 space-y-1">
                    <p><strong>Estado de carga:</strong> {inventoryLoading ? 'Cargando...' : 'Finalizado'}</p>
                    <p><strong>Número de activos cargados:</strong> {inventario.length}</p>
                </CardContent>
            </Card>
          )}

          <div className="kpi-grid">
              <KpiCard title="Total Activos" value={inventoryLoading ? <Loader2 className="h-6 w-6 animate-spin"/> : kpiStats.total} icon={"🖥️"} colorClass="kpi-total" description={kpiTotalDescription} />
              <KpiCard title="Operativos" value={inventoryLoading ? <Loader2 className="h-6 w-6 animate-spin"/> : kpiStats.asignados} icon={"✅"} colorClass="kpi-asignados" />
              <KpiCard title="En Stock" value={inventoryLoading ? <Loader2 className="h-6 w-6 animate-spin"/> : kpiStats.bodega} icon={"📦"} colorClass="kpi-bodega" />
              <KpiCard title="En Taller" value={inventoryLoading ? <Loader2 className="h-6 w-6 animate-spin"/> : kpiStats.enMantenimiento} icon={"🛠️"} colorClass="kpi-mto" />
          </div>
          
          <Tabs defaultValue={viewMode} onValueChange={(value) => setViewMode(value as any)}>
              <div className="flex justify-between items-center mb-4">
                  <TabsList>
                      <TabsTrigger value="grid"><LayoutGrid className="h-4 w-4" /></TabsTrigger>
                      <TabsTrigger value="table"><List className="h-4 w-4" /></TabsTrigger>
                      <TabsTrigger value="schedule"><Calendar className="h-4 w-4" /></TabsTrigger>
                  </TabsList>
              </div>
              
              <TabsContent value="grid">
                <div className="flex flex-col md:flex-row gap-4 mb-4">
                    <div className="relative flex-grow">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input
                            id="txtBuscador"
                            className="pl-10 h-12 w-full"
                            placeholder="Buscar por Serial, Placa, Responsable o Modelo..."
                            value={globalFilter}
                            onChange={(e) => setGlobalFilter(e.target.value)}
                        />
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                        <Select onValueChange={(value) => table.getColumn('estado')?.setFilterValue(value === 'Todos' ? undefined : value)}>
                            <SelectTrigger className="h-12 flex-1">
                                <SelectValue placeholder="📋 Todos los Estados" />
                            </SelectTrigger>
                            <SelectContent>
                                {uniqueEstados.map(s => <SelectItem key={s} value={s}>{s === 'Todos' ? '📋 Todos los Estados' : (t((s?.toLowerCase() || '') as any) || s)}</SelectItem>)}
                            </SelectContent>
                        </Select>
                        <Select onValueChange={(value) => table.getColumn('tipo')?.setFilterValue(value === 'Todos' ? undefined : value)}>
                            <SelectTrigger className="h-12 flex-1">
                                <SelectValue placeholder="💻 Todos los Tipos" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Todos">💻 Todos los Tipos</SelectItem>
                                <SelectItem value="Torre">Torre / PC</SelectItem>
                                <SelectItem value="Portatil">Portátil</SelectItem>
                                <SelectItem value="Todo en Uno">Todo en Uno</SelectItem>
                            </SelectContent>
                        </Select>
                        <Button onClick={handleClearFilters} variant="secondary" className="h-12">
                            Limpiar Filtros
                        </Button>
                    </div>
                </div>
                {inventoryLoading ? <div className="loader-container"><div className="spinner"></div></div> : (
                  <>
                    <div className="grid-resultados">
                        {table.getRowModel().rows.length > 0 ? (
                            table.getRowModel().rows.map(row => (
                                <EquipoCard key={row.id} equipo={row.original} onSelect={() => handleOpenModal(row.original)} />
                            ))
                        ) : (
                          <EmptyState onClearFilters={handleClearFilters} />
                        )}
                    </div>
                    <CardFooter className="flex items-center justify-between py-2 border-t mt-4">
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
                                <div className="relative flex-grow">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/>
                                    <Input placeholder={t('inventory_search_placeholder')} value={globalFilter} onChange={(e) => setGlobalFilter(e.target.value)} className="pl-9 h-10 w-full" />
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-2 md:flex gap-2">
                                    <Select onValueChange={(value) => table.getColumn('estado')?.setFilterValue(value === 'Todos' ? undefined : value)}><SelectTrigger className="h-10 text-xs"><SelectValue placeholder={t('status')}/></SelectTrigger><SelectContent>{uniqueEstados.map(s => <SelectItem key={s} value={s}>{s === 'Todos' ? 'Todos los Estados' : (t((s?.toLowerCase() || '') as any) || s)}</SelectItem>)}</SelectContent></Select>
                                    <Select onValueChange={(value) => table.getColumn('ubicacion')?.setFilterValue(value === 'Todos' ? undefined : value)}><SelectTrigger className="h-10 text-xs"><SelectValue placeholder={t('site')}/></SelectTrigger><SelectContent>{uniqueSedes.map(s => <SelectItem key={s} value={s}>{s === 'Todos' ? 'Todas las Sedes' : s}</SelectItem>)}</SelectContent></Select>
                                    <Button variant="ghost" onClick={handleClearFilters} className="h-10 px-2"><X className="h-4 w-4" /></Button>
                                </div>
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
                      <CardFooter className="flex items-center justify-between py-2 border-t">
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
                  <MaintenanceSchedule equipos={inventario} onSedeClick={handleSedeClick} panicMode={panicMode} overdueItems={overdueMaintenance.map(item => item.id)} />
              </TabsContent>
          </Tabs>
      </div>

      <Dialog open={isFormModalOpen} onOpenChange={(open) => {
          if (!open) {
              setEditingItem(null);
          }
          setIsFormModalOpen(open);
      }}>
          <DialogContent className={cn("p-0", editingItem ? "max-w-5xl" : "sm:max-w-[500px] bg-white/95 dark:bg-slate-900/95 border-none")}>
              {editingItem ? (
                  <>
                      <DialogHeader className="p-6 pb-0">
                          <DialogTitle>{t('edit_equipment')}</DialogTitle>
                      </DialogHeader>
                      <InventarioForm 
                          initialData={editingItem} 
                          onSuccess={handleFormSuccess} 
                          onCancel={() => setIsFormModalOpen(false)} 
                          userId={user?.uid} 
                      />
                  </>
              ) : (
                  <InventarioForm 
                      onSuccess={handleFormSuccess} 
                      onCancel={() => setIsFormModalOpen(false)} 
                      userId={user?.uid} 
                  />
              )}
          </DialogContent>
      </Dialog>
      
      <AlertDialog open={itemToDelete !== null} onOpenChange={() => setItemToDelete(null)}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                <AlertDialogDescription>
                    {itemToDelete?.id === 'multiple'
                        ? `Esta acción eliminará permanentemente ${Object.keys(rowSelection).length} registros.`
                        : `Esta acción eliminará permanentemente el equipo "${itemToDelete?.nombreEquipo || itemToDelete?.nombre}".`
                    }
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={itemToDelete?.id === 'multiple' ? confirmDeleteMultiple : handleDelete} className="bg-destructive hover:bg-destructive/90" disabled={isDeleting}>
                    {isDeleting && <Loader2 className="animate-spin mr-2"/>}
                    Eliminar
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      
      <Dialog open={isScannerOpen} onOpenChange={setIsScannerOpen}>
        <DialogContent>
            <DialogHeader><DialogTitle>Escanear Código de Barras / QR</DialogTitle></DialogHeader>
            <BarcodeScanner onScan={handleScan} />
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

      <Dialog open={!!sedeGestion} onOpenChange={(open) => !open && setSedeGestion(null)}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Equipos Pendientes en: {sedeGestion}</DialogTitle>
            </DialogHeader>
            {/* Aquí puedes mostrar la lista de equipos para la sede seleccionada */}
        </DialogContent>
      </Dialog>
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
    </div>
  );
}
