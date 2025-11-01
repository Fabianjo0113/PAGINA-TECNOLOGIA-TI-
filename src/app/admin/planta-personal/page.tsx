
"use client";

import { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { getPlantaPersonal, deletePlantaPersonal, importPlantaPersonal, savePlantaPersonal } from '@/lib/actions';
import type { PlantaPersonalData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MoreHorizontal, PlusCircle, User, FileDown, FileUp, Pencil, Trash2, Loader2, Info } from 'lucide-react';
import Link from 'next/link';
import { useToast } from "@/hooks/use-toast";
import { format } from 'date-fns';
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import Papa from 'papaparse';
import { saveAs } from 'file-saver';
import { PersonalForm } from '@/components/personal-form';
import { type ColumnDef, type SortingState, type ColumnFiltersState, type VisibilityState, getCoreRowModel, getFilteredRowModel, getSortedRowModel, useReactTable, flexRender, getPaginationRowModel } from '@tanstack/react-table';
import { DataTableColumnHeader } from '@/components/data-table-column-header';
import { DataTableViewOptions } from '@/components/data-table-view-options';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';

export default function PlantaPersonalPage() {
  const [personal, setPersonal] = useState<(PlantaPersonalData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [itemToDelete, setItemToDelete] = useState<(PlantaPersonalData & { id: string }) | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  
  const [isImporting, setIsImporting] = useState(false);
  const [importFileName, setImportFileName] = useState("");
  const [importProgress, setImportProgress] = useState(0);
  const [isNewEmployeeModalOpen, setIsNewEmployeeModalOpen] = useState(false);
  const [isSavingNewEmployee, setIsSavingNewEmployee] = useState(false);

  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [globalFilter, setGlobalFilter] = useState('');

  const fetchPersonal = async () => {
    setLoading(true);
    const data = await getPlantaPersonal();
    setPersonal(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchPersonal();
  }, []);

  const handleDelete = async () => {
    if (!itemToDelete) return;
    setIsDeleting(true);
    const result = await deletePlantaPersonal(itemToDelete.id!);
    if (result.success) {
      toast({ title: "Éxito", description: "El registro ha sido eliminado." });
      await fetchPersonal();
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
    setIsDeleting(false);
    setItemToDelete(null);
  };

  const handleExport = () => {
    const headers = [
        "Identificacion",
        "Nombres",
        "Apellidos",
        "Tipo de Contrato Fijo",
        "Fecha Contrato",
        "Fecha Vencimiento",
        "Descripción Cargo",
        "Cargo",
        "Centro de Costo",
        "Nombre Centro Costo",
        "Correo",
    ];

    const csvRows = personal.map(p => {
        return [
            p.identificacion || '',
            p.nombres || '',
            p.apellidos || '',
            p.tipoContrato || '',
            p.fechaContrato ? format(new Date(p.fechaContrato), 'yyyy-MM-dd') : '',
            p.fechaVencimiento ? format(new Date(p.fechaVencimiento), 'yyyy-MM-dd') : '',
            p.descripcionCargo || '',
            p.cargo || '',
            p.centroCosto || '',
            p.nombreCentroCosto || '',
            p.correo || ''
        ].map(value => {
            const strValue = String(value);
            // Handle values with commas or quotes
            if (strValue.includes(',') || strValue.includes('"') || strValue.includes('\n')) {
                return `"${strValue.replace(/"/g, '""')}"`;
            }
            return strValue;
        }).join(',');
    });
    
    // Add BOM for UTF-8 compatibility with Excel
    const bom = '\uFEFF';
    const csvString = bom + [headers.join(','), ...csvRows].join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, "planta_personal_template.csv");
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
      complete: async (results) => {
        if (results.errors.length) {
          toast({ title: "Error de Importación", description: `Error al leer el archivo CSV: ${results.errors[0].message}`, variant: "destructive" });
          setIsImporting(false);
          return;
        }

        try {
          const dataToImport: PlantaPersonalData[] = results.data.map(row => ({
            identificacion: row.Identificacion || '',
            nombres: row.Nombres || '',
            apellidos: row.Apellidos || '',
            tipoContrato: row["Tipo de Contrato Fijo"] || '',
            fechaContrato: row["Fecha Contrato"] ? new Date(row["Fecha Contrato"]) : undefined,
            fechaVencimiento: row["Fecha Vencimiento"] ? new Date(row["Fecha Vencimiento"]) : undefined,
            descripcionCargo: row["Descripción Cargo"] || '',
            cargo: row.Cargo || '',
            centroCosto: row["Centro de Costo"] || '',
            nombreCentroCosto: row["Nombre Centro Costo"] || '',
            correo: row.Correo || '',
          }));
          
          setImportProgress(25); // Initial progress

          const BATCH_SIZE = 100;
          let createdCount = 0;
          let updatedCount = 0;

          for (let i = 0; i < dataToImport.length; i += BATCH_SIZE) {
            const batchData = dataToImport.slice(i, i + BATCH_SIZE);
            const result = await importPlantaPersonal(batchData);
            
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
            description = `${createdCount} nuevos registros fueron importados exitosamente.`;
          } else if (updatedCount > 0) {
            description = `${updatedCount} registros existentes fueron actualizados.`;
          } else {
            description = 'No se realizaron cambios. Los datos pueden estar ya actualizados.';
          }
          
          toast({
            title: "Importación Completa",
            description,
          });
          await fetchPersonal();

        } catch (error: any) {
          toast({ title: "Error de Importación", description: error.message || "No se pudo procesar el archivo.", variant: "destructive" });
        } finally {
          setTimeout(() => setIsImporting(false), 1000);
        }
      },
      error: (error: Error) => {
        toast({ title: "Error al leer el archivo", description: error.message, variant: "destructive" });
        setIsImporting(false);
      }
    });

    if (event.target) event.target.value = '';
  };
  
  const handleSaveNewEmployee = async (data: PlantaPersonalData) => {
    setIsSavingNewEmployee(true);
    const result = await savePlantaPersonal(data);
    if (result.id) {
        toast({ title: "Éxito", description: "Nuevo empleado guardado correctamente." });
        setIsNewEmployeeModalOpen(false);
        await fetchPersonal();
    } else {
        toast({ title: "Error", description: result.error || "No se pudo guardar el empleado.", variant: "destructive" });
    }
    setIsSavingNewEmployee(false);
  };
  
   const columns = useMemo<ColumnDef<PlantaPersonalData & { id: string }>[]>(() => [
    { accessorKey: 'identificacion', header: ({ column }) => <DataTableColumnHeader column={column} title="Identificación" />, cell: ({ row }) => <div className="font-medium">{row.getValue('identificacion')}</div> },
    { accessorKey: 'nombres', header: ({ column }) => <DataTableColumnHeader column={column} title="Nombres" />, cell: ({ row }) => <div>{row.getValue('nombres')}</div> },
    { accessorKey: 'apellidos', header: ({ column }) => <DataTableColumnHeader column={column} title="Apellidos" />, cell: ({ row }) => <div>{row.getValue('apellidos')}</div> },
    { accessorKey: 'cargo', header: ({ column }) => <DataTableColumnHeader column={column} title="Cargo" />, cell: ({ row }) => <div>{row.getValue('cargo')}</div> },
    { accessorKey: 'tipoContrato', header: ({ column }) => <DataTableColumnHeader column={column} title="Tipo Contrato" />, cell: ({ row }) => <div>{row.getValue('tipoContrato')}</div> },
    { accessorKey: 'fechaVencimiento', header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha Vencimiento" />, cell: ({ row }) => {
        const fecha = row.getValue('fechaVencimiento');
        return fecha ? format(new Date(fecha as string), "dd/MM/yyyy") : 'N/A';
      }
    },
    { id: 'actions', enableHiding: false, cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0"><span className="sr-only">Abrir menú</span><MoreHorizontal className="h-4 w-4" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild><Link href={`/admin/planta-personal/${row.original.id}/edit`}><Pencil className="mr-2 h-4 w-4" /> Editar</Link></DropdownMenuItem>
            <DropdownMenuItem onClick={() => setItemToDelete(row.original)}><Trash2 className="mr-2 h-4 w-4" /> Eliminar</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ], []);

  const table = useReactTable({
    data: personal,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onGlobalFilterChange: setGlobalFilter,
    state: { sorting, columnFilters, columnVisibility, globalFilter }
  });


  return (
    <>
    <div className="w-full space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
            <h1 className="text-2xl md:text-3xl font-bold">Planta de Personal</h1>
            <p className="text-muted-foreground">Gestiona la información de los empleados.</p>
        </div>
        <div className="flex items-center gap-2">
            <Dialog open={isNewEmployeeModalOpen} onOpenChange={setIsNewEmployeeModalOpen}>
                <DialogTrigger asChild>
                    <Button>
                        <PlusCircle className="mr-2 h-4 w-4" /> Nuevo Empleado
                    </Button>
                </DialogTrigger>
                <DialogContent className="max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>Crear Nuevo Empleado</DialogTitle>
                        <DialogDescription>Completa el formulario para agregar un nuevo registro a la planta de personal.</DialogDescription>
                    </DialogHeader>
                    <div className="max-h-[70vh] overflow-y-auto p-1">
                        <PersonalForm onSubmit={handleSaveNewEmployee} isLoading={isSavingNewEmployee} />
                    </div>
                </DialogContent>
            </Dialog>
            <Button variant="outline" onClick={handleImportClick}>
              <FileUp className="mr-2 h-4 w-4" /> Importar
            </Button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept=".csv"
            />
            <Button variant="outline" onClick={handleExport}>
                <FileDown className="mr-2 h-4 w-4" /> Exportar
            </Button>
        </div>
      </header>
      <Card>
        <CardHeader>
           <div className="flex items-center justify-between">
                <Input
                    placeholder="Buscar en toda la tabla..."
                    value={globalFilter ?? ''}
                    onChange={(event) => setGlobalFilter(String(event.target.value))}
                    className="max-w-sm"
                />
                <DataTableViewOptions table={table} />
            </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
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
                {loading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}><TableCell colSpan={columns.length}><div className="h-5 bg-gray-200 rounded animate-pulse"></div></TableCell></TableRow>
                    ))
                ) : table.getRowModel().rows.length ? (
                    table.getRowModel().rows.map((row) => (
                    <TableRow key={row.id} data-state={row.getIsSelected() && "selected"}>
                        {row.getVisibleCells().map(cell => (
                        <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                        ))}
                    </TableRow>
                    ))
                ) : (
                    <TableRow>
                    <TableCell colSpan={columns.length} className="text-center h-24 text-muted-foreground">
                        No se encontraron resultados.
                    </TableCell>
                    </TableRow>
                )}
                </TableBody>
            </Table>
          </div>
        </CardContent>
        <CardFooter className="flex items-center justify-between py-4">
             <div className="flex-1 text-sm text-muted-foreground">
                {table.getFilteredSelectedRowModel().rows.length} de{" "}
                {table.getFilteredRowModel().rows.length} fila(s) seleccionadas.
            </div>
            <div className="flex items-center space-x-2">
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
      
      <AlertDialog open={!!itemToDelete} onOpenChange={(open) => !open && setItemToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás seguro de eliminar este registro?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. Esto eliminará permanentemente a <strong>{itemToDelete?.nombres} {itemToDelete?.apellidos}</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={isDeleting} className="bg-destructive hover:bg-destructive/90">
              {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={isImporting}>
          <DialogContent onInteractOutside={(e) => e.preventDefault()} hideCloseButton={true}>
              <DialogHeader>
                  <DialogTitle>Importando Personal</DialogTitle>
                  <DialogDescription>
                      Cargando <span className="font-semibold text-primary">{importFileName}</span>... por favor espere.
                  </DialogDescription>
              </DialogHeader>
              <div className="space-y-2 py-4">
                  <Progress value={importProgress} className="w-full" />
                  <p className="text-sm text-muted-foreground text-center">{Math.round(importProgress)}%</p>
              </div>
          </DialogContent>
      </Dialog>
    </div>
    </>
  );
}
