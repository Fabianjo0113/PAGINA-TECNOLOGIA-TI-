
"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { deleteInventarioEquipo, importInventarioEquipos, getMantenimientosProgramados, updateMantenimientoProgramado, saveMantenimientosBatch, deleteMultipleInventarioEquipos, findActas, getInventarioEquipos, saveActa } from '@/lib/actions';
import type { InventarioEquipoData, MantenimientoProgramadoData, DispositivoAdicionalData, ActaData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuCheckboxItem, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { MoreHorizontal, PlusCircle, User, FileDown, FileUp, Pencil, Trash2, Loader2, Calendar, ChevronRight, Wrench, CheckCircle, Package, AlertTriangle, XCircle, SlidersHorizontal, Map, CalendarPlus, ChevronLeft, ChevronDown, X, Barcode } from 'lucide-react';
import Link from 'next/link';
import { useToast } from "@/hooks/use-toast";
import { format, eachDayOfInterval, isSameDay, getDay, startOfMonth, endOfMonth, addDays, startOfWeek, endOfWeek, addMonths, subMonths, isSameMonth, differenceInMonths, startOfToday } from 'date-fns';
import { es } from 'date-fns/locale';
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
import { InventarioForm, ViewModeDisplay } from '@/components/inventario-form';
import { ActaForm } from '@/components/acta-form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { regions } from '@/lib/regional-data';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Search } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DatePicker } from '@/components/ui/date-picker';
import { useForm } from "react-hook-form";
import { zodResolver } from '@hookform/resolvers/zod';
import { MantenimientoProgramadoSchema } from '@/lib/schema';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from '@/components/ui/textarea';
import { getColombianHolidays } from '@/lib/holidays';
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
import { DataTableViewOptions } from './data-table-view-options';
import { equipoMarcas, equipoTipos } from '../lib/schema';
import { findInventarioBySerial } from "@/lib/actions";
import { ScrollArea } from './ui/scroll-area';
import { DateRange } from 'react-day-picker';
import { Label } from './ui/label';

const BarcodeScanner = dynamic(() => import('@/components/barcode-scanner'), { ssr: false });


const statusColors: Record<string, string> = {
  'Activo': 'bg-green-100 text-green-800',
  'En bodega': 'bg-blue-100 text-blue-800',
  'En reparación': 'bg-yellow-100 text-yellow-800',
  'Baja': 'bg-red-100 text-red-800',
};

const statusIcons: Record<string, React.ElementType> = {
  'Activo': CheckCircle,
  'En bodega': Package,
  'En reparación': Wrench,
  'Baja': XCircle,
};

interface InventarioPageComponentProps {
    categoryFilter?: string;
    pageTitle?: string;
    pageDescription?: string;
}

const StatCard = ({ title, value, icon: Icon, onClick, isSelected }: { title: string; value: string | number; icon: React.ElementType, onClick: () => void, isSelected: boolean }) => (
    <Card onClick={onClick} className={cn("cursor-pointer transition-all hover:shadow-md", isSelected && "ring-2 ring-primary border-primary")}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 px-3 pt-3">
        <CardTitle className="text-xs font-medium">{title}</CardTitle>
        <Icon className={cn("h-4 w-4 text-muted-foreground", isSelected && "text-primary")} />
      </CardHeader>
      <CardContent className="px-3 pb-3">
        <div className="text-xl font-bold">{value}</div>
      </CardContent>
    </Card>
);


const getTaskStatusColor = (date: Date): string => {
    const today = startOfToday();
    const monthsUntilDue = differenceInMonths(date, today);

    if (monthsUntilDue < 1) {
        return 'bg-red-500'; // Less than 1 month or overdue
    }
    if (monthsUntilDue < 2) {
        return 'bg-yellow-500'; // Between 1 and 2 months
    }
    return 'bg-green-500'; // More than 2 months away
};


const MaintenanceScheduler = () => {
    const { products } = useInventory();
    const { toast } = useToast();
    const [scheduledMaintenances, setScheduledMaintenances] = useState<MantenimientoProgramadoData[]>([]);
    const [loadingSchedule, setLoadingSchedule] = useState(true);

    const [selectedRegional, setSelectedRegional] = useState<string>('Todos');
    const [selectedMunicipio, setSelectedMunicipio] = useState<string>('Todos');
    const [dateRange, setDateRange] = useState<DateRange | undefined>({ from: new Date(), to: addDays(new Date(), 7) });
    
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState<Date>(new Date());
    
    const [holidays, setHolidays] = useState<{ date: Date; name: string }[]>([]);

    useEffect(() => {
        setHolidays(getColombianHolidays(currentDate.getFullYear()));
    }, [currentDate]);

    const fetchScheduledMaintenances = useCallback(async () => {
        setLoadingSchedule(true);
        const data = await getMantenimientosProgramados();
        setScheduledMaintenances(data);
        setLoadingSchedule(false);
    }, []);

    useEffect(() => {
        fetchScheduledMaintenances();
    }, [fetchScheduledMaintenances]);

    const regionalOptions = useMemo(() => ['Todos', ...Array.from(new Set(products.map(item => item.regional).filter(Boolean)))], [products]);
    const municipioOptions = useMemo(() => {
        if (!selectedRegional || selectedRegional === 'Todos') return ['Todos', ...Array.from(new Set(products.map(item => item.ubicacion).filter(Boolean)))];
        return ['Todos', ...Array.from(new Set(products.filter(p => p.regional === selectedRegional).map(item => item.ubicacion).filter(Boolean)))];
    }, [products, selectedRegional]);

    const handleAddTask = async () => {
        if (!selectedRegional || !selectedMunicipio || !dateRange?.from || !dateRange.to) {
            toast({ title: "Datos incompletos", description: "Por favor, seleccione regional, municipio y un rango de fechas.", variant: "destructive" });
            return;
        }

        const mainDeviceTypes = ["LAPTOP", "ESCRITORIO", "TODO EN UNO"];
        const equipmentsToSchedule = products.filter(p => 
            (selectedRegional === 'Todos' || p.regional === selectedRegional) && 
            (selectedMunicipio === 'Todos' || p.ubicacion === selectedMunicipio) &&
            p.estado === 'Activo' &&
            mainDeviceTypes.includes(p.tipo?.toUpperCase() || '')
        );

        if (equipmentsToSchedule.length === 0) {
            toast({ title: "No hay equipos", description: "No se encontraron equipos activos (Laptop, Escritorio, Todo en Uno) para programar en la selección actual.", variant: "default" });
            return;
        }

        const intervalDays = eachDayOfInterval({ start: dateRange.from, end: dateRange.to });
        const businessDays = intervalDays.filter(day => {
            const dayOfWeek = getDay(day);
            const isHoliday = holidays.some(h => isSameDay(h.date, day));
            return dayOfWeek !== 0 && dayOfWeek !== 6 && !isHoliday;
        });

        if (businessDays.length === 0) {
            toast({ title: "Sin días hábiles", description: "No hay días laborables en el rango de fechas seleccionado.", variant: "destructive" });
            return;
        }

        const tasksPerDay = Math.ceil(equipmentsToSchedule.length / businessDays.length);
        const newTasks: Omit<MantenimientoProgramadoData, 'id'>[] = [];
        let dayIndex = 0;
        let taskCountForDay = 0;

        for (const equipment of equipmentsToSchedule) {
            if (taskCountForDay >= tasksPerDay) {
                dayIndex = (dayIndex + 1) % businessDays.length;
                taskCountForDay = 0;
            }
            newTasks.push({
                title: `${equipment.nombreEquipo} - ${equipment.usuarioAsignado}`,
                date: businessDays[dayIndex],
                municipio: equipment.ubicacion || 'N/A',
                status: 'Pendiente',
                observaciones: `Mantenimiento preventivo programado para serial: ${equipment.serial}`
            });
            taskCountForDay++;
        }
        
        const result = await saveMantenimientosBatch(newTasks);
        if(result.success) {
            toast({ title: "Tareas Creadas", description: `${result.count} mantenimientos han sido programados.`});
            fetchScheduledMaintenances();
        } else {
            toast({ title: "Error", description: result.error, variant: "destructive" });
        }
    };
    
    const changeMonth = (amount: number) => {
        setCurrentDate(prev => {
            const newDate = amount > 0 ? addMonths(prev, 1) : subMonths(prev, 1);
            return newDate;
        });
    };

    const calendarDays = useMemo(() => {
        const start = startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 });
        const end = endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 });
        return eachDayOfInterval({ start, end });
    }, [currentDate]);

    const tasksForSelectedDate = useMemo(() => 
        scheduledMaintenances.filter(task => isSameDay(new Date(task.date), selectedDate))
    , [scheduledMaintenances, selectedDate]);

    const weekdays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
    
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
                <Card>
                    <CardHeader>
                        <div className="flex justify-between items-center">
                            <div>
                                <CardTitle>Calendario de Mantenimientos</CardTitle>
                                <CardDescription>Visualización de equipos programados por fecha.</CardDescription>
                            </div>
                            <div className="flex items-center gap-2">
                                <Button variant="outline" size="icon" onClick={() => changeMonth(-1)}><ChevronLeft className="h-4 w-4" /></Button>
                                <h2 className="text-lg font-semibold capitalize w-36 text-center">{format(currentDate, 'MMMM yyyy', { locale: es })}</h2>
                                <Button variant="outline" size="icon" onClick={() => changeMonth(1)}><ChevronRight className="h-4 w-4" /></Button>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-7 border-t border-l">
                            {weekdays.map(day => (
                                <div key={day} className="text-center font-semibold text-sm p-2 border-b border-r bg-muted">{day}</div>
                            ))}
                            {calendarDays.map(day => {
                                const isCurrentMonth = isSameMonth(day, currentDate);
                                const isToday = isSameDay(day, new Date());
                                const dayTasks = scheduledMaintenances.filter(task => isSameDay(new Date(task.date), day));
                                const isHoliday = holidays.some(h => isSameDay(h.date, day));

                                const tasksByMunicipio = dayTasks.reduce((acc, task) => {
                                    const municipio = task.municipio || 'Sin Municipio';
                                    if (!acc[municipio]) {
                                        acc[municipio] = [];
                                    }
                                    acc[municipio].push(task);
                                    return acc;
                                }, {} as Record<string, MantenimientoProgramadoData[]>);
                                
                                return (
                                <div
                                    key={day.toString()}
                                    className={cn(
                                        "h-24 border-b border-r p-1 flex flex-col gap-1 overflow-y-auto cursor-pointer hover:bg-muted/50",
                                        !isCurrentMonth && "bg-gray-50 text-muted-foreground",
                                        isSameDay(day, selectedDate) && "ring-2 ring-primary"
                                    )}
                                    onClick={() => setSelectedDate(day)}
                                >
                                    <span className={cn("font-medium self-start", isToday && "bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center", isHoliday && "text-red-500")}>
                                    {format(day, 'd')}
                                    </span>
                                    {Object.entries(tasksByMunicipio).map(([municipio, tasks]) => {
                                        const earliestTaskDate = tasks.reduce((earliest, current) => new Date(current.date) < new Date(earliest.date) ? current : earliest).date;
                                        return(
                                            <Badge key={municipio} variant="secondary" className={cn("w-fit text-xs px-1.5 py-0.5", getTaskStatusColor(new Date(earliestTaskDate)))}>
                                                {municipio} ({tasks.length})
                                            </Badge>
                                        )
                                    })}
                                </div>
                                );
                            })}
                        </div>
                    </CardContent>
                </Card>
            </div>
            <div className="space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Programar Mantenimientos</CardTitle>
                        <CardDescription>Selecciona filtros y fechas para agregar tareas.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-1"><Label>Regional</Label><Select value={selectedRegional} onValueChange={setSelectedRegional}><SelectTrigger><SelectValue placeholder="Seleccionar regional..."/></SelectTrigger><SelectContent>{regionalOptions.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select></div>
                        <div className="space-y-1"><Label>Municipio</Label><Select value={selectedMunicipio} onValueChange={setSelectedMunicipio} disabled={!selectedRegional}><SelectTrigger><SelectValue placeholder="Seleccione regional primero..."/></SelectTrigger><SelectContent>{municipioOptions.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent></Select></div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1"><Label>Fecha de Inicio</Label><DatePicker date={dateRange?.from} setDate={(d) => setDateRange(prev => ({...prev, from: d}))} /></div>
                          <div className="space-y-1"><Label>Fecha de Salida</Label><DatePicker date={dateRange?.to} setDate={(d) => setDateRange(prev => ({...prev, to: d}))} /></div>
                        </div>
                        <Button onClick={handleAddTask} className="w-full"><CalendarPlus className="mr-2 h-4 w-4" />Agregar Tarea</Button>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Tareas para el {format(selectedDate, 'PPP', {locale: es})}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ScrollArea className="h-48">
                             {loadingSchedule ? <Loader2 className="animate-spin" /> : tasksForSelectedDate.length > 0 ? (
                               <div className="space-y-2 pr-4">
                                    {tasksForSelectedDate.map(task => (
                                      <div key={task.id} className="flex justify-between items-center p-2 border rounded-md">
                                        <div className="flex items-center gap-2">
                                          <div className={cn('w-2 h-2 rounded-full', getTaskStatusColor(new Date(task.date)))}></div>
                                          <div>
                                            <p className="font-semibold text-sm">{task.title}</p>
                                            <p className="text-xs text-muted-foreground">{task.municipio}</p>
                                          </div>
                                        </div>
                                        <Badge variant={task.status === 'Pendiente' ? 'default' : 'secondary'}>{task.status}</Badge>
                                      </div>
                                    ))}
                               </div>
                             ) : (
                                <div className="flex items-center justify-center h-full">
                                    <p className="text-muted-foreground text-sm">No hay tareas programadas.</p>
                                </div>
                             )}
                         </ScrollArea>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

interface DataTableColumnHeaderFilterProps<TData, TValue> extends React.HTMLAttributes<HTMLDivElement> {
  column: Column<TData, TValue>;
  title: string;
  options: string[];
}

function DataTableColumnHeaderFilter<TData, TValue>({ column, title, className, options }: DataTableColumnHeaderFilterProps<TData, TValue>) {
  if (!column) {
    return null;
  }
  
  const selectedValue = column.getFilterValue() as string;

  return (
    <div className={cn("flex items-center space-x-2", className)}>
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="-ml-3 h-8 data-[state=open]:bg-accent">
                    <span>{title}</span>
                    {selectedValue ? <Badge variant="secondary" className="ml-2">{selectedValue}</Badge> : <ChevronDown className="ml-2 h-4 w-4" />}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
                <DropdownMenuLabel>Filtrar por {title}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => column.setFilterValue(undefined)}>
                    <XCircle className="mr-2 h-4 w-4" />
                    Limpiar Filtro
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <ScrollArea className="h-60">
                    {options.map(option => (
                        <DropdownMenuCheckboxItem
                            key={option}
                            checked={selectedValue === option}
                            onSelect={() => column.setFilterValue(selectedValue === option ? undefined : option)}
                        >
                            {option}
                        </DropdownMenuCheckboxItem>
                    ))}
                </ScrollArea>
            </DropdownMenuContent>
        </DropdownMenu>
    </div>
  )
}

export function InventarioPageComponent({ categoryFilter, pageTitle, pageDescription }: InventarioPageComponentProps) {
  const { products: inventario, refreshProducts } = useInventory();
  const [tableLoading, setTableLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [itemToDelete, setItemToDelete] = useState<(InventarioEquipoData & { id: string }) | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'view' | 'edit' | 'add'>('add');
  const [selectedItem, setSelectedItem] = useState<(InventarioEquipoData & { id: string; dispositivosAdicionales: any[] }) | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importFileName, setImportFileName] = useState("");

  const [maintenanceHistory, setMaintenanceHistory] = useState<ActaData[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  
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
  });
  const [isAddFormVisible, setIsAddFormVisible] = useState(false);

  const { toast } = useToast();
  const router = useRouter();

  const [isActaFormOpen, setIsActaFormOpen] = useState(false);
  const [actaInitialData, setActaInitialData] = useState<Partial<ActaData> | null>(null);
  const [isSavingActa, setIsSavingActa] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);


  useEffect(() => {
    if (inventario) {
        setTableLoading(false);
    }
  }, [inventario]);

  const uniqueAreas = useMemo(() => ['Todos', ...Array.from(new Set(inventario.map(item => item.area).filter(Boolean))).sort()], [inventario]);
  const uniqueUbicaciones = useMemo(() => ['Todos', ...Array.from(new Set(inventario.map(item => item.ubicacion).filter(Boolean))).sort()], [inventario]);
  const uniqueTipos = useMemo(() => ['Todos', ...Array.from(new Set(inventario.map(item => item.tipo).filter(Boolean))).sort()], [inventario]);
  const uniqueMarcas = useMemo(() => ['Todos', ...Array.from(new Set(inventario.map(item => item.marca).filter(Boolean))).sort()], [inventario]);
  const uniqueRegionales = useMemo(() => ['Todos', ...Array.from(new Set(inventario.map(item => item.regional).filter(Boolean))).sort()], [inventario]);
  const uniqueEstados = useMemo(() => ['Todos', ...Array.from(new Set(inventario.map(item => item.estado).filter(Boolean))).sort()], [inventario]);

  const filteredInventario = useMemo(() => {
    return inventario.filter(item => {
        const categoryMatch = !categoryFilter || item.category === categoryFilter;
        return categoryMatch;
    });
  }, [inventario, categoryFilter]);

  const handleOpenActaForm = (item: InventarioEquipoData & { id: string }) => {
    setActaInitialData({
      nombreUsuario: item.usuarioAsignado,
      cedula: item.cedula,
      cargo: item.cargo,
      sede: item.ubicacion,
      regional: item.regional,
      equipos: [{
        tipo: item.tipo || '',
        marca: item.marca || '',
        modelo: item.modelo || '',
        serial: item.serial || '',
        placa: item.placa || '',
      }]
    });
    setIsActaFormOpen(true);
  };

  const handleSaveActa = async (data: ActaData, status: 'Borrador' | 'Finalizado') => {
    setIsSavingActa(true);
    const result = await saveActa({ ...data, status });
    setIsSavingActa(false);
    if (result.id) {
        toast({
            title: `Acta ${status === 'Borrador' ? 'Guardada' : 'Finalizada'}`,
            description: `El acta ${result.consecutivoPlaceholder} ha sido creada.`
        });
        setIsActaFormOpen(false);
        if (status === 'Finalizado') {
            router.push(`/actas/${result.id}`);
        }
    } else {
        toast({ title: "Error", description: result.error || "No se pudo guardar el acta.", variant: "destructive" });
    }
  };
  
  const columns: ColumnDef<InventarioEquipoData & { id: string }>[] = useMemo(() => [
    { id: 'select', header: ({ table }) => <Checkbox checked={table.getIsAllPageRowsSelected()} onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)} aria-label="Select all" />, cell: ({ row }) => <Checkbox checked={row.getIsSelected()} onCheckedChange={(value) => row.toggleSelected(!!value)} aria-label="Select row" />, enableSorting: false, enableHiding: false },
    { accessorKey: 'usuarioAsignado', header: ({ column }) => <DataTableColumnHeader column={column} title="Usuario" /> },
    { accessorKey: 'nombreEquipo', header: ({ column }) => <DataTableColumnHeader column={column} title="Nombre Equipo" />, cell: ({ row }) => <button onClick={() => handleOpenModal(row.original, 'view')} className="hover:underline text-primary">{row.original.nombreEquipo}</button> },
    { accessorKey: 'cedula', header: ({ column }) => <DataTableColumnHeader column={column} title="Cédula" /> },
    { accessorKey: 'tipo', header: ({ column }) => <DataTableColumnHeaderFilter column={column} title="Tipo" options={uniqueTipos} /> },
    { accessorKey: 'marca', header: ({ column }) => <DataTableColumnHeaderFilter column={column} title="Marca" options={uniqueMarcas} /> },
    { accessorKey: 'modelo', header: ({ column }) => <DataTableColumnHeader column={column} title="Modelo" /> },
    { accessorKey: 'placa', header: ({ column }) => <DataTableColumnHeader column={column} title="Placa" /> },
    { accessorKey: 'serial', header: ({ column }) => <DataTableColumnHeader column={column} title="Serial" /> },
    { accessorKey: 'estado', header: ({ column }) => <DataTableColumnHeaderFilter column={column} title="Estado" options={uniqueEstados} /> },
    { accessorKey: 'regional', header: ({ column }) => <DataTableColumnHeaderFilter column={column} title="Regional" options={uniqueRegionales} /> },
    { accessorKey: 'area', header: ({ column }) => <DataTableColumnHeaderFilter column={column} title="Área" options={uniqueAreas} /> },
    { accessorKey: 'ubicacion', header: ({ column }) => <DataTableColumnHeaderFilter column={column} title="Ubicación" options={uniqueUbicaciones} /> },
    { id: 'actions', enableHiding: false, cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><span className="sr-only">Abrir menú</span><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => handleOpenModal(row.original, 'edit')}><Pencil className="mr-2 h-4 w-4" /> Editar</DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleOpenActaForm(row.original)}><Wrench className="mr-2 h-4 w-4"/> Crear Acta de Mant.</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setItemToDelete(row.original)} className="text-destructive focus:text-destructive"><Trash2 className="mr-2 h-4 w-4" /> Eliminar</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ], [uniqueTipos, uniqueEstados, uniqueRegionales, uniqueMarcas, uniqueAreas, uniqueUbicaciones]);

  const table = useReactTable({
    data: filteredInventario,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: setColumnVisibility,
    state: { sorting, columnFilters, rowSelection, columnVisibility, globalFilter: searchTerm },
    globalFilterFn: 'includesString',
    onGlobalFilterChange: setSearchTerm,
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

  const handleOpenModal = async (item: (InventarioEquipoData & { id: string }) | null, mode: 'view' | 'edit' | 'add') => {
    const itemWithExtras = item ? { ...item, dispositivosAdicionales: item.dispositivosAdicionales || [] } : null;
    setSelectedItem(itemWithExtras);
    setModalMode(mode);
    setMaintenanceHistory([]);
    
    if (item && item.serial) {
      setLoadingHistory(true);
      const history = await findActas(item.serial);
      setMaintenanceHistory(history as ActaData[]);
      setLoadingHistory(false);
    }
    
    setIsModalOpen(true);
  };

  const handleFormSuccess = () => {
    setIsAddFormVisible(false);
    setIsModalOpen(false);
    refreshProducts();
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

    const dataToExport = inventario.map(item => {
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
    
    return (
        <div className="h-full flex flex-col space-y-4">
            <PageHeader 
                title={pageTitle || "Inventario General de Equipos"}
                description={pageDescription || "Visualiza, gestiona y exporta todos los activos de TI de la organización."}
            >
                <div className="flex items-center gap-2">
                    {selectedCount > 0 && (
                        <Button variant="destructive" size="sm" onClick={() => setItemToDelete({ id: 'multiple' } as any)}><Trash2 className="mr-2 h-4 w-4"/>Eliminar ({selectedCount})</Button>
                    )}
                    <Button onClick={() => setIsAddFormVisible(true)} size="sm"><PlusCircle className="mr-2 h-4 w-4" /> Nuevo Equipo</Button>
                    <Button variant="outline" onClick={handleImportClick} size="sm"><FileUp className="mr-2 h-4 w-4" /> Importar</Button>
                    <Button variant="outline" onClick={handleExport} size="sm"><FileDown className="mr-2 h-4 w-4" /> Exportar</Button>
                    <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".csv" />
                </div>
            </PageHeader>
            
            {isAddFormVisible && (
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>Añadir Nuevo Equipo al Inventario</CardTitle>
                        <Button variant="ghost" size="icon" onClick={() => setIsAddFormVisible(false)}>
                            <X className="h-4 w-4" />
                        </Button>
                    </CardHeader>
                    <CardContent>
                         <InventarioForm
                            onSuccess={handleFormSuccess}
                            readOnly={false}
                        />
                    </CardContent>
                </Card>
            )}
                 
            <Tabs defaultValue="inventory" className="flex-grow flex flex-col">
                <TabsList>
                    <TabsTrigger value="inventory">Inventario de Equipos</TabsTrigger>
                    <TabsTrigger value="schedule">Cronograma de Mantenimiento</TabsTrigger>
                </TabsList>
                <TabsContent value="inventory" className="flex-grow flex flex-col pt-4">
                     <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                        <div className={cn("transition-all duration-300", selectedItem ? "lg:col-span-3" : "lg:col-span-4")}>
                            <Card className="flex-grow flex flex-col">
                                <CardHeader className="p-4 border-b">
                                    <div className="flex flex-col md:flex-row gap-2 justify-between">
                                        <div className="flex gap-2">
                                          <div className="relative flex-grow md:max-w-xs"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input placeholder="Buscar..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-8" /></div>
                                          <Button size="icon" variant="outline" onClick={() => setIsScannerOpen(true)}><Barcode className="h-5 w-5" /></Button>
                                        </div>
                                        <div className="grid grid-cols-2 sm:flex gap-2">
                                            <DataTableViewOptions table={table} />
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="p-0 flex-grow flex flex-col">
                                    <ScrollArea className="h-full">
                                        <Table>
                                            <TableHeader className="sticky top-0 bg-background z-10">
                                                {table.getHeaderGroups().map(headerGroup => (
                                                    <TableRow key={headerGroup.id}>
                                                        {headerGroup.headers.map(header => (
                                                            <TableHead key={header.id}>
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
                                                            <TableCell colSpan={columns.length}><div className="h-5 bg-gray-200 rounded animate-pulse"></div></TableCell>
                                                        </TableRow>
                                                    ))
                                                ) : table.getRowModel().rows.length > 0 ? (
                                                    table.getRowModel().rows.map(row => (
                                                        <TableRow key={row.id} data-state={row.getIsSelected() && "selected"} onClick={() => handleOpenModal(row.original, 'view')}>
                                                            {row.getVisibleCells().map(cell => (
                                                                <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                                                            ))}
                                                        </TableRow>
                                                    ))
                                                ) : (
                                                    <TableRow>
                                                        <TableCell colSpan={columns.length} className="h-24 text-center">No se encontraron equipos.</TableCell>
                                                    </TableRow>
                                                )}
                                            </TableBody>
                                        </Table>
                                    </ScrollArea>
                                </CardContent>
                                <CardFooter className="flex items-center justify-between border-t p-2">
                                    <div className="text-xs text-muted-foreground">{table.getFilteredSelectedRowModel().rows.length} de {table.getFilteredRowModel().rows.length} fila(s) seleccionadas.</div>
                                    <div className="flex items-center space-x-2">
                                        <Select value={`${table.getState().pagination.pageSize}`} onValueChange={(value) => { table.setPageSize(Number(value)) }}>
                                            <SelectTrigger className="h-8 w-[70px]"><SelectValue placeholder={table.getState().pagination.pageSize} /></SelectTrigger>
                                            <SelectContent side="top">{[10, 25, 50, 100].map(pageSize => (<SelectItem key={pageSize} value={`${pageSize}`}>{pageSize}</SelectItem>))}</SelectContent>
                                        </Select>
                                        <p className="text-xs">Página {table.getState().pagination.pageIndex + 1} de {table.getPageCount()}</p>
                                        <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>Anterior</Button>
                                        <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>Siguiente</Button>
                                    </div>
                                </CardFooter>
                            </Card>
                        </div>
                        {selectedItem && (
                            <div className={cn("lg:col-span-1 transition-all duration-300", selectedItem ? "opacity-100" : "opacity-0 hidden")}>
                                <Card className="relative">
                                    <Button variant="ghost" size="icon" className="absolute top-2 right-2 h-7 w-7" onClick={() => setSelectedItem(null)}><X className="h-4 w-4"/></Button>
                                    <CardContent className="p-4 pt-10">
                                         <ViewModeDisplay item={selectedItem} onModeChange={(mode) => handleOpenModal(selectedItem, mode)} />
                                    </CardContent>
                                </Card>
                            </div>
                        )}
                    </div>
                </TabsContent>
                <TabsContent value="schedule">
                    <MaintenanceScheduler />
                </TabsContent>
            </Tabs>

            <Dialog open={isModalOpen && modalMode !== 'view'} onOpenChange={setIsModalOpen}>
              <DialogContent className="max-w-4xl">
                  <DialogHeader>
                      <DialogTitle>{modalMode === 'add' ? 'Nuevo Equipo' : 'Editar Equipo'}</DialogTitle>
                  </DialogHeader>
                  <InventarioForm
                      initialData={selectedItem || undefined}
                      onSuccess={handleFormSuccess}
                      readOnly={false}
                      onModeChange={setModalMode}
                  />
              </DialogContent>
            </Dialog>

            <Dialog open={isActaFormOpen} onOpenChange={setIsActaFormOpen}>
                <DialogContent className="max-w-5xl">
                    <DialogHeader>
                        <DialogTitle>Nueva Acta de Mantenimiento</DialogTitle>
                        <DialogDescription>
                            Completando el acta para el equipo seleccionado.
                        </DialogDescription>
                    </DialogHeader>
                    <ActaForm
                        initialData={actaInitialData || undefined}
                        onSaveDraft={handleSaveActa}
                        onFinalize={handleSaveActa}
                        isLoading={isSavingActa}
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
                    <DialogHeader><DialogTitle>Escanear Código de Barras</DialogTitle></DialogHeader>
                    <BarcodeScanner onScan={(code) => console.log('Scanned code:', code)} />
                </DialogContent>
            </Dialog>
        </div>
    );
}

    