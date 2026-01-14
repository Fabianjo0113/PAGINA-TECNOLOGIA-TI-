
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
import { MoreHorizontal, PlusCircle, User, FileDown, FileUp, Pencil, Trash2, Loader2, Calendar, ChevronRight, Wrench, CheckCircle, Package, AlertTriangle, XCircle, SlidersHorizontal, MapPin, Building, ShieldCheck, Info, Barcode, Eye, QrCode, X, ChevronDown, List, LayoutGrid, Mail, Copy, Check, HeartPulse, Barcode as BarcodeIcon, FileText, Printer } from 'lucide-react';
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
} from "@/components/ui/alert-dialog";
import { Input } from '@/components/ui/input';
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import Papa from 'papaparse';
import { saveAs } from 'file-saver';
import { ViewModeDisplay } from '@/components/view-mode-display';
import { ActaForm } from '@/components/acta-form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Search } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { PageHeader } from './page-header';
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
} from '@tanstack/react-table';
import { DataTableColumnHeader } from './data-table-column-header';
import { DataTableViewOptions } from '@/components/ui/data-table-view-options';
import { ScrollArea, ScrollBar } from './ui/scroll-area';
import { InventarioForm } from './inventario-form';
import { EquipoCard } from './equipo-card';
import { differenceInDays, format, isToday, isValid } from 'date-fns';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import type { UserOptions } from 'jspdf-autotable';
import { useLanguage } from '@/context/language-context';
import { useInventory } from '@/contexts/inventory-context';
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
                        </div>
                    </div>
                );
            })}
        </div>
    );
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

  const [isActaFormOpen, setIsActaFormOpen] = useState(false);
  const [actaInitialData, setActaInitialData] = useState<Partial<ActaData> | null>(null);
  const [isSavingActa, setIsSavingActa] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [overdueMaintenance, setOverdueMaintenance] = useState<(InventarioEquipoData & { id: string })[]>([]);
  
  const [sedeGestion, setSedeGestion] = useState<string | null>(null);
  const [panicMode, setPanicMode] = useState(false);


  useEffect(() => {
      const search = searchParams.get('search');
      if (search) {
          setGlobalFilter(search);
      }
  }, [searchParams]);

  const fetchOverdue = useCallback(async () => {
    const result = await checkOverdueMaintenance();
    if(result.success) {
        setOverdueMaintenance(result.overdueItems || []);
        if (result.overdueItems && result.overdueItems.length > 0) {
            setPanicMode(true);
        }
    }
  }, []);
  
  useEffect(() => {
    fetchOverdue();
  }, [fetchOverdue]);

  const uniqueAreas = useMemo(() => ['Todos', ...Array.from(new Set((inventario || []).map(item => item.area).filter(Boolean))).sort()], [inventario]);
  const uniqueTipos = useMemo(() => ['Todos', ...Array.from(new Set((inventario || []).map(item => item.tipo).filter(Boolean))).sort()], [inventario]);
  const uniqueMarcas = useMemo(() => ['Todos', ...Array.from(new Set((inventario || []).map(item => item.marca).filter(Boolean))).sort()], [inventario]);
  const uniqueEstados = useMemo(() => ['Todos', ...Array.from(new Set((inventario || []).map(item => item.estado).filter(Boolean))).sort()], [inventario]);
  const uniqueRegionales = useMemo(() => ['Todos', ...Array.from(new Set((inventario || []).map(item => item.regional).filter(Boolean))).sort()], [inventario]);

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
    { id: 'estado', accessorKey: 'estado', header: ({ column }) => <DataTableColumnHeader column={column} title={t('status')} />, cell: ({row}) => <Badge variant={row.original.estado === 'Activo' ? 'default': 'destructive'} className={cn(row.original.estado === 'Activo' ? 'bg-green-100 text-green-700': 'bg-red-100 text-red-700' )}>{t((row.original.estado?.toLowerCase() || '') as any) || row.original.estado}</Badge> },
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
  
  const selectedRegional = useMemo(() => table.getColumn('regional')?.getFilterValue() as string | undefined, [table]);

  const uniqueUbicaciones = useMemo(() => {
      let municipios: string[] = [];
      if (!selectedRegional || selectedRegional === 'Todos') {
          return ['Todos', ...Array.from(new Set((inventario || []).map(item => item.ubicacion).filter(Boolean))).sort()];
      }

      const getMunicipiosForRegional = (regional: string): string[] => {
          switch (regional.toUpperCase()) {
              case 'BOLIVAR NORTE': return bolivarNorteMunicipios;
              case 'BOLIVAR CENTRO': return bolivarCentroMunicipios;
              case 'BOLIVAR SUR': return bolivarSurMunicipios;
              case 'CÓRDOBA ALTO SINÚ': return cordobaAltoSinuMunicipios;
              case 'CÓRDOBA BAJO SINÚ': return cordobaBajoSinuMunicipios;
              case 'SUCRE': return sucreMunicipios;
              case 'ATLANTICO': return atlanticoMunicipios;
              case 'MAGDALENA': return magdalenaMunicipios;
              case 'CENTRAL': return centralMunicipios;
              default: return [];
          }
      };

      municipios = getMunicipiosForRegional(selectedRegional);
      
      const inventoryUbicaciones = new Set(inventario.map(item => item.ubicacion?.toUpperCase()).filter(Boolean));
      const relevantMunicipios = municipios.filter(m => inventoryUbicaciones.has(m.toUpperCase()));
      
      return ['Todos', ...Array.from(new Set(relevantMunicipios))].sort();

  }, [inventario, selectedRegional]);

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
    setSedeGestion(null); // Close sede panel when opening item details
  };
  
  const handleFormSuccess = () => {
    setIsFormModalOpen(false);
    setEditingItem(null);
    refreshProducts();
  };

  const handleExportPdf = async () => {
    toast({ title: "Generando Reporte...", description: "Esto puede tardar un momento." });
    
    const doc = new jsPDF('l', 'mm', 'a4') as jsPDFWithAutoTable;
    const busquedaActual = globalFilter || "General";

    // Header
    doc.setFillColor(0, 86, 179);
    doc.rect(0, 0, 297, 35, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.text("MUTUALSER - REPORTE DE INVENTARIO TI", 15, 18);
    doc.setFontSize(10);
    doc.text(`Filtro aplicado: ${busquedaActual.toUpperCase()}`, 15, 28);
    doc.text(`Fecha de emisión: ${new Date().toLocaleDateString()}`, 282, 28, { align: 'right' });
    
    doc.setTextColor(0, 0, 0);

    const tableData = table.getFilteredRowModel().rows.map(row => {
        const ultimoEscaneo = row.original.ultimoEscaneo;
        return {
            nombreEquipo: row.original.nombreEquipo || row.original.nombre || '',
            serial: row.original.serial || '',
            usuario: row.original.usuarioAsignado || '',
            estado: row.original.estado || '',
            ubicacion: row.original.ubicacion || '',
            ultimoEscaneo: ultimoEscaneo && isValid(new Date(ultimoEscaneo)) ? format(new Date(ultimoEscaneo), 'dd/MM/yyyy') : 'N/A',
        };
    });

    doc.autoTable({
        startY: 45,
        head: [['Equipo', 'Serial', 'Usuario', 'Estado', 'Ubicación', 'Último Escaneo']],
        body: tableData.map(Object.values),
        theme: 'striped',
        headStyles: { fillColor: [0, 86, 179] },
        styles: { fontSize: 8 }
    });

    const totalPaginas = (doc as any).internal.getNumberOfPages();
    for(let i = 1; i <= totalPaginas; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.text(`Página ${i} de ${totalPaginas}`, 282, 200, { align: 'right' });
    }

    doc.save(`Reporte_Inventario_${busquedaActual}.pdf`);
  };

 const handleExport = () => {
    const headers = [
        'Usuario', 'Cedula', 'Correo Electronico Responsable', 'Regional', 'Sede', 'Area',
        'Tipo de Activo', 'Nombre Equipo', 'Placa de Inventario', 'No Serial', 'Fabricante',
        'Modelo', 'Fecha Compra', 'Garantia', 'Tamaño de Disco', 'Processor Type', 'Memoria',
        'Sistema operativo', 'IP', 'Mac Addrress', 'Monitor Modelo', 'Monitor Serial',
        'Monitor Placa', 'Impresora Modelo', 'Impresora Serial', 'Impresora Placa',
        'Escaner Modelo', 'Escáner placa', 'Escáner serial', 'Teléfono IP', 'Teléfono IP Placa',
        'Teléfono IP Serial', 'Observaciones', 'Equipo Asociado', 'Ultimo login', 'Last Boot Time',
        'Last Scan Time', 'Install Date', 'IMEI', 'Marca', 'Modelo', 'PIN' , 'Regional', 'Sede',
        'Empleado Asignado', 'Correo Asociado', 'Estado'
    ];

    const dataToExport = table.getFilteredRowModel().rows.map(row => {
        const item = row.original;
        const mainData: Record<string, any> = {
            'Usuario': item.usuarioAsignado || '',
            'Cedula': item.cedula || '',
            'Regional': item.regional || '',
            'Sede': item.ubicacion || '',
            'Area': item.area || '',
            'Tipo de Activo': item.tipo || '',
            'Nombre Equipo': item.nombreEquipo || item.nombre || '',
            'Placa de Inventario': item.placa || '',
            'No Serial': item.serial || '',
            'Fabricante': item.marca || '',
            'Marca': item.marca || '', 
            'Modelo': item.modelo || '',
            'Fecha Compra': item.fechaCompra ? format(new Date(item.fechaCompra), 'yyyy-MM-dd') : '',
            'Garantia': item.fechaGarantia ? format(new Date(item.fechaGarantia), 'yyyy-MM-dd') : '',
            'Processor Type': item.processorType || '',
            'Memoria': item.memoria || '',
            'Sistema operativo': item.sistemaOperativo || '',
            'IP': item.ip || '',
            'Mac Addrress': item.macAddress || '',
            'Observaciones': item.observaciones || '',
            'Ultimo login': item.ultimoLogin ? format(new Date(item.ultimoLogin), 'yyyy-MM-dd HH:mm') : '',
            'Last Boot Time': item.ultimoArranque ? format(new Date(item.ultimoArranque), 'yyyy-MM-dd HH:mm') : '',
            'Last Scan Time': item.ultimoEscaneo ? format(new Date(item.ultimoEscaneo), 'yyyy-MM-dd HH:mm') : '',
            'Install Date': item.fechaInstalacion ? format(new Date(item.fechaInstalacion), 'yyyy-MM-dd') : '',
            'Estado': item.estado || ''
        };
        
        const findDevice = (type: string) => (item.dispositivosAdicionales || []).find(d => d.tipo?.toUpperCase() === type.toUpperCase());

        const monitor = findDevice('MONITOR');
        mainData['Monitor Modelo'] = monitor?.modelo || '';
        mainData['Monitor Serial'] = monitor?.serial || '';
        mainData['Monitor Placa'] = monitor?.placa || '';

        const impresora = findDevice('IMPRESORA');
        mainData['Impresora Modelo'] = impresora?.modelo || '';
        mainData['Impresora Serial'] = impresora?.serial || '';
        mainData['Impresora Placa'] = impresora?.placa || '';
        
        const escaner = findDevice('ESCANER');
        mainData['Escaner Modelo'] = escaner?.modelo || '';
        mainData['Escáner placa'] = escaner?.placa || '';
        mainData['Escáner serial'] = escaner?.serial || '';

        const telefono = findDevice('TELEFONO IP');
        mainData['Teléfono IP'] = telefono?.modelo || '';
        mainData['Teléfono IP Placa'] = telefono?.placa || '';
        mainData['Teléfono IP Serial'] = telefono?.serial || '';
        
        return mainData;
    });

    const csv = Papa.unparse({
        fields: headers,
        data: dataToExport
    }, {
        delimiter: ";",
        header: true,
    });

    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, 'inventario_general_ti.csv');
  };


  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImportFileName(file.name);
    setIsImporting(true);
    setImportProgress(0);

    const reader = new FileReader();
    reader.onload = async (e) => {
        const csvText = e.target?.result;
        if (typeof csvText !== 'string') {
            toast({ title: "Error de Lectura", description: "No se pudo leer el archivo.", variant: "destructive" });
            setIsImporting(false);
            return;
        }

        Papa.parse<any>(csvText, {
            header: true,
            skipEmptyLines: true,
            delimiter: ";",
            complete: async (results) => {
                if (results.errors.length) {
                    toast({ title: "Error de Lectura de CSV", description: `Error al leer CSV: ${results.errors[0].message}`, variant: "destructive" });
                    setIsImporting(false);
                    return;
                }

                try {
                    const dataToImport = results.data.map(row => {
                        // Your existing mapping logic here...
                        const record: InventarioEquipoData = {
                            usuarioAsignado: row['Usuario'],
                            cedula: row['Cedula'],
                            regional: row['Regional'],
                            ubicacion: row['Sede'],
                            area: row['Area'],
                            tipo: row['Tipo de Activo'],
                            nombreEquipo: row['Nombre Equipo'] || row['nombre'],
                            placa: row['Placa de Inventario'],
                            serial: row['No Serial'],
                            marca: row['Fabricante'] || row['Marca'],
                            modelo: row['Modelo'],
                            fechaCompra: row['Fecha Compra'] && row['Fecha Compra'].trim() !== '' ? new Date(row['Fecha Compra']) : undefined,
                            fechaGarantia: row['Garantia'] && row['Garantia'].trim() !== '' ? new Date(row['Garantia']) : undefined,
                            processorType: row['Processor Type'],
                            memoria: row['Memoria'],
                            sistemaOperativo: row['Sistema operativo'],
                            ip: row['IP'],
                            macAddress: row['Mac Addrress'],
                            observaciones: row['Observaciones'],
                            estado: row['Estado'],
                            dispositivosAdicionales: [],
                        };
                         const dispositivos: DispositivoAdicionalData[] = [];
                        const deviceTypes = ['Monitor', 'Impresora', 'Escaner', 'Teléfono IP'];
                        deviceTypes.forEach(type => {
                            const modelo = row[`${type} Modelo`];
                            const serial = row[`${type} Serial`];
                            const placa = row[`${type} Placa`] || row[`Escáner placa`];
                            if (modelo || serial || placa) {
                                dispositivos.push({
                                    tipo: type.toUpperCase(),
                                    modelo: modelo || '',
                                    serial: serial || '',
                                    placa: placa || ''
                                });
                            }
                        });
                        record.dispositivosAdicionales = dispositivos;

                        return record;
                    }).filter((item): item is InventarioEquipoData => !!(item.serial || item.usuarioAsignado || item.nombreEquipo || item.nombre));
                    
                    const result = await importInventarioEquipos(dataToImport);
                    
                    if (result.success) {
                        let description = 'Proceso de importación finalizado.';
                        if ((result.createdCount || 0) > 0 || (result.updatedCount || 0) > 0 || (result.skippedCount || 0) > 0) {
                            description = `Se crearon ${result.createdCount || 0} registros, se actualizaron ${result.updatedCount || 0} y se omitieron ${result.skippedCount || 0}.`;
                        }
                        toast({ title: "Importación Completa", description });
                        refreshProducts();
                    } else {
                        throw new Error(result.error || "Ocurrió un error desconocido durante la importación.");
                    }

                } catch (error: any) {
                    toast({ title: "Error de Importación", description: error.message || "No se pudo procesar el archivo.", variant: "destructive" });
                } finally {
                    setImportProgress(100);
                    setTimeout(() => setIsImporting(false), 1500);
                }
            },
            error: (error: Error) => {
                toast({ title: "Error al leer archivo", description: error.message, variant: "destructive" });
                setIsImporting(false);
            }
        });
    };
    reader.readAsText(file, "ISO-8859-1"); // Use encoding for special characters

    if (event.target) event.target.value = '';
  };
    
  const selectedCount = Object.keys(rowSelection).length;
  
  const handleScan = (code: string) => {
    setGlobalFilter(code);
    setIsScannerOpen(false);
    toast({ title: "Código Escaneado", description: `Buscando activo con serial/placa: ${code}`});
  }

  const handleCreateActaClick = (item: InventarioEquipoData & { id: string }) => {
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
        } else {
            toast({ title: "Error", description: result.error || 'No se pudo guardar el acta.', variant: 'destructive' });
        }
      };

  const handlePrintJornada = async (sede: string) => {
    toast({ title: "Generando Reporte de Jornada...", description: "Buscando actas finalizadas de hoy." });
    
    const todasLasActas = await findActas(sede);
    const actasDeHoy = todasLasActas.filter(acta => 
      acta.status === 'Finalizado' && 
      acta.fechaMantenimiento && 
      isToday(new Date(acta.fechaMantenimiento))
    );

    if (actasDeHoy.length === 0) {
      toast({ title: "Sin Actividades", description: `No se encontraron actas finalizadas para ${sede} en el día de hoy.`, variant: 'default' });
      return;
    }
    
    toast({ title: `Encontradas ${actasDeHoy.length} actas`, description: "Generando PDF multi-página, por favor espera." });

    const pdf = new jsPDF('p', 'mm', 'a4');
    
    for (let i = 0; i < actasDeHoy.length; i++) {
        const acta = actasDeHoy[i];
        
        // Crear un div temporal para renderizar el componente
        const container = document.createElement('div');
        container.style.position = 'fixed';
        container.style.left = '-9999px';
        document.body.appendChild(container);

        // Renderizar MantenimientoPreview en el div temporal
        const { createRoot } = await import('react-dom/client');
        const root = createRoot(container);
        root.render(<ActaForm initialData={acta} readOnly={true} onSuccess={() => {}} />);
        
        // Esperar un momento para que el componente se renderice completamente
        await new Promise(resolve => setTimeout(resolve, 500));

        const page1 = container.querySelector('#acta-page-1') as HTMLElement;
        const page2 = container.querySelector('#acta-page-2') as HTMLElement;

        if (page1 && page2) {
            const canvas1 = await import('html2canvas').then(mod => mod.default(page1, { scale: 2, useCORS: true }));
            const imgData1 = canvas1.toDataURL('image/jpeg', 0.95);
            
            const canvas2 = await import('html2canvas').then(mod => mod.default(page2, { scale: 2, useCORS: true }));
            const imgData2 = canvas2.toDataURL('image/jpeg', 0.95);

            if (i > 0) {
                pdf.addPage();
            }
            pdf.addImage(imgData1, 'JPEG', 0, 0, pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight());
            pdf.addPage();
            pdf.addImage(imgData2, 'JPEG', 0, 0, pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight());
        }

        // Limpiar
        root.unmount();
        document.body.removeChild(container);
    }
    
    pdf.save(`Jornada_Mantenimiento_${sede.replace(/\s+/g, '_')}_${format(new Date(), 'yyyy-MM-dd')}.pdf`);
    toast({ title: "Reporte Generado", description: "El PDF con todas las actas de la jornada ha sido descargado." });
  };
  
  const handleSedeClick = (sede: string) => {
    setSedeGestion(sede);
    setSelectedItem(null); // Close item details when opening sede management
  };

  return (
    <div className={cn("flex h-full", panicMode && 'panic-mode')}>
      <main className={cn("w-full transition-all duration-300", (selectedItem || sedeGestion) && 'lg:w-[calc(100%-24rem)]')}>
           <div className="h-full flex flex-col space-y-4">
              <PageHeader
                  title={t(pageTitle || 'general_inventory_title' as any)}
                  description={t(pageDescription || 'general_inventory_description' as any)}
              >
                <div className="flex items-center justify-end sm:justify-end gap-2">
                    {selectedCount > 0 && (
                        <Button variant="destructive" size="sm" onClick={() => setItemToDelete({ id: 'multiple' } as any)}>
                            <Trash2 className="mr-2 h-4 w-4" /> {t('delete')} ({selectedCount})
                        </Button>
                    )}
                    <Button onClick={openNewModal}><PlusCircle className="mr-2 h-4 w-4" /> {t('new_equipment')}</Button>
                </div>
              </PageHeader>
              
               <Tabs defaultValue={viewMode} onValueChange={(value) => setViewMode(value as any)} className="h-full flex flex-col">
                    <div className="flex justify-between items-center px-4">
                        <TabsList>
                          <TabsTrigger value="grid"><LayoutGrid className="h-4 w-4" /></TabsTrigger>
                          <TabsTrigger value="table"><List className="h-4 w-4" /></TabsTrigger>
                          <TabsTrigger value="schedule"><Calendar className="h-4 w-4" /></TabsTrigger>
                        </TabsList>
                        <div className="flex items-center gap-2">
                            <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => setIsScannerOpen(true)}><BarcodeIcon className="h-5 w-5" /></Button>
                            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".csv" />
                        </div>
                    </div>
                    <div className="card-importacion">
                        <div className="card-header-import">
                            <h3>📂 Carga Masiva de Inventario</h3>
                            <p>Sube tu archivo CSV para generar equipos y separar periféricos automáticamente.</p>
                        </div>
                        <div className="card-body-upload">
                            <label htmlFor="input-file-oculto" className="btn-seleccionar">
                                <FileUp className="inline-block mr-2" /> Seleccionar Archivo CSV
                            </label>
                            <input id="input-file-oculto" type="file" ref={fileInputRef} onChange={handleFileChange} className="input-file-oculto" accept=".csv" />
                            <span id="nombreArchivo" className="nombre-archivo block mt-2 text-sm text-muted-foreground">{importFileName || 'Ningún archivo seleccionado'}</span>
                        </div>
                         {isImporting && (
                            <div className="status-log">
                                <p>Estado: <span id="textoEstado">Procesando...</span></p>
                                <div className="w-full bg-gray-600 rounded-full h-2.5 mt-2">
                                    <div className="bg-blue-500 h-2.5 rounded-full" style={{ width: `${importProgress}%` }}></div>
                                </div>
                            </div>
                        )}
                    </div>
                     <Card className="flex-grow flex flex-col m-4 mt-2">
                        <div className="p-4 border-b">
                           <div className="flex flex-col sm:flex-row gap-2">
                                <div className="relative flex-grow">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/>
                                    <Input placeholder={t('inventory_search_placeholder')} value={globalFilter} onChange={(e) => setGlobalFilter(e.target.value)} className="pl-9 h-9 w-full" />
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:flex gap-2">
                                    <Select onValueChange={(value) => table.getColumn('estado')?.setFilterValue(value === 'Todos' ? null : value)}><SelectTrigger className="h-9 text-xs"><SelectValue placeholder={t('status')}/></SelectTrigger><SelectContent>{uniqueEstados.map(s => <SelectItem key={s} value={s}>{t((s?.toLowerCase() || '') as any) || s}</SelectItem>)}</SelectContent></Select>
                                    <Select onValueChange={(value) => table.getColumn('tipo')?.setFilterValue(value === 'Todos' ? null : value)}><SelectTrigger className="h-9 text-xs"><SelectValue placeholder={t('type')}/></SelectTrigger><SelectContent>{uniqueTipos.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select>
                                    <Select onValueChange={(value) => table.getColumn('marca')?.setFilterValue(value === 'Todos' ? null : value)}><SelectTrigger className="h-9 text-xs"><SelectValue placeholder={t('brand')}/></SelectTrigger><SelectContent>{uniqueMarcas.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent></Select>
                                    <Select onValueChange={(value) => table.getColumn('regional')?.setFilterValue(value === 'Todos' ? null : value)}><SelectTrigger className="h-9 text-xs"><SelectValue placeholder={t('regional')}/></SelectTrigger><SelectContent>{uniqueRegionales.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select>
                                    <Select onValueChange={(value) => table.getColumn('ubicacion')?.setFilterValue(value === 'Todos' ? null : value)} disabled={!selectedRegional || selectedRegional === 'Todos'}><SelectTrigger className="h-9 text-xs"><SelectValue placeholder={t('site')}/></SelectTrigger><SelectContent>{uniqueUbicaciones.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent></Select>
                                    <Select onValueChange={(value) => table.getColumn('area')?.setFilterValue(value === 'Todos' ? null : value)}><SelectTrigger className="h-9 text-xs"><SelectValue placeholder={t('area')}/></SelectTrigger><SelectContent>{uniqueAreas.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent></Select>
                                </div>
                                <DataTableViewOptions table={table} />
                            </div>
                        </div>
                        <div className="flex-grow relative">
                             <TabsContent value="grid" className="m-0 h-full absolute inset-0">
                                 <ScrollArea className="h-full p-4">
                                     <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
                                        {inventoryLoading ? Array.from({length: 10}).map((_, i) => <div key={i} className="card-standard h-48 animate-pulse bg-muted"></div>)
                                        : table.getRowModel().rows.map(row => (
                                            <EquipoCard key={row.id} equipo={row.original} onSelect={() => handleOpenModal(row.original)} />
                                        ))}
                                    </div>
                                </ScrollArea>
                            </TabsContent>
                            <TabsContent value="table" className="m-0 h-full absolute inset-0">
                                <ScrollArea className="h-full">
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
                                                Array.from({ length: 10 }).map((_, i) => (
                                                    <TableRow key={i}>
                                                        <TableCell colSpan={columns.length + 1}><div className="h-5 bg-gray-200 rounded animate-pulse"></div></TableCell>
                                                    </TableRow>
                                                ))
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
                                                    <TableCell colSpan={columns.length + 1} className="h-24 text-center">{t('no_results')}</TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </ScrollArea>
                            </TabsContent>
                             <TabsContent value="schedule" className="mt-4 p-4">
                                <MaintenanceSchedule equipos={inventario} onSedeClick={handleSedeClick} panicMode={panicMode} overdueItems={overdueMaintenance.map(item => item.id)} />
                            </TabsContent>
                        </div>
                        <div className="flex items-center justify-between border-t p-2">
                            <div className="text-xs text-muted-foreground">{t('selected_rows', table.getFilteredSelectedRowModel().rows.length, table.getFilteredRowModel().rows.length)}</div>
                            <div className="flex items-center space-x-2">
                                <Select value={`${table.getState().pagination.pageSize}`} onValueChange={(value) => { table.setPageSize(Number(value)) }}><SelectTrigger className="h-8 w-[70px] text-xs"><SelectValue placeholder={table.getState().pagination.pageSize} /></SelectTrigger><SelectContent side="top">{[10, 25, 50, 100, 500, 1000].map(pageSize => (<SelectItem key={pageSize} value={`${pageSize}`}>{pageSize}</SelectItem>))}</SelectContent></Select>
                                <p className="text-xs">{t('page_x_of_y', table.getState().pagination.pageIndex + 1, table.getPageCount())}</p>
                                <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>{t('previous')}</Button>
                                <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>{t('next')}</Button>
                            </div>
                        </div>
                     </Card>
               </Tabs>
            </div>
      </main>
      
      {/* Details Modal */}
      {selectedItem && (
        <motion.div
          className="fixed inset-y-0 right-0 z-40 bg-background border-l shadow-2xl"
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          style={{ width: 'clamp(400px, 50vw, 900px)' }}
        >
          <div className="h-full w-full flex">
            {/* Resize Handle */}
            <motion.div
              className="w-2 cursor-col-resize absolute left-0 top-0 h-full"
              drag="x"
              dragConstraints={{ left: -400, right: 0 }}
              dragElastic={0.1}
              onDrag={ (event, info) => {
                const newWidth = Math.max(400, window.innerWidth - info.point.x);
                const parent = (event.target as HTMLElement).parentElement;
                if(parent) parent.style.width = `${newWidth}px`;
              }}
            />
            <div className="flex-grow flex flex-col">
              <div className="flex justify-between items-center p-4 border-b bg-[var(--sidebar-background)] text-white">
                <h2 className="text-lg font-bold">Detalle del Equipo</h2>
                <button onClick={() => setSelectedItem(null)} className="p-2 -mr-2 rounded-full hover:bg-white/10">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ScrollArea className="flex-grow">
                <ViewModeDisplay item={selectedItem} onSuccess={handleFormSuccess} />
              </ScrollArea>
            </div>
          </div>
        </motion.div>
      )}

      {/* Sede Management Sidebar */}
      <aside className={cn(
        "fixed top-16 right-0 h-[calc(100vh-4rem)] w-full max-w-md bg-background border-l shadow-2xl transition-transform duration-300 ease-in-out z-30 transform translate-x-full",
        sedeGestion && 'translate-x-0'
      )}>
        {sedeGestion && (
            <div className="h-full flex flex-col">
                <div className="p-4 border-b">
                    <Button variant="ghost" size="icon" onClick={() => setSedeGestion(null)} className="absolute top-2 right-2 h-8 w-8 rounded-full">
                        <X className="h-4 w-4" />
                    </Button>
                    <h2 className="text-lg font-bold">Gestión de Sede: {sedeGestion}</h2>
                    <p className="text-sm text-muted-foreground">{inventario.filter(e => e.ubicacion === sedeGestion && overdueMaintenance.some(o => o.id === e.id)).length} equipos requieren atención.</p>
                     <Button size="sm" className="mt-2" onClick={() => handlePrintJornada(sedeGestion)}>
                        <Printer className="mr-2 h-4 w-4" /> Imprimir Jornada de Hoy
                    </Button>
                </div>
                <ScrollArea className="flex-grow p-4">
                    <div className="space-y-3">
                        {inventario.filter(e => e.ubicacion === sedeGestion && overdueMaintenance.some(o => o.id === e.id)).length > 0 ? (
                            inventario.filter(e => e.ubicacion === sedeGestion && overdueMaintenance.some(o => o.id === e.id)).map(equipo => (
                                <Card key={equipo.id} className="p-3">
                                    <p className="font-semibold text-sm">{equipo.nombreEquipo || equipo.nombre}</p>
                                    <p className="text-xs text-muted-foreground">S/N: {equipo.serial} | Usuario: {equipo.usuarioAsignado}</p>
                                    <div className="flex gap-2 mt-2">
                                        <Button size="xs" variant="outline" onClick={() => handleOpenModal(equipo)}>Ver Detalles</Button>
                                        <Button size="xs" onClick={() => handleCreateActaClick(equipo)}>Crear Acta</Button>
                                    </div>
                                </Card>
                            ))
                        ) : (
                            <p className="text-sm text-muted-foreground text-center py-8">No hay equipos pendientes en esta sede.</p>
                        )}
                    </div>
                </ScrollArea>
            </div>
        )}
      </aside>


      {/* Dialogs */}
      <Dialog open={isFormModalOpen} onOpenChange={setIsFormModalOpen}>
        <DialogContent className="max-w-4xl p-0">
           <DialogHeader className="p-6 pb-0">
              <DialogTitle>{editingItem ? 'Editar Equipo' : 'Nuevo Equipo'}</DialogTitle>
              <DialogDescription>{editingItem ? 'Modifica los detalles del equipo.' : 'Añade un nuevo equipo al inventario.'}</DialogDescription>
           </DialogHeader>
          <InventarioForm
              initialData={editingItem || {}}
              onSuccess={handleFormSuccess}
              onCancel={() => setIsFormModalOpen(false)}
          />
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
      
      <AlertDialog open={isImporting} onOpenChange={setIsImporting}>
        <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Importando Archivo</AlertDialogTitle>
              <AlertDialogDescription>
                Procesando <span className="font-semibold text-primary">{importFileName}</span>... por favor espere.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="space-y-2 py-4">
              <Progress value={importProgress} className="w-full" />
              <p className="text-sm text-muted-foreground text-center">{Math.round(importProgress)}%</p>
            </div>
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
    </div>
  );
}

