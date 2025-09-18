
"use client";

import React, { useEffect, useState, useMemo, useRef } from 'react';
import { getInventarioEquipos, importInventarioEquipos } from '@/lib/actions';
import type { InventarioEquipoData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { PlusCircle, Search, Pencil, Trash2, Upload, Download } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { DeleteInventarioButton } from '@/components/delete-inventario-button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from "@/hooks/use-toast";
import { saveAs } from 'file-saver';
import Papa from 'papaparse';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";

export default function InventarioPage() {
    const [equipos, setEquipos] = useState<(InventarioEquipoData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();
  
    const [isImporting, setIsImporting] = useState(false);
    const [importProgress, setImportProgress] = useState(0);
    const [importFileName, setImportFileName] = useState("");

    const fetchEquipos = async () => {
        setLoading(true);
        const data = await getInventarioEquipos();
        setEquipos(data);
        setLoading(false);
    };

    useEffect(() => {
        fetchEquipos();
    }, []);
    
    const filteredEquipos = useMemo(() => {
        if (!searchTerm) {
            return equipos;
        }
        const lowercasedFilter = searchTerm.toLowerCase();
        return equipos.filter(equipo =>
            Object.values(equipo).some(value =>
                String(value).toLowerCase().includes(lowercasedFilter)
            )
        );
    }, [searchTerm, equipos]);

    const handleExport = () => {
      const headers = Object.keys(InventarioEquipoSchema.shape);
      const csvRows = equipos.map(equipo => {
        return headers.map(header => {
          let value = (equipo as any)[header];
          if (value instanceof Date) {
            value = format(value, 'yyyy-MM-dd');
          }
          if (typeof value === 'object' && value !== null) {
            value = JSON.stringify(value);
          }
          if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value;
        }).join(',');
      });
  
      const bom = '\uFEFF';
      const csvString = bom + [headers.join(','), ...csvRows].join('\n');
      const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
      saveAs(blob, "inventario_equipos.csv");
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
            console.error("CSV parsing errors:", results.errors);
            toast({
              title: "Error de Importación",
              description: `Error al leer el archivo CSV: ${results.errors[0].message}`,
              variant: "destructive",
            });
            setIsImporting(false);
            return;
          }
  
          try {
            setImportProgress(25);
            
            const result = await importInventarioEquipos(results.data);
            setImportProgress(100);
  
            if (result.success) {
              const { importCount = 0, updateCount = 0 } = result;
              let description = '';
              if (importCount > 0 && updateCount > 0) {
                description = `${importCount} equipos nuevos importados y ${updateCount} equipos actualizados.`;
              } else if (importCount > 0) {
                description = `${importCount} equipos nuevos han sido importados exitosamente.`;
              } else if (updateCount > 0) {
                description = `${updateCount} equipos existentes han sido actualizados.`;
              } else {
                description = 'No se realizaron cambios.';
              }
  
              toast({
                title: "Importación Completa",
                description,
              });
              await fetchEquipos(); // Refresh list
            } else {
              throw new Error(result.error || "Error desconocido durante la importación en el servidor.");
            }
          } catch (error: any) {
            toast({
              title: "Error de Importación",
              description: error.message || "No se pudo procesar el archivo.",
              variant: "destructive",
            });
          } finally {
            setTimeout(() => setIsImporting(false), 1000);
          }
        },
        error: (error: Error) => {
          console.error("PapaParse error:", error);
          toast({ title: "Error al leer el archivo", description: error.message, variant: "destructive" });
          setIsImporting(false);
        }
      });
  
      if (event.target) event.target.value = '';
    };

    const renderSkeleton = () => (
        [...Array(5)].map((_, i) => (
            <TableRow key={i}>
                {[...Array(7)].map((_, j) => (
                    <TableCell key={j}><Skeleton className="h-5 w-full" /></TableCell>
                ))}
            </TableRow>
        ))
    );

    return (
      <>
        <div className="w-full space-y-6">
            <header className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold">Inventario de Equipos</h1>
                    <p className="text-muted-foreground">Consulta, añade y gestiona los activos tecnológicos de la organización.</p>
                </div>
                 <div className="flex items-center gap-2">
                    <Button asChild>
                        <Link href="/inventario/new">
                            <PlusCircle className="mr-2 h-4 w-4" /> Añadir Equipo
                        </Link>
                    </Button>
                    <Button variant="outline" onClick={handleImportClick}>
                      <Upload className="mr-2 h-4 w-4" /> Importar
                    </Button>
                    <Button variant="outline" onClick={handleExport}>
                      <Download className="mr-2 h-4 w-4" /> Exportar
                    </Button>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      className="hidden"
                      accept=".csv"
                    />
                </div>
            </header>
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle>Listado de Activos</CardTitle>
                            <CardDescription>Actualmente hay {equipos.length} equipos registrados.</CardDescription>
                        </div>
                        <div className="relative w-full max-w-sm">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                type="search"
                                placeholder="Buscar en todo el inventario..."
                                className="pl-8"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Nombre Equipo</TableHead>
                                <TableHead>Serial</TableHead>
                                <TableHead>Responsable</TableHead>
                                <TableHead>Ubicación</TableHead>
                                <TableHead>Fecha de Compra</TableHead>
                                <TableHead>Estado</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? renderSkeleton() : filteredEquipos.length > 0 ? filteredEquipos.map((equipo) => (
                                <TableRow key={equipo.id}>
                                    <TableCell className="font-medium">{equipo.nombreEquipo || 'N/A'}</TableCell>
                                    <TableCell>{equipo.serial_no}</TableCell>
                                    <TableCell>{equipo.usuario || 'N/A'}</TableCell>
                                    <TableCell>{equipo.localizacion || 'N/A'}</TableCell>
                                    <TableCell>{equipo.fechaCompra ? format(new Date(equipo.fechaCompra), 'dd/MM/yyyy') : 'N/A'}</TableCell>
                                    <TableCell>{equipo.estado || 'N/A'}</TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <Button variant="outline" size="icon" asChild>
                                                <Link href={`/inventario/${equipo.id}/edit`}>
                                                    <Pencil className="h-4 w-4" />
                                                </Link>
                                            </Button>
                                            <DeleteInventarioButton equipoId={equipo.id} equipoName={equipo.nombreEquipo || 'Equipo sin nombre'} />
                                        </div>
                                    </TableCell>
                                </TableRow>
                            )) : (
                                <TableRow>
                                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                                        No se encontraron equipos.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
        <Dialog open={isImporting} onOpenChange={setIsImporting}>
            <DialogContent onInteractOutside={(e) => e.preventDefault()} hideCloseButton={true}>
                <DialogHeader>
                    <DialogTitle>Importando Inventario</DialogTitle>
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

    