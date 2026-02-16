"use client";
import { getActas, updateActa } from '@/lib/actions/actas';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Eye, FilePlus, Search, Info, MoreHorizontal, Pencil, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, useMemo, useCallback } from 'react';
import { type ActaData } from '@/lib/schema';
import ActasHistorialLoading from './loading';
import { type ColumnDef, type SortingState, type ColumnFiltersState, type VisibilityState, getCoreRowModel, getFilteredRowModel, getSortedRowModel, useReactTable, flexRender } from '@tanstack/react-table';
import { Input } from '@/components/ui/input';
import { DataTableViewOptions } from '@/components/data-table-view-options';
import { DataTableColumnHeader } from '@/components/data-table-column-header';
import { PageHeader } from '@/components/page-header';
import { ActaPreview } from '@/components/acta-preview';
import { ScrollArea } from '@/components/ui/scroll-area';
import DynamicActaPreviewLoader from '@/components/dynamic-mantenimiento-preview-loader';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from "@/hooks/use-toast";
import { ActaForm } from '@/components/acta-form';
import { AppShell } from '@/components/app-shell';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  DialogTrigger,
} from "@/components/ui/dialog";

function HistorialActasPageComponent() {
  const [actas, setActas] = useState<(ActaData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const { userProfile } = useAuth();
  const [selectedActa, setSelectedActa] = useState<(ActaData & { id: string }) | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  
  const [editingActa, setEditingActa] = useState<(ActaData & { id: string }) | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [globalFilter, setGlobalFilter] = useState('');

  const fetchActas = useCallback(async () => {
    if (!userProfile) return;
    setLoading(true);
    
    const userNameToFilter = userProfile.role?.includes('admin') ? null : userProfile.displayName;
    const data = await getActas(userNameToFilter);
    
    setActas(data);
    setLoading(false);
  }, [userProfile]);

  useEffect(() => {
    fetchActas();
  }, [fetchActas]);
  
  const handleRowClick = (acta: ActaData & { id: string }) => {
    setSelectedActa(acta);
    setIsPreviewOpen(true);
  };
  
  const handleEditClick = (e: React.MouseEvent, acta: ActaData & { id: string }) => {
    e.stopPropagation(); // Prevent the row's onClick from firing
    setEditingActa(acta);
    setIsEditModalOpen(true);
  };
  
  const handleUpdateActa = async (data: ActaData, status: 'Borrador' | 'Finalizado') => {
      if (!editingActa) return;
      setIsSaving(true);
      const dataToSave = { ...data, status };
      const result = await updateActa(editingActa.id, dataToSave);
      setIsSaving(false);
      
      if(result.success) {
          toast({ title: "Borrador Actualizado", description: "Los cambios en el acta han sido guardados."});
          setIsEditModalOpen(false);
          setEditingActa(null);
          fetchActas(); // Refresh data
      } else {
          toast({ title: "Error", description: result.error || "No se pudo actualizar el acta.", variant: "destructive" });
      }
  }

  const columns = useMemo<ColumnDef<ActaData & { id: string }>[]>(() => [
    { accessorKey: 'consecutivo', header: ({ column }) => <DataTableColumnHeader column={column} title="Consecutivo" />, cell: ({ row }) => <div className="font-medium">{row.getValue('consecutivo') || 'N/A'}</div> },
    { accessorKey: 'fechaCreacion', header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha Creación" />, cell: ({ row }) => {
        const fecha = row.getValue('fechaCreacion') as string;
        return fecha ? format(new Date(fecha), 'dd/MM/yyyy HH:mm') : 'N/A';
      }
    },
    { accessorKey: 'nombreUsuario', header: ({ column }) => <DataTableColumnHeader column={column} title="Usuario" />, cell: ({ row }) => <div>{row.getValue('nombreUsuario') || 'N/A'}</div> },
    { accessorKey: 'cedula', header: ({ column }) => <DataTableColumnHeader column={column} title="Cédula" />, cell: ({ row }) => <div>{row.getValue('cedula') || 'N/A'}</div> },
    { accessorKey: 'sede', header: ({ column }) => <DataTableColumnHeader column={column} title="Sede" />, cell: ({ row }) => <div>{row.getValue('sede') || 'N/A'}</div> },
    { accessorKey: 'status', header: 'Estado', cell: ({ row }) => <div className="font-medium">{row.getValue('status')}</div> },
    {
      id: 'actions',
      enableHiding: false,
      cell: ({ row }) => (
        <div className="text-right">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0" onClick={(e) => e.stopPropagation()}>
                <span className="sr-only">Abrir menú</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
              <DropdownMenuItem onClick={() => handleRowClick(row.original)}>
                <Eye className="mr-2 h-4 w-4" /> Ver Vista Previa
              </DropdownMenuItem>
              {row.original.status === 'Borrador' && (
                  <DropdownMenuItem onClick={(e) => handleEditClick(e, row.original)}>
                      <Pencil className="mr-2 h-4 w-4" /> Editar
                  </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ], []);

  const table = useReactTable({
    data: actas,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onGlobalFilterChange: setGlobalFilter,
    state: { sorting, columnFilters, columnVisibility, globalFilter }
  });

  if (loading) {
    return <ActasHistorialLoading />;
  }

  return (
    <div className="w-full space-y-6">
       <PageHeader 
        title="Historial de Actas de Mantenimiento"
        description="Esta tabla muestra todas las actas de mantenimiento preventivo que han sido guardadas, tanto borradores como finalizadas."
       >
        <div className="flex items-center gap-2">
            <Button asChild variant="outline">
                <Link href="/actas/consultar">
                <Search className="mr-2 h-4 w-4" /> Búsqueda Avanzada
                </Link>
            </Button>
            <Button asChild className="bg-[#2a2a2a] text-white hover:bg-gray-700">
                <Link href="/crear-acta">
                <FilePlus className="mr-2 h-4 w-4" /> Nueva Acta
                </Link>
            </Button>
        </div>
       </PageHeader>
        

      <Card>
        <CardHeader>
           <div className="flex items-center justify-between">
                <Input
                    placeholder="Filtrar registros..."
                    value={globalFilter ?? ''}
                    onChange={(event) => setGlobalFilter(String(event.target.value))}
                    className="max-w-sm"
                />
                <DataTableViewOptions table={table} />
            </div>
        </CardHeader>
        <CardContent>
             <div className="table-responsive">
                <Table>
                    <TableHeader>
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
                    {table.getRowModel().rows?.length ? (
                        table.getRowModel().rows.map((row) => (
                        <TableRow 
                            key={row.id} 
                            data-state={row.getIsSelected() && "selected"}
                            onClick={() => handleRowClick(row.original)}
                            className="cursor-pointer"
                        >
                            {row.getVisibleCells().map(cell => (
                            <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                            ))}
                        </TableRow>
                        ))
                    ) : (
                        <TableRow>
                        <TableCell colSpan={columns.length} className="h-24 text-center">
                            No se encontraron resultados.
                        </TableCell>
                        </TableRow>
                    )}
                    </TableBody>
                </Table>
            </div>
        </CardContent>
         <CardFooter className="flex items-center justify-end space-x-2 py-4">
            <div className="flex-1 text-sm text-muted-foreground">
                {table.getFilteredSelectedRowModel().rows.length} de{" "}
                {table.getFilteredRowModel().rows.length} fila(s) seleccionadas.
            </div>
            <div className="space-x-2">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => table.previousPage()}
                    disabled={!table.getCanPreviousPage()}
                >
                    Anterior
                </Button>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => table.nextPage()}
                    disabled={!table.getCanNextPage()}
                >
                    Siguiente
                </Button>
            </div>
        </CardFooter>
      </Card>
      
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh] flex flex-col">
          <DialogHeader className="flex-row items-center justify-between">
            <div className="space-y-1.5">
                <DialogTitle>Vista Previa del Acta: {selectedActa?.consecutivo}</DialogTitle>
                <DialogDescription>Visualización del acta de mantenimiento para imprimir o revisar.</DialogDescription>
            </div>
            {selectedActa && <DynamicActaPreviewLoader acta={selectedActa} />}
          </DialogHeader>
          <div className="flex-grow overflow-hidden">
            <ScrollArea className="h-full">
              {selectedActa ? (
                <ActaPreview acta={selectedActa} />
              ) : (
                <div className="flex justify-center items-center h-full">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </div>
              )}
            </ScrollArea>
          </div>
          <DialogFooter>
             <DialogClose asChild>
                <Button type="button" variant="secondary">Cerrar</Button>
             </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-5xl">
            <DialogHeader>
                <DialogTitle>Editando Borrador: {editingActa?.consecutivo}</DialogTitle>
                <DialogDescription>Modifica la información y guarda los cambios.</DialogDescription>
            </DialogHeader>
            {editingActa && (
                 <ActaForm 
                    initialData={editingActa}
                    onSaveDraft={handleUpdateActa}
                    onFinalize={handleUpdateActa}
                    isLoading={isSaving}
                    userNameForSignature={userProfile?.displayName}
                    actaId={editingActa.id}
                 />
            )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function HistorialActasPage() {
    return (
        <AppShell>
            <HistorialActasPageComponent />
        </AppShell>
    );
}
    

    
