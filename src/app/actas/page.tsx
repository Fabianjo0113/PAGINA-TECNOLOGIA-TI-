
"use client";

import { getActas, findActas, deleteAllActas } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card';
import { PlusCircle, Search, Loader2, Wrench, Eye, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect, useCallback, useMemo } from 'react';
import type { ActaData } from '@/lib/schema';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { type ColumnDef, type SortingState, getCoreRowModel, getSortedRowModel, getPaginationRowModel, useReactTable, flexRender } from '@tanstack/react-table';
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
import { useToast } from '@/hooks/use-toast';
import { format, addMonths, isPast, differenceInDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { DataTableColumnHeader } from '@/components/data-table-column-header';

type SearchResult = (ActaData & { id: string })[] | null;

export default function ActasListPage() {
  const [allActas, setAllActas] = useState<(ActaData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<SearchResult | undefined>(undefined);
  const { toast } = useToast();
  const [isDeletingAll, setIsDeletingAll] = useState(false);

  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');

  const fetchAllActas = useCallback(async () => {
    setLoading(true);
    const actas = await getActas();
    setAllActas(actas);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAllActas();
  }, [fetchAllActas]);

  const handleSearch = async () => {
      setIsSearching(true);
      setSearchResult(undefined);
      try {
          if (!searchTerm.trim()) {
              toast({ title: "Campo vacío", description: "Ingrese un serial, cédula o consecutivo.", variant: "destructive" });
              setIsSearching(false);
              return;
          }
          const results = await findActas(searchTerm);
          setSearchResult(results);
          if (!results || results.length === 0) {
              toast({ title: "No encontrado", description: "No se encontraron actas con ese criterio de búsqueda.", variant: "default" });
          }
      } catch (error) {
          console.error("Search error:", error);
          toast({ title: "Error", description: "Ocurrió un error durante la búsqueda.", variant: "destructive" });
      } finally {
          setIsSearching(false);
      }
  };

  const handleClear = () => {
    setSearchTerm('');
    setSearchResult(undefined);
  };
  
  const getStatus = (fechaCreacion?: Date | string) => {
    if (!fechaCreacion) return { text: 'N/A', variant: 'default' as const, date: 'N/A' };
    const fecha = new Date(fechaCreacion);
    const proximoMantenimiento = addMonths(fecha, 6);
    const hoy = new Date();
    const diasParaVencer = differenceInDays(proximoMantenimiento, hoy);
    const proximoMantenimientoStr = format(proximoMantenimiento, 'dd/MM/yyyy');

    if (isPast(proximoMantenimiento)) {
      return { text: 'VENCIDA', variant: 'destructive' as const, date: proximoMantenimientoStr };
    }
    if (diasParaVencer <= 30) {
      return { text: 'PRÓXIMA', variant: 'secondary' as const, date: proximoMantenimientoStr };
    }
    return { text: 'OK', variant: 'outline' as const, date: proximoMantenimientoStr };
  };

  const statusClassMap: Record<'destructive' | 'secondary' | 'outline' | 'default', string> = {
    destructive: 'bg-red-100 text-red-700',
    secondary: 'bg-yellow-100 text-yellow-700',
    outline: 'bg-green-100 text-green-700',
    default: '',
  };

  const handleDeleteAll = async () => {
    setIsDeletingAll(true);
    const result = await deleteAllActas();
    setIsDeletingAll(false);
    if (result.success) {
      toast({
        title: "Historial Limpiado",
        description: `Se han eliminado ${result.deletedCount} actas.`,
      });
      fetchAllActas();
    } else {
      toast({
        title: "Error",
        description: result.error || "No se pudo limpiar el historial.",
        variant: "destructive"
      });
    }
  };

  const displayedActas = useMemo(() => {
      return searchResult === undefined ? allActas : (searchResult || []);
  }, [allActas, searchResult]);

  const columns = useMemo<ColumnDef<ActaData & { id: string }>[]>(() => [
    { accessorKey: 'consecutivo', header: ({ column }) => <DataTableColumnHeader column={column} title="Consecutivo" /> },
    { accessorKey: 'fechaCreacion', header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha Creación" />, cell: ({ row }) => row.original.fechaCreacion ? format(new Date(row.original.fechaCreacion), 'dd/MM/yyyy HH:mm') : 'N/A' },
    { id: 'proximoMant', header: 'Próximo Mant.', cell: ({ row }) => {
        const status = getStatus(row.original.fechaCreacion);
        return <Badge className={cn("font-bold", statusClassMap[status.variant])}>{status.date} {status.text}</Badge>
    }},
    { accessorKey: 'nombreUsuario', header: ({ column }) => <DataTableColumnHeader column={column} title="Usuario" /> },
    { accessorKey: 'cedula', header: ({ column }) => <DataTableColumnHeader column={column} title="Cédula" /> },
    { accessorKey: 'sede', header: ({ column }) => <DataTableColumnHeader column={column} title="Sede" /> },
    { id: 'actions', cell: ({ row }) => (
        <Button size="sm" variant="outline" asChild>
            <Link href={`/actas/${row.original.id}`}><Eye className="mr-2 h-4 w-4"/>Ver</Link>
        </Button>
    )},
  ], []);

  const table = useReactTable({
    data: displayedActas,
    columns,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onGlobalFilterChange: setGlobalFilter,
    state: {
      sorting,
      globalFilter
    },
  });

  return (
    <div className="w-full space-y-6">
      <header className="bg-[#003366] text-white p-4 rounded-lg shadow-md flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-xl font-bold">Gestión de Actas de Mantenimiento</h1>
            <p className="text-sm text-gray-300">Sede Salud / Simulación</p>
          </div>
        </div>
        <Button asChild className="bg-red-600 hover:bg-red-700 text-white font-bold">
          <Link href="/crear-acta">
            <PlusCircle className="mr-2 h-4 w-4" /> Nueva Acta en Blanco
          </Link>
        </Button>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Búsqueda y Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-grow">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input 
                placeholder="Buscar por serial, cédula o consecutivo para reutilizar datos..." 
                value={searchTerm} 
                onChange={(e) => setSearchTerm(e.target.value)} 
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()} 
                className="pl-10 h-10"
              />
            </div>
            <Button onClick={handleSearch} disabled={isSearching} className="w-full sm:w-auto h-10 bg-blue-700 hover:bg-blue-800">
                {isSearching ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4"/>}
                Buscar en Actas
            </Button>
            <Button variant="outline" onClick={handleClear} className="w-full sm:w-auto h-10">Limpiar Búsqueda</Button>
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader className="flex flex-row justify-between items-center">
            <CardTitle>Historial Completo</CardTitle>
            {process.env.NODE_ENV === 'development' && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="sm">
                    <Trash2 className="mr-2 h-4 w-4"/> Limpiar Historial
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>¿Estás absolutamente seguro?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Esta acción no se puede deshacer. Se eliminarán permanentemente todas las actas de mantenimiento de la base de datos.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDeleteAll} disabled={isDeletingAll} className="bg-destructive hover:bg-destructive/90">
                      {isDeletingAll ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Sí, eliminar todo
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
        </CardHeader>
        <CardContent>
            {loading ? (
                 <div className="text-center p-8 text-muted-foreground flex items-center justify-center h-64">
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Cargando actas...
                </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                    <TableHeader>
                      {table.getHeaderGroups().map((headerGroup) => (
                        <TableRow key={headerGroup.id}>
                          {headerGroup.headers.map((header) => {
                            return (
                              <TableHead key={header.id} className="text-center">
                                {header.isPlaceholder
                                  ? null
                                  : flexRender(
                                      header.column.columnDef.header,
                                      header.getContext()
                                    )}
                              </TableHead>
                            )
                          })}
                        </TableRow>
                      ))}
                    </TableHeader>
                    <TableBody>
                        {table.getRowModel().rows?.length ? (
                          table.getRowModel().rows.map((row) => (
                            <TableRow
                              key={row.id}
                              data-state={row.getIsSelected() && "selected"}
                            >
                              {row.getVisibleCells().map((cell) => (
                                <TableCell key={cell.id} className="text-center">
                                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                </TableCell>
                              ))}
                            </TableRow>
                          ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={columns.length} className="h-24 text-center">No se encontraron actas que coincidan con el filtro.</TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
              </div>
            )}
        </CardContent>
      </Card>
    </div>
  );
}

    