
"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { getInventarioEquipos, deleteInventarioEquipo, importInventarioEquipos } from '@/lib/actions';
import type { InventarioEquipoData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MoreHorizontal, PlusCircle, User, FileDown, FileUp, Pencil, Trash2, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useToast } from "@/hooks/use-toast";
import { format } from 'date-fns';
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import Papa from 'papaparse';
import { saveAs } from 'file-saver';
import { InventarioForm } from '@/components/inventario-form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { regions } from '@/lib/regional-data';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Search } from 'lucide-react';


const statusColors: Record<string, string> = {
  'Activo': 'bg-green-100 text-green-800',
  'En reparación': 'bg-yellow-100 text-yellow-800',
  'En bodega': 'bg-blue-100 text-blue-800',
  'Baja': 'bg-red-100 text-red-800',
};

function InventarioPageComponent() {
  const [inventario, setInventario] = useState<(InventarioEquipoData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRegional, setSelectedRegional] = useState('Todos');
  const [itemToDelete, setItemToDelete] = useState<(InventarioEquipoData & { id: string }) | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<(InventarioEquipoData & { id: string }) | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importFileName, setImportFileName] = useState("");

  const { toast } = useToast();

  const fetchInventario = async () => {
    setLoading(true);
    const data = await getInventarioEquipos();
    setInventario(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchInventario();
  }, []);

  const filteredInventario = useMemo(() => {
    return inventario.filter(item => {
        const regionalMatch = selectedRegional === 'Todos' || item.regional === selectedRegional;
        const searchMatch = searchTerm === '' ||
            item.usuarioAsignado?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.serial?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.nombreEquipo?.toLowerCase().includes(searchTerm.toLowerCase());
        return regionalMatch && searchMatch;
    });
  }, [inventario, searchTerm, selectedRegional]);

  const handleDelete = async () => {
    if (!itemToDelete) return;
    setIsDeleting(true);
    const result = await deleteInventarioEquipo(itemToDelete.id!);
    if (result.success) {
      toast({ title: "Éxito", description: "El equipo ha sido eliminado del inventario." });
      await fetchInventario();
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
    setIsDeleting(false);
    setItemToDelete(null);
  };
  
  const handleOpenModal = (item: (InventarioEquipoData & { id: string }) | null = null) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleFormSuccess = async () => {
    setIsModalOpen(false);
    await fetchInventario();
  };

  const handleExport = () => {
    const dataToExport = inventario.map(({ id, createdAt, ...rest }) => ({
        ...rest,
        fechaCompra: rest.fechaCompra ? format(new Date(rest.fechaCompra), 'yyyy-MM-dd') : '',
        fechaGarantia: rest.fechaGarantia ? format(new Date(rest.fechaGarantia), 'yyyy-MM-dd') : '',
        dispositivosAdicionales: JSON.stringify(rest.dispositivosAdicionales)
    }));
    const csvData = Papa.unparse(dataToExport);
    const blob = new Blob([`\uFEFF${csvData}`], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, "inventario_ti.csv");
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
                toast({ title: "Error de Importación", description: `Error al leer CSV: ${results.errors[0].message}`, variant: "destructive" });
                setIsImporting(false);
                return;
            }

            try {
                setImportProgress(25); // Parsing complete
                const allData: InventarioEquipoData[] = results.data.map(row => {
                    const fechaCompra = row.fechaCompra ? new Date(row.fechaCompra) : undefined;
                    const fechaGarantia = row.fechaGarantia ? new Date(row.fechaGarantia) : undefined;
                    let dispositivos = [];
                    try {
                        if (row.dispositivosAdicionales && row.dispositivosAdicionales.trim()) {
                            dispositivos = JSON.parse(row.dispositivosAdicionales);
                        }
                    } catch(e) {
                        console.warn("Could not parse dispositivosAdicionales, treating as empty array. Value was:", row.dispositivosAdicionales);
                        dispositivos = [];
                    }
                    return {
                      ...row,
                      fechaCompra: fechaCompra && !isNaN(fechaCompra.getTime()) ? fechaCompra : undefined,
                      fechaGarantia: fechaGarantia && !isNaN(fechaGarantia.getTime()) ? fechaGarantia : undefined,
                      dispositivosAdicionales: Array.isArray(dispositivos) ? dispositivos : [],
                    }
                });

                const BATCH_SIZE = 100;
                let totalCreated = 0;
                let totalUpdated = 0;

                for (let i = 0; i < allData.length; i += BATCH_SIZE) {
                    const batch = allData.slice(i, i + BATCH_SIZE);
                    const result = await importInventarioEquipos(batch);
                    
                    if (!result.success) {
                        throw new Error(result.error || "Error desconocido durante la importación de un lote.");
                    }
                    
                    totalCreated += result.createdCount || 0;
                    totalUpdated += result.updatedCount || 0;

                    // Update progress: 50% for parsing, remaining 50% for uploading
                    const uploadProgress = ((i + batch.length) / allData.length) * 50;
                    setImportProgress(50 + uploadProgress);
                }

                setImportProgress(100);

                let description = '';
                if (totalCreated > 0 && totalUpdated > 0) {
                    description = `Se crearon ${totalCreated} nuevos registros y se actualizaron ${totalUpdated}.`;
                } else if (totalCreated > 0) {
                    description = `${totalCreated} nuevos registros fueron importados.`;
                } else if (totalUpdated > 0) {
                    description = `${totalUpdated} registros existentes fueron actualizados.`;
                } else {
                    description = 'No se realizaron cambios.';
                }
                toast({ title: "Importación Completa", description });
                await fetchInventario();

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

  return (
    <>
      <div className="w-full space-y-6">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">Inventario General de TI</h1>
            <p className="text-muted-foreground">Gestiona todos los activos tecnológicos de la organización.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={() => handleOpenModal(null)}>
              <PlusCircle className="mr-2 h-4 w-4" /> Agregar Equipo
            </Button>
             <Button variant="outline" onClick={handleImportClick}>
              <FileUp className="mr-2 h-4 w-4" /> Importar
            </Button>
            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".csv" />
            <Button variant="outline" onClick={handleExport}>
              <FileDown className="mr-2 h-4 w-4" /> Exportar
            </Button>
          </div>
        </header>

        <Card>
          <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <CardTitle>Listado de Equipos ({filteredInventario.length})</CardTitle>
              <CardDescription>Equipos registrados en el sistema.</CardDescription>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
              <div className="relative flex-grow">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Buscar por usuario, serial o equip..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-8 w-full sm:w-64" />
              </div>
              <Select value={selectedRegional} onValueChange={setSelectedRegional}>
                <SelectTrigger className="w-full sm:w-[200px]">
                  <SelectValue placeholder="Filtrar por regional..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Todos">Todas las Regionales</SelectItem>
                  {regions.filter(r => r.slug !== 'general').map(r => (
                    <SelectItem key={r.slug} value={r.name}>{r.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Usuario Asignado</TableHead>
                  <TableHead>Nombre del Equipo</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Serial</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Regional</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}><TableCell colSpan={7}><div className="h-5 bg-gray-200 rounded animate-pulse"></div></TableCell></TableRow>
                  ))
                ) : filteredInventario.length > 0 ? (
                  filteredInventario.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{item.usuarioAsignado}</TableCell>
                      <TableCell>{item.nombreEquipo}</TableCell>
                      <TableCell>{item.tipo}</TableCell>
                      <TableCell className="font-mono text-xs">{item.serial}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn(statusColors[item.estado || ''] || 'bg-gray-100')}>
                          {item.estado}
                        </Badge>
                      </TableCell>
                       <TableCell>{item.regional}</TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <span className="sr-only">Abrir menú</span>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleOpenModal(item)}>
                              <Pencil className="mr-2 h-4 w-4" /> Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setItemToDelete(item)} className="text-destructive focus:text-destructive">
                              <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center h-24 text-muted-foreground">
                      No hay equipos que coincidan con los filtros.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <AlertDialog open={!!itemToDelete} onOpenChange={(open) => !open && setItemToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás seguro de eliminar este registro?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. Se eliminará permanentemente el equipo <strong>{itemToDelete?.nombreEquipo} ({itemToDelete?.serial})</strong>.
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

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>{editingItem ? 'Editar Equipo' : 'Agregar Nuevo Equipo'}</DialogTitle>
            <DialogDescription>Completa la información del activo tecnológico.</DialogDescription>
          </DialogHeader>
          <div className="max-h-[80vh] overflow-y-auto p-1 pr-4">
            <InventarioForm
              initialData={editingItem || undefined}
              onSuccess={handleFormSuccess}
            />
          </div>
        </DialogContent>
      </Dialog>
      
       <Dialog open={isImporting} onOpenChange={setIsImporting}>
          <DialogContent onInteractOutside={(e) => e.preventDefault()} hideCloseButton={true}>
              <DialogHeader>
                  <DialogTitle>Importando Equipos</DialogTitle>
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
    </>
  );
}

export default InventarioPageComponent;
