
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
import Papa from 'papaparse';
import { useAuth } from '@/hooks/use-auth';
import { EmptyState } from '@/components/empty-state';
import { SubirEvidencia } from '../subir-evidencia';
import { Cpu, HardDrive } from 'lucide-react';
import { writeBatch, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { saveAs } from 'file-saver';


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
                <p className="text-muted-foreground">No hay equipos con estado crítico en el inventario para esta vista.</p>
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
                             {pendientes > 0 && <Badge variant="destructive">{pendientes} atrasada(s)</Badge>}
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

const mainHeadersOrdered = [
    'Usuario', 'Cedula', 'Correo Electronico Responsable', 'Regional', 'Sede', 'Area',
    'Tipo de Activo', 'Nombre Equipo', 'Placa de Inventario', 'No Serial', 'Fabricante', 'Modelo',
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
    ultimoLogin: true,
    ultimoArranque: false,
    ultimoEscaneo: false,
    fechaInstalacion: false,
    padreId: false,
    imei: false,
    pin: false,
    correo_asociado: false,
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

  const handleOpenModal = useCallback((item: any) => {
    setSelectedItem(item);
  }, []);
  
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
  const uniqueSedesOptions = useMemo(() => [
    { value: 'Todos', label: 'Todas las Sedes' }, 
    ...sedes.map(s => ({ value: s.municipio, label: s.municipio })).sort((a,b) => a.label.localeCompare(b.label))
  ], [sedes]);
  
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

      const dataForExport = data.map(equipo => {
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

      return dataForExport;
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
  ], [t, handleOpenModal, openEditModal]);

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
  
  const openEditModal = useCallback((item: InventarioEquipoData & { id: string }) => {
    setEditingItem(item);
    setIsFormModalOpen(true);
  }, []);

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
    saveAs(blob, `inventario_export_${new Date().toISOString().split('T')[0]}.csv`);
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
        separator: ';', // As per the script's use of csv-parser
        complete: async (results) => {
            try {
                setImportStatusText(`Procesando ${results.data.length} filas...`);
                
                const limpiar = (val: any) => {
                    if (!val || typeof val !== 'string' || val.trim() === '' || ['nan', 'ninguna', 'no tiene', 'n/a', 'ninguno'].includes(val.trim().toLowerCase())) return null;
                    return val.trim();
                };

                const allItemsToUpload: InventarioEquipoData[] = [];

                for (const [index, row] of (results.data as any[]).entries()) {
                    const typedRow = row as Record<string, string>;

                    // --- A. PROCESAR EQUIPO PADRE ---
                    let serialPadre = limpiar(typedRow['No Serial']);
                    let placaPadre = limpiar(typedRow['Placa de Inventario']);

                    if (!serialPadre && !placaPadre) {
                        console.warn(`⚠️ Fila ${index + 2} omitida: Se requiere 'No Serial' o 'Placa de Inventario'.`);
                        continue;
                    }
                    
                    const docIdPadre = (placaPadre || serialPadre).replace(/[^a-zA-Z0-9-_]/g, '').trim();
                    if (!docIdPadre) {
                        console.warn(`⚠️ Fila ${index + 2} omitida: No se pudo generar un ID válido para el documento.`);
                        continue;
                    }
                    
                    const dataPadre: InventarioEquipoData = {
                        serial: serialPadre,
                        placa: placaPadre,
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
                        dispositivosAdicionales: [], // Asegurarse de que el array se borra en la importación
                    };
                    
                    // --- B. PROCESAR PERIFÉRICOS (HIJOS) ---
                    dataPadre.dispositivosAdicionales = [];
                    for (const p of perifericosConfig) {
                        const headers = p.headers as Record<string, keyof DispositivoAdicionalData>;
                        const serialKey = Object.keys(headers).find(h => h.toLowerCase().includes('serial')) as keyof typeof headers;
                        const modeloKey = Object.keys(headers).find(h => h.toLowerCase().includes('modelo') || h === 'Teléfono IP') as keyof typeof headers;
                        const placaKey = Object.keys(headers).find(h => h.toLowerCase().includes('placa')) as keyof typeof headers;
                        const marcaKey = Object.keys(headers).find(h => h.toLowerCase().includes('marca')) as keyof typeof headers;

                        let serialHijo = limpiar(typedRow[serialKey]);
                        let modeloHijo = limpiar(typedRow[modeloKey]);
                         if (serialHijo || modeloHijo) {
                             const dataHijo: DispositivoAdicionalData = {
                                serial: serialHijo,
                                placa: limpiar(typedRow[placaKey]),
                                tipo: p.tipo,
                                marca: limpiar(typedRow[marcaKey]),
                                modelo: modeloHijo,
                            };
                            dataPadre.dispositivosAdicionales.push(dataHijo);
                        }
                    }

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
  
  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImportFileName(file.name);
    setIsImporting(true);
    setImportProgress(0);
    setImportStatusText('Leyendo archivo...');

    const reader = new FileReader();
    reader.onload = async (evt) => {
        try {
            const bstr = evt.target!.result;
            const workbook = XLSX.read(bstr, { type: 'binary' });
            const wsname = workbook.SheetNames[0];
            const ws = workbook.Sheets[wsname];
            
            const datosJSON = XLSX.utils.sheet_to_json(ws);

            if (datosJSON.length === 0) {
                toast({ title: "Archivo Vacío", description: "El archivo no contiene datos.", variant: "destructive" });
                setIsImporting(false);
                return;
            }
            
            setImportProgress(25);
            setImportStatusText(`Mapeando ${datosJSON.length} registros...`);

            const mappedData: InventarioEquipoData[] = datosJSON.map((item: any) => {
                const getVal = (keys: string[]) => {
                    for (let k of keys) {
                        if (item[k]) return item[k];
                        const keyFound = Object.keys(item).find(x => x.toLowerCase() === k.toLowerCase());
                        if (keyFound) return item[keyFound];
                    }
                    return undefined;
                };

                return {
                    placa: getVal(['Placa', 'ID', 'Activo Fijo', 'Inventario']),
                    serial: getVal(['Serial', 'SN', 'Service Tag', 'S/N']),
                    nombreEquipo: getVal(['Nombre', 'Equipo', 'Name', 'Hostname']),
                    usuarioAsignado: getVal(['Responsable', 'Usuario', 'Asignado a', 'User']),
                    cedula: getVal(['Cedula', 'CC', 'ID Usuario']),
                    cargo: getVal(['Cargo', 'Puesto']),
                    regional: getVal(['Regional', 'Region']),
                    ubicacion: getVal(['Sede', 'Ubicación', 'Site']),
                    area: getVal(['Area', 'Departamento']),
                    marca: getVal(['Marca', 'Brand', 'Fabricante']),
                    modelo: getVal(['Modelo', 'Model']),
                    tipo: getVal(['Tipo', 'Type']),
                    processorType: getVal(['Procesador', 'CPU', 'Processor']),
                    memoria: getVal(['RAM', 'Memoria', 'Memory']),
                    discoDuro: getVal(['Disco', 'HDD', 'SSD', 'Storage']),
                    sistemaOperativo: getVal(['Sistema Operativo', 'OS', 'Windows']),
                    ip: getVal(['IP', 'Direccion IP']),
                    macAddress: getVal(['MAC', 'Mac Address']),
                    anydesk: getVal(['AnyDesk', 'TeamViewer', 'Remoto']),
                    dominio: getVal(['Dominio', 'Domain']),
                    fechaCompra: getVal(['Fecha Compra', 'Compra']),
                    fechaGarantia: getVal(['Garantia', 'Vence Garantia']),
                    estado: getVal(['Estado']) || 'Activo',
                    imei: getVal(['IMEI']),
                    pin: getVal(['PIN']),
                    correo_asociado: getVal(['Correo Asociado', 'correo_asociado']),
                } as InventarioEquipoData;
            });
            
            setImportProgress(50);
            setImportStatusText(`Enviando ${mappedData.length} registros a la base de datos...`);
            
            const result = await importInventarioEquipos(mappedData);

            if (result.success) {
                setImportProgress(100);
                setImportStatusText('¡Completado!');
                toast({ title: "Importación Exitosa", description: `${result.updatedCount || 0} registros actualizados/creados. ${result.skippedCount || 0} omitidos.` });
                await refreshProducts();
            } else {
                throw new Error(result.error);
            }

        } catch (error: any) {
            console.error("Error importing:", error);
            toast({ title: "Error de Importación", description: error.message, variant: "destructive" });
        } finally {
            setTimeout(() => setIsImporting(false), 2000);
            if (event.target) event.target.value = '';
        }
    };
    reader.readAsBinaryString(file);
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
    setSedeGestion(sede);
    setSelectedItem(null);
  };
  
  const handleScan = (code: string) => {
    setGlobalFilter(code);
    setIsScannerOpen(false);
    toast({ title: "Código Escaneado", description: `Buscando activo con serial/placa: ${code}`});
  }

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
                    <div className="toolbar-container flex flex-col md:flex-row gap-4 mb-4">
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
                            <Select onValueChange={(value) => table.getColumn('ubicacion')?.setFilterValue(value === 'Todos' ? undefined : value)}>
                                <SelectTrigger className="h-12 flex-1">
                                    <SelectValue placeholder="📍 Todas las Sedes" />
                                </SelectTrigger>
                                <SelectContent>
                                    {uniqueSedesOptions.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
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
                                        <Select onValueChange={(value) => table.getColumn('estado')?.setFilterValue(value === 'Todos' ? undefined : value)}>
                                          <SelectTrigger className="h-10 text-xs"><SelectValue placeholder={t('status')}/></SelectTrigger>
                                          <SelectContent>
                                            {uniqueEstados.map(s => <SelectItem key={s} value={s}>{s === 'Todos' ? 'Todos los Estados' : (t((s?.toLowerCase() || '') as any) || s)}</SelectItem>)}
                                          </SelectContent>
                                        </Select>
                                        <Select onValueChange={(value) => table.getColumn('ubicacion')?.setFilterValue(value === 'Todos' ? undefined : value)}><SelectTrigger className="h-10 text-xs"><SelectValue placeholder={t('site')}/></SelectTrigger><SelectContent>{uniqueSedesOptions.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent></Select>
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
    </>
  );
}
