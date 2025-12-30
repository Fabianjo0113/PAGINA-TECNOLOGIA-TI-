
"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { 
    deleteInventarioEquipo, 
    importInventarioEquipos, 
    deleteMultipleInventarioEquipos, 
    getInventarioEquipos, 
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
import { useInventory } from '@/contexts/inventory-context';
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
import { abrirModal } from '@/lib/app-global';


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
                const completados = total - pendientes;
                const progress = total > 0 ? (completados / total) * 100 : 100;
                const hasNoPendenting = pendientes === 0;
                const isCritical = panicMode && pendientes > 0;
                
                return (
                    <div key={sede} className={cn("mutual-card group", isCritical && "critical-alert")}>
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="font-bold text-slate-800 uppercase tracking-wide">{sede}</h3>
                          <span className="text-[10px] font-bold text-blue-600">{Math.round(progress)}%</span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-1.5 mb-4 overflow-hidden">
                          <div className="bg-blue-600 h-1.5 rounded-full transition-all duration-500 progress-bar-fill" style={{ width: `${progress}%` }}></div>
                        </div>
                        <div className="text-[11px] text-slate-500 mb-4">
                          <p>{pendientes} equipo(s) pendiente(s) de {total} totales</p>
                        </div>
                        <button
                            className={cn("btn-gestionar-sede", hasNoPendenting && "btn-gestionar-done")}
                            onClick={() => onSedeClick(sede)}
                        >
                            <Eye className="mr-2 h-3 w-3" />
                            {hasNoPendenting ? "Ver Sede" : "Gestionar Sede"}
                        </button>
                    </div>
                );
            })}
        </div>
    );
};


export function InventarioPageComponent({ categoryFilter, pageTitle, pageDescription }: InventarioPageComponentProps) {
  const { products: inventario, refreshProducts } = useInventory();
  const [tableLoading, setTableLoading] = useState(true);
  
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
    cedula: false,
    placa: false,
    marca: true,
    modelo: false,
    area: true,
    ubicacion: false,
    fechaCompra: false,
    fechaGarantia: false,
    ip: false,
  });
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<(InventarioEquipoData & { id: string }) | null>(null);
  
  const [globalFilter, setGlobalFilter] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'table' | 'schedule'>('grid');

  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [isActaFormOpen, setIsActaFormOpen] = useState(false);
  const [actaInitialData, setActaInitialData] = useState<Partial<ActaData> | null>(null);
  const [isSavingActa, setIsSavingActa] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [overdueMaintenance, setOverdueMaintenance] = useState<(InventarioEquipoData & { id: string })[]>([]);
  
  const [sedeGestion, setSedeGestion] = useState<string | null>(null);
  const [panicMode, setPanicMode] = useState(false);


  const equiposSedeSeleccionada = useMemo(() => {
    if (!sedeGestion) return [];
    return inventario.filter(eq => eq.ubicacion === sedeGestion && ["en falla", "de baja", "en reparacion", "en revisión"].includes(eq.estado?.toLowerCase() || ''));
  }, [inventario, sedeGestion]);


  useEffect(() => {
      const search = searchParams.get('search');
      if (search) {
          setGlobalFilter(search);
      }
  }, [searchParams]);

  const fetchOverdue = useCallback(async () => {
    const result = await checkOverdueMaintenance();
    if(result.success) {
        setOverdueMaintenance(result.overdueItems);
        if (result.overdueItems.length > 0) {
            setPanicMode(true);
        }
    }
  }, []);
  
  useEffect(() => {
    if (inventario) {
        setTableLoading(false);
    }
    fetchOverdue();
  }, [inventario, fetchOverdue]);

  const uniqueAreas = useMemo(() => ['Todos', ...Array.from(new Set(inventario.map(item => item.area).filter(Boolean))).sort()], [inventario]);
  const uniqueUbicaciones = useMemo(() => ['Todos', ...Array.from(new Set(inventario.map(item => item.ubicacion).filter(Boolean))).sort()], [inventario]);
  const uniqueTipos = useMemo(() => ['Todos', ...Array.from(new Set(inventario.map(item => item.tipo).filter(Boolean))).sort()], [inventario]);
  const uniqueMarcas = useMemo(() => ['Todos', ...Array.from(new Set(inventario.map(item => item.marca).filter(Boolean))).sort()], [inventario]);
  const uniqueRegionales = useMemo(() => ['Todos', ...Array.from(new Set(inventario.map(item => item.regional).filter(Boolean))).sort()], [inventario]);
  const uniqueEstados = useMemo(() => ['Todos', ...Array.from(new Set(inventario.map(item => item.estado).filter(Boolean))).sort()], [inventario]);
  
  const columns: ColumnDef<InventarioEquipoData & { id: string }>[] = useMemo(() => [
    { id: 'select', header: ({ table }) => <Checkbox checked={table.getIsAllPageRowsSelected()} onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)} aria-label="Select all" />, cell: ({ row }) => <Checkbox checked={row.getIsSelected()} onCheckedChange={(value) => row.toggleSelected(!!value)} aria-label="Select row" onClick={(e) => e.stopPropagation()} />, enableSorting: false, enableHiding: false },
    { accessorKey: 'usuarioAsignado', header: ({ column }) => <DataTableColumnHeader column={column} title="Usuario" /> },
    { accessorKey: 'nombreEquipo', header: ({ column }) => <DataTableColumnHeader column={column} title="Nombre Equipo" />, cell: ({ row }) => <span className="font-semibold">{row.original.nombreEquipo}</span> },
    { accessorKey: 'cedula', header: ({ column }) => <DataTableColumnHeader column={column} title="Cédula" /> },
    { id: 'tipo', accessorKey: 'tipo', header: ({ column }) => <DataTableColumnHeader column={column} title="Tipo" /> },
    { id: 'marca', accessorKey: 'marca', header: ({ column }) => <DataTableColumnHeader column={column} title="Marca" /> },
    { accessorKey: 'modelo', header: ({ column }) => <DataTableColumnHeader column={column} title="Modelo" /> },
    { accessorKey: 'placa', header: ({ column }) => <DataTableColumnHeader column={column} title="Placa" /> },
    { accessorKey: 'serial', header: ({ column }) => <DataTableColumnHeader column={column} title="Serial" /> },
    { id: 'estado', accessorKey: 'estado', header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />, cell: ({row}) => <Badge variant={row.original.estado === 'Activo' ? 'default': 'destructive'} className={cn(row.original.estado === 'Activo' ? 'bg-green-100 text-green-700': 'bg-red-100 text-red-700' )}>{row.original.estado}</Badge> },
    { id: 'regional', accessorKey: 'regional', header: ({ column }) => <DataTableColumnHeader column={column} title="Regional" /> },
    { id: 'area', accessorKey: 'area', header: ({ column }) => <DataTableColumnHeader column={column} title="Área" /> },
    { id: 'ubicacion', accessorKey: 'ubicacion', header: ({ column }) => <DataTableColumnHeader column={column} title="Ubicación" /> },
     { accessorKey: 'fechaCompra', header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha Compra" />, cell: ({row}) => row.original.fechaCompra ? format(new Date(row.original.fechaCompra), 'dd/MM/yyyy') : '-' },
    { accessorKey: 'fechaGarantia', header: ({ column }) => <DataTableColumnHeader column={column} title="Vence Garantía" />, cell: ({row}) => row.original.fechaGarantia ? format(new Date(row.original.fechaGarantia), 'dd/MM/yyyy') : '-' },
    { accessorKey: 'ip', header: ({ column }) => <DataTableColumnHeader column={column} title="Dirección IP" /> },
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
  ], [uniqueTipos, uniqueEstados, uniqueRegionales, uniqueMarcas, uniqueAreas, uniqueUbicaciones]);

  const filteredData = useMemo(() => {
    let data = inventario;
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

  const handleDelete = async () => {
    if (!itemToDelete) return;
    setIsDeleting(true);
    const result = await deleteInventarioEquipo(itemToDelete.id!);
    if (result.success) {
      toast({ title: "Éxito", description: "El equipo ha sido eliminado del inventario." });
      refreshProducts();
      setRowSelection({});
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
    setIsDeleting(false);
    setItemToDelete(null);
  };
  
  const handleDeleteMultiple = async () => {
      setIsDeleting(true);
      const result = await deleteMultipleInventarioEquipos(Object.keys(rowSelection));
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
    if (item) {
        abrirModal(`modal-${item.id}`);
    }
    const itemWithExtras = item ? { ...item, dispositivosAdicionales: item.dispositivosAdicionales || [] } : null;
    setSelectedItem(itemWithExtras);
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
            nombreEquipo: row.original.nombreEquipo || '',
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
        'Usuario', 'Cédula', 'regional', 'localizacion', 'area', 'name equipo', 'Tipo', 'manufacturer', 'modelo',
        'serial_no', 'placa', 'Estado', 'Fecha de Compra', 'Garantia', 'Memory', 'S.O', 'Processor Type', 'IP',
        'Monitor Modelo', 'Monitor Serial', 'Monitor Placa',
        'Impresora Modelo', 'Impresora Serial', 'Impresora Placa',
        'Escaner Modelo', 'Escáner placa', 'Escáner serial',
        'Teléfono IP', 'Teléfono IP Placa', 'Teléfono IP Serial',
        'Observaciones', 'Ultimo login', 'Last Boot Time', 'Last Scan Time', 'Install Date', 'NOTAS'
    ];

    const dataToExport = table.getFilteredRowModel().rows.map(row => {
        const item = row.original;
        const findDevice = (type: string): DispositivoAdicionalData | {} => {
            return item.dispositivosAdicionales?.find(d => d.tipo?.toLowerCase() === type.toLowerCase()) || {};
        };
        const monitor = findDevice('monitor');
        const impresora = findDevice('impresora');
        const escaner = findDevice('escaner');
        const telefono = findDevice('teléfono ip');
        
        return {
            'Usuario': item.usuarioAsignado || '',
            'Cédula': item.cedula || '',
            'regional': item.regional || '',
            'localizacion': item.ubicacion || '',
            'area': item.area || '',
            'name equipo': item.nombreEquipo || '',
            'Tipo': item.tipo || '',
            'manufacturer': item.marca || '',
            'modelo': item.modelo || '',
            'serial_no': item.serial || '',
            'placa': item.placa || '',
            'Estado': item.estado || '',
            'Fecha de Compra': item.fechaCompra ? format(new Date(item.fechaCompra), 'yyyy-MM-dd') : '',
            'Garantia': item.fechaGarantia ? format(new Date(item.fechaGarantia), 'yyyy-MM-dd') : '',
            'Memory': item.memoria || '',
            'S.O': item.sistemaOperativo || '',
            'Processor Type': item.processorType || '',
            'IP': item.ip || '',
            'Monitor Modelo': (monitor as DispositivoAdicionalData).modelo || '',
            'Monitor Serial': (monitor as DispositivoAdicionalData).serial || '',
            'Monitor Placa': (monitor as DispositivoAdicionalData).placa || '',
            'Impresora Modelo': (impresora as DispositivoAdicionalData).modelo || '',
            'Impresora Serial': (impresora as DispositivoAdicionalData).serial || '',
            'Impresora Placa': (impresora as DispositivoAdicionalData).placa || '',
            'Escaner Modelo': (escaner as DispositivoAdicionalData).modelo || '',
            'Escáner placa': (escaner as DispositivoAdicionalData).placa || '',
            'Escáner serial': (escaner as DispositivoAdicionalData).serial || '',
            'Teléfono IP': (telefono as DispositivoAdicionalData).modelo || '',
            'Teléfono IP Placa': (telefono as DispositivoAdicionalData).placa || '',
            'Teléfono IP Serial': (telefono as DispositivoAdicionalData).serial || '',
            'Observaciones': item.observaciones || '',
            'Ultimo login': item.ultimoLogin || '',
            'Last Boot Time': item.ultimoArranque || '',
            'Last Scan Time': item.ultimoEscaneo || '',
            'Install Date': item.fechaInstalacion || '',
            'NOTAS': item.notas || '',
        };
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

    Papa.parse<any>(file, {
        header: true,
        skipEmptyLines: true,
        delimiter: ";",
        complete: async (results) => {
            if (results.errors.length) {
                toast({ title: "Error de Importación", description: `Error al leer CSV: ${results.errors[0].message}`, variant: "destructive" });
                setIsImporting(false);
                return;
            }

            try {
                const dataToImport = results.data.map(row => {
                    const dispositivosAdicionales: DispositivoAdicionalData[] = [];
                    if (row['Monitor Serial']) dispositivosAdicionales.push({ tipo: 'Monitor', modelo: row['Monitor Modelo'], serial: row['Monitor Serial'], placa: row['Monitor Placa'] });
                    if (row['Impresora Serial']) dispositivosAdicionales.push({ tipo: 'Impresora', modelo: row['Impresora Modelo'], serial: row['Impresora Serial'], placa: row['Impresora Placa'] });
                    if (row['Escáner serial']) dispositivosAdicionales.push({ tipo: 'Escaner', modelo: row['Escaner Modelo'], serial: row['Escáner serial'], placa: row['Escáner placa'] });
                    if (row['Teléfono IP Serial']) dispositivosAdicionales.push({ tipo: 'Teléfono IP', modelo: row['Teléfono IP'], serial: row['Teléfono IP Serial'], placa: row['Teléfono IP Placa'] });

                    const record: InventarioEquipoData = {
                        usuarioAsignado: row['Usuario'],
                        cedula: row['Cédula'],
                        regional: row['regional'],
                        ubicacion: row['localizacion'],
                        area: row['area'],
                        nombreEquipo: row['name equipo'],
                        tipo: row['Tipo'],
                        marca: row['manufacturer'],
                        modelo: row['modelo'],
                        serial: row['serial_no'],
                        placa: row['placa'],
                        estado: row['Estado'],
                        fechaCompra: row['Fecha de Compra'] ? new Date(row['Fecha de Compra']) : undefined,
                        fechaGarantia: row['Garantia'] ? new Date(row['Garantia']) : undefined,
                        memoria: row['Memory'],
                        sistemaOperativo: row['S.O'],
                        processorType: row['Processor Type'],
                        dispositivosAdicionales,
                        observaciones: row['Observaciones'],
                        ultimoLogin: row['Ultimo login'],
                        ultimoArranque: row['Last Boot Time'],
                        ultimoEscaneo: row['Last Scan Time'],
                        fechaInstalacion: row['Install Date'],
                        notas: row['NOTAS'],
                        ip: row['IP'],
                    };
                    return record;
                });
                
                const BATCH_SIZE = 499;
                let createdCount = 0;
                let updatedCount = 0;

                for (let i = 0; i < dataToImport.length; i += BATCH_SIZE) {
                    const batchData = dataToImport.slice(i, i + BATCH_SIZE);
                    const result = await importInventarioEquipos(batchData);
                    
                    if (!result.success) {
                        throw new Error(result.error || `Error en el lote que comienza en la fila ${i + 2}.`);
                    }
                    
                    createdCount += result.createdCount || 0;
                    updatedCount += result.updatedCount || 0;
                    setImportProgress(((i + batchData.length) / dataToImport.length) * 100);
                }

                let description = '';
                if (createdCount > 0 && updatedCount > 0) {
                    description = `Se crearon ${createdCount} nuevos registros y se actualizaron ${updatedCount}.`;
                } else if (createdCount > 0) {
                    description = `${createdCount} nuevos registros fueron importados.`;
                } else if (updatedCount > 0) {
                    description = `${updatedCount} registros existentes fueron actualizados.`;
                } else {
                    description = 'No se realizaron cambios. Los datos pueden estar ya actualizados.';
                }
                toast({ title: "Importación Completa", description });
                refreshProducts();

            } catch (error: any) {
                toast({ title: "Error de Importación", description: error.message || "No se pudo procesar el archivo.", variant: "destructive" });
            } finally {
                setTimeout(() => setIsImporting(false), 1500);
            }
        },
        error: (error: Error) => {
            toast({ title: "Error al leer archivo", description: error.message, variant: "destructive" });
            setIsImporting(false);
        }
    });

    if (event.target) event.target.value = '';
  };
    
  const selectedCount = Object.keys(rowSelection).length;
  
  const handleScan = (code: string) => {
    setGlobalFilter(code);
    setIsScannerOpen(false);
    toast({ title: "Código Escaneado", description: `Buscando activo con serial/placa: ${code}`});
  }

  const handleCreateActa = (item: InventarioEquipoData) => {
    router.push(`/crear-acta?inventarioId=${item.id}`);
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
            const canvas1 = await html2canvas(page1, { scale: 2, useCORS: true });
            const imgData1 = canvas1.toDataURL('image/jpeg', 0.95);
            
            const canvas2 = await html2canvas(page2, { scale: 2, useCORS: true });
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


  return (
    <div className={cn("flex h-[calc(100vh-140px)]", panicMode && 'panic-mode')}>
      {/* Main Content Area */}
      <main className={cn(
        "flex-1 transition-all duration-300", 
        (selectedItem || sedeGestion) && 'lg:mr-[30rem]'
      )}>
          <div className="h-full flex flex-col space-y-4">
              <PageHeader
                  title={pageTitle || "Inventario General de Equipos"}
                  description={pageDescription || "Visualiza, gestiona y exporta todos los activos de TI de la organización."}
              >
                 <div className="flex items-center gap-2">
                    <Button onClick={openNewModal}><PlusCircle className="mr-2 h-4 w-4" /> Nuevo Equipo</Button>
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
                            {selectedCount > 0 && (
                                <Button variant="destructive" size="sm" onClick={() => setItemToDelete({ id: 'multiple' } as any)}>
                                    <Trash2 className="mr-2 h-4 w-4" /> Eliminar ({selectedCount})
                                </Button>
                            )}
                            <div className="hidden sm:flex items-center gap-2">
                                <Button variant="outline" size="sm" onClick={handleImportClick}><FileUp className="mr-2 h-4 w-4" /> Importar</Button>
                                <Button variant="outline" size="sm" onClick={handleExport}><FileDown className="mr-2 h-4 w-4" /> Exportar CSV</Button>
                                <Button variant="outline" size="sm" onClick={handleExportPdf}><FileText className="mr-2 h-4 w-4"/>Exportar PDF</Button>
                            </div>
                            <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => setIsScannerOpen(true)}><BarcodeIcon className="h-5 w-5" /></Button>
                            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".csv" />
                        </div>
                    </div>
                     <Card className="flex-grow flex flex-col m-4 mt-2">
                        <CardHeader className="p-4 border-b">
                           <div className="flex flex-col sm:flex-row gap-2">
                                <div className="relative flex-grow">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/>
                                    <Input placeholder="Buscar por serial, usuario, equipo..." value={globalFilter} onChange={(e) => setGlobalFilter(e.target.value)} className="pl-9 h-9 w-full" />
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:flex gap-2">
                                    <Select onValueChange={(value) => table.getColumn('estado')?.setFilterValue(value === 'Todos' ? null : value)}><SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Estado"/></SelectTrigger><SelectContent>{uniqueEstados.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
                                    <Select onValueChange={(value) => table.getColumn('tipo')?.setFilterValue(value === 'Todos' ? null : value)}><SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Tipo"/></SelectTrigger><SelectContent>{uniqueTipos.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select>
                                    <Select onValueChange={(value) => table.getColumn('marca')?.setFilterValue(value === 'Todos' ? null : value)}><SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Marca"/></SelectTrigger><SelectContent>{uniqueMarcas.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent></Select>
                                    <Select onValueChange={(value) => table.getColumn('regional')?.setFilterValue(value === 'Todos' ? null : value)}><SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Regional"/></SelectTrigger><SelectContent>{uniqueRegionales.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select>
                                    <Select onValueChange={(value) => table.getColumn('ubicacion')?.setFilterValue(value === 'Todos' ? null : value)}><SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Sede"/></SelectTrigger><SelectContent>{uniqueUbicaciones.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent></Select>
                                    <Select onValueChange={(value) => table.getColumn('area')?.setFilterValue(value === 'Todos' ? null : value)}><SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Área"/></SelectTrigger><SelectContent>{uniqueAreas.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent></Select>
                                </div>
                                <DataTableViewOptions table={table} />
                            </div>
                        </CardHeader>
                        <CardContent className="p-0 flex-grow">
                             <TabsContent value="grid" className="m-0 h-full">
                                 <ScrollArea className="h-full p-4">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
                                        {tableLoading ? Array.from({length: 10}).map((_, i) => <Card key={i}><CardContent className="h-48 animate-pulse bg-muted"></CardContent></Card>)
                                        : table.getRowModel().rows.map(row => (
                                            <div key={row.id} className="card-interactiva" onClick={() => handleOpenModal(row.original)}>
                                                <h3 style={{ color: 'var(--azul-mutualser)' }}>{row.original.nombreEquipo}</h3>
                                                <p>Asignado a: {row.original.usuarioAsignado || 'N/A'}</p>
                                                <span className="btn-mutualser">Ver Detalles</span>
                                            </div>
                                        ))}
                                    </div>
                                </ScrollArea>
                            </TabsContent>
                            <TabsContent value="table" className="m-0 h-full">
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
                                            {tableLoading ? (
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
                                                    <TableCell colSpan={columns.length + 1} className="h-24 text-center">No se encontraron equipos.</TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </ScrollArea>
                            </TabsContent>
                             <TabsContent value="schedule" className="mt-4 p-4">
                                <MaintenanceSchedule equipos={inventario} onSedeClick={(sede) => setSedeGestion(sede)} panicMode={panicMode} overdueItems={overdueMaintenance.map(item => item.id)} />
                            </TabsContent>
                        </CardContent>
                        <CardFooter className="flex items-center justify-between border-t p-2">
                            <div className="text-xs text-muted-foreground">{table.getFilteredSelectedRowModel().rows.length} de {table.getFilteredRowModel().rows.length} fila(s) seleccionadas.</div>
                            <div className="flex items-center space-x-2">
                                <Select value={`${table.getState().pagination.pageSize}`} onValueChange={(value) => { table.setPageSize(Number(value)) }}><SelectTrigger className="h-8 w-[70px] text-xs"><SelectValue placeholder={table.getState().pagination.pageSize} /></SelectTrigger><SelectContent side="top">{[10, 25, 50, 100].map(pageSize => (<SelectItem key={pageSize} value={`${pageSize}`}>{pageSize}</SelectItem>))}</SelectContent></Select>
                                <p className="text-xs">Página {table.getState().pagination.pageIndex + 1} de {table.getPageCount()}</p>
                                <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>Anterior</Button>
                                <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>Siguiente</Button>
                            </div>
                        </CardFooter>
                     </Card>
               </Tabs>
          </div>
      </main>

      {/* Details Modal */}
        {selectedItem && (
             <div id={`modal-${selectedItem.id}`} className="modal-overlay" style={{display: 'flex'}}>
                <div className="modal-content w-full max-w-4xl h-[90vh] flex flex-col">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-lg font-bold">Detalle del Equipo</h2>
                        <button onClick={() => setSelectedItem(null)} className="p-2 -mr-2"><X className="h-5 w-5" /></button>
                    </div>
                    <ScrollArea className="flex-grow pr-4 -mr-4">
                        <ViewModeDisplay item={selectedItem} onSuccess={handleFormSuccess} />
                    </ScrollArea>
                </div>
            </div>
        )}

      {/* Sede Management Sidebar */}
      <aside className={cn(
        "fixed top-0 right-0 h-full w-[30rem] bg-white border-l shadow-2xl transition-transform duration-300 ease-in-out z-30 transform translate-x-full",
        sedeGestion && 'translate-x-0'
      )}>
        {sedeGestion && (
            <div className="h-full flex flex-col">
                <div className="p-4 border-b">
                    <Button variant="ghost" size="icon" onClick={() => setSedeGestion(null)} className="absolute top-2 right-2 h-8 w-8 rounded-full">
                        <X className="h-4 w-4" />
                    </Button>
                    <h2 className="text-lg font-bold">Gestión de Sede: {sedeGestion}</h2>
                    <p className="text-sm text-muted-foreground">{equiposSedeSeleccionada.length} equipos requieren atención.</p>
                     <Button size="sm" className="mt-2" onClick={() => handlePrintJornada(sedeGestion)}>
                        <Printer className="mr-2 h-4 w-4" /> Imprimir Jornada de Hoy
                    </Button>
                </div>
                <ScrollArea className="flex-grow p-4">
                    <div className="space-y-3">
                        {equiposSedeSeleccionada.length > 0 ? (
                            equiposSedeSeleccionada.map(equipo => (
                                <Card key={equipo.id} className="p-3">
                                    <p className="font-semibold text-sm">{equipo.nombreEquipo}</p>
                                    <p className="text-xs text-muted-foreground">S/N: {equipo.serial} | Usuario: {equipo.usuarioAsignado}</p>
                                    <div className="flex gap-2 mt-2">
                                        <Button size="xs" variant="outline" onClick={() => handleOpenModal(equipo)}>Ver Detalles</Button>
                                        <Button size="xs" onClick={() => handleCreateActa(equipo)}>Crear Acta</Button>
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
        <DialogContent className="max-w-4xl">
           <DialogHeader>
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
                        : `Esta acción eliminará permanentemente el equipo "${itemToDelete?.nombreEquipo}".`
                    }
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={itemToDelete?.id === 'multiple' ? handleDeleteMultiple : handleDelete} className="bg-destructive hover:bg-destructive/90" disabled={isDeleting}>
                    {isDeleting && <Loader2 className="animate-spin mr-2"/>}
                    Eliminar
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      
      <Dialog open={isImporting}>
        <DialogContent hideCloseButton>
          <DialogHeader>
            <DialogTitle>Importando Archivo</DialogTitle>
            <DialogDescription>
              Procesando <span className="font-semibold text-primary">{importFileName}</span>... por favor espere.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-4">
            <Progress value={importProgress} className="w-full" />
            <p className="text-sm text-muted-foreground text-center">{Math.round(importProgress)}%</p>
          </div>
        </DialogContent>
      </Dialog>
      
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
            <ActaForm initialData={actaInitialData || {}} onSaveDraft={handleSaveActa} onFinalize={handleSaveActa} isLoading={isSavingActa} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

    