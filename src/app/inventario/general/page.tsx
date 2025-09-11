

"use client";

import { getInventarioEquipos, importInventarioEquipos, deleteAllInventario } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format, parse } from 'date-fns';
import { Download, Search, PlusCircle, Upload, Eye, Wrench, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import Link from 'next/link';
import { useEffect, useState, useMemo, useRef } from 'react';
import type { InventarioEquipoData } from '@/lib/schema';
import InventoryLoading from '../loading';
import { saveAs } from 'file-saver';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose
} from "@/components/ui/dialog";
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
} from "@/components/ui/alert-dialog"
import { Progress } from "@/components/ui/progress";
import Papa from 'papaparse';
import { InventarioDetailModal } from '@/components/inventario-detail-modal';
import { auth } from '@/lib/firebase';
import type { Timestamp } from 'firebase/firestore';


export default function GeneralInventoryPage() {
  const [inventory, setInventory] = useState<(InventarioEquipoData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importFileName, setImportFileName] = useState("");

  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  const fetchInventory = async () => {
    setLoading(true);
    const data = await getInventarioEquipos();
    setInventory(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  const flattenObject = (obj: any, parentKey = '', res: { [key: string]: any } = {}) => {
    for(let key in obj){
      const propName = parentKey ? `${parentKey}_${key}` : key;
      if(typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key]) && !(obj[key] instanceof Date)){
        flattenObject(obj[key], propName, res);
      } else {
        res[propName] = obj[key];
      }
    }
    return res;
  }

  const filteredInventory = useMemo(() => {
    // Show all inventory items in the general view.
    const generalInventory = inventory;

    if (!searchTerm) {
      return generalInventory;
    }

    const lowercasedFilter = searchTerm.toLowerCase();
    return generalInventory.filter(item => {
      const flatItem = flattenObject(item);
      return Object.values(flatItem).some(value =>
        String(value).toLowerCase().includes(lowercasedFilter)
      );
    });
  }, [inventory, searchTerm]);

  const handleExport = () => {
    const headers = [
      "Nombre Equipo", "Activo Fijo", "No. Serie", "Modelo", "Marca", "Tipo Equipo", "Estado", "En Servicio",
      "Responsable", "documentoIdentidad", "Cargo", "Dependencia o Área", "Regional", "Ubicación",
      "Precio de Compra", "Fecha de Compra", "Fecha de Garantía",
      "Monitor Marca/Modelo", "Monitor Placa", "Monitor Serial", "Monitor Estado",
      "Impresora Marca/Modelo", "Impresora Placa", "Impresora Serial", "Impresora Estado",
      "Escáner Marca/Modelo", "Escáner Placa", "Escáner Serial", "Escáner Estado",
      "Teléfono IP Marca/Modelo", "Teléfono IP Placa", "Teléfono IP Serial", "Teléfono IP Estado",
      "Otro Dispositivo Marca/Modelo", "Otro Dispositivo Placa", "Otro Dispositivo Serial", "Otro Dispositivo Estado",
      "Fecha de Registro"
    ];

    const escapeCsvCell = (cell: any) => {
        if (cell === null || cell === undefined) return '';
        const str = String(cell);
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
            return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
    };

    const csvRows = filteredInventory.map(item => [
      escapeCsvCell(item.nombreEquipo), escapeCsvCell(item.activoFijo), escapeCsvCell(item.numeroSerie), escapeCsvCell(item.modelo), escapeCsvCell(item.marca), escapeCsvCell(item.tipoEquipo), escapeCsvCell(item.estado), escapeCsvCell(item.enServicio),
      escapeCsvCell(item.responsable), escapeCsvCell(item.documentoIdentidad), escapeCsvCell(item.cargo), escapeCsvCell(item.dependencia), escapeCsvCell(item.regional), escapeCsvCell(item.ubicacion),
      escapeCsvCell(item.precioCompra), escapeCsvCell(item.fechaCompra ? format(new Date(item.fechaCompra), 'dd/MM/yyyy') : ''), escapeCsvCell(item.fechaGarantia ? format(new Date(item.fechaGarantia), 'dd/MM/yyyy') : ''),
      escapeCsvCell(item.monitor?.marcaModelo), escapeCsvCell(item.monitor?.placa), escapeCsvCell(item.monitor?.serial), escapeCsvCell(item.monitor?.estado),
      escapeCsvCell(item.impresora?.marcaModelo), escapeCsvCell(item.impresora?.placa), escapeCsvCell(item.impresora?.serial), escapeCsvCell(item.impresora?.estado),
      escapeCsvCell(item.escaner?.marcaModelo), escapeCsvCell(item.escaner?.placa), escapeCsvCell(item.escaner?.serial), escapeCsvCell(item.escaner?.estado),
      escapeCsvCell(item.telefonoIp?.marcaModelo), escapeCsvCell(item.telefonoIp?.placa), escapeCsvCell(item.telefonoIp?.serial), escapeCsvCell(item.telefonoIp?.estado),
      escapeCsvCell(item.otroDispositivo?.marcaModelo), escapeCsvCell(item.otroDispositivo?.placa), escapeCsvCell(item.otroDispositivo?.serial), escapeCsvCell(item.otroDispositivo?.estado),
      escapeCsvCell(item.createdAt ? format(new Date(item.createdAt), 'dd/MM/yyyy') : '')
    ].join(','));
    
    const bom = '\uFEFF';
    const csvString = bom + [headers.join(','), ...csvRows].join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });

    saveAs(blob, "reporte_inventario_general.csv");
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };
  
    const parseDate = (dateString: string | null | undefined): Date | null => {
        if (!dateString) return null;
        const formats = ['dd/MM/yyyy', 'MM/dd/yyyy', 'yyyy-MM-dd', 'M/d/yy'];
        for (const fmt of formats) {
            try {
                const parsed = parse(dateString, fmt, new Date());
                if (!isNaN(parsed.getTime())) {
                    return parsed;
                }
            } catch (e) {
                // Ignore parsing errors and try next format
            }
        }
        // Try direct parsing for ISO-like formats
        const directParsed = new Date(dateString);
        if (!isNaN(directParsed.getTime())) {
            return directParsed;
        }
        return null;
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const user = auth.currentUser;
    if (!user || !user.email) {
      toast({ title: "Error de Autenticación", description: "Debes estar autenticado para importar.", variant: "destructive" });
      return;
    }

    setImportFileName(file.name);
    setIsImporting(true);
    setImportProgress(0);

    Papa.parse<any>(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        if (results.errors.length > 0) {
           const firstError = results.errors[0];
           console.error("CSV parsing errors:", results.errors);
           toast({
            title: "Error de Importación",
            description: `Error en la fila ${firstError.row}: ${firstError.message}`,
            variant: "destructive",
          });
          setIsImporting(false);
          return;
        }

        try {
          setImportProgress(25);
          
          const productsToImport: InventarioEquipoData[] = results.data.map(row => {
             const enServicioRaw = row['En Servicio'] || row.enServicio;
             const enServicio = enServicioRaw?.toString().trim().toLowerCase() === 'si' || enServicioRaw?.toString().trim().toLowerCase() === 'true';

            return {
              nombreEquipo: row['Nombre Equipo'] || row['Nombre Equ'] || row.nombreEquipo || '',
              activoFijo: row['Activo Fijo'] || row.activoFijo || '',
              numeroSerie: row['No. Serie'] || row.numeroSerie || '',
              modelo: row.Modelo || row.modelo || '',
              marca: row.Marca || row.marca || '',
              tipoEquipo: row['Tipo Equipo'] || row.tipoEquipo || '',
              estado: row.Estado || row.estado || 'bueno',
              enServicio: enServicio,
              responsable: row.Responsable || row.responsable || '',
              documentoIdentidad: row.documentoIdentidad || row.documentol || row['Cédula'] || '',
              cargo: row.Cargo || row.cargo || '',
              dependencia: row['Dependencia o Área'] || row.dependencia || '',
              regional: row.Regional || row.regional || '',
              ubicacion: row.Ubicación || row.ubicacion || '',
              auxiliarTI: row.auxiliarTI || '',
              precioCompra: parseFloat(row['Precio de Compra'] || row.precioCompra || row['Precio de Co'] || 0),
              fechaCompra: parseDate(row['Fecha de Compra'] || row.fechaCompra),
              fechaGarantia: parseDate(row['Fecha de Garantía'] || row.fechaGarantia),
            };
          });
          
          setImportProgress(50);
          const result = await importInventarioEquipos(productsToImport, user.email!);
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
              description = result.error || 'No se realizaron cambios. Verifica que los números de serie y los datos sean correctos.';
            }

            toast({
              title: "Importación Completa",
              description,
            });
            await fetchInventory(); // Refresh list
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
  
  const handleClearInventory = async () => {
    const result = await deleteAllInventario();
    if (result.success) {
        toast({ title: "Inventario Limpiado", description: "Todos los registros han sido eliminados." });
        await fetchInventory();
    } else {
        toast({ title: "Error", description: result.error || "No se pudo limpiar el inventario.", variant: "destructive" });
    }
  };


  if (loading) {
    return <InventoryLoading />;
  }
  
  return (
    <>
      <div className="w-full space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h2 className="text-2xl font-bold">Vista General ({filteredInventory.length})</h2>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-grow">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input 
                type="search" 
                placeholder="Buscar en vista general..." 
                className="pl-8 w-full"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Button asChild variant="outline">
              <Link href="/inventario/nuevo">
                <PlusCircle className="mr-2 h-4 w-4" /> Nuevo
              </Link>
            </Button>
            <Button variant="outline" onClick={handleImportClick}>
              <Upload className="mr-2 h-4 w-4" /> Importar
            </Button>
            <Button variant="outline" onClick={handleExport}>
              <Download className="mr-2 h-4 w-4" /> Exportar
            </Button>
            <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="icon">
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                    <AlertDialogTitle>¿Estás seguro de que quieres limpiar el inventario?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Esta acción es irreversible y eliminará permanentemente todos los registros del inventario.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={handleClearInventory}>Sí, eliminar todo</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
             <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".csv" />
          </div>
        </div>
        
        <div className="md:hidden space-y-4">
          {filteredInventory.map((item) => (
              <Card key={item.id} className="w-full">
                <CardContent className="p-4 space-y-2">
                  <div className="flex justify-between items-start">
                      <p className="font-bold">{item.nombreEquipo || 'N/A'}</p>
                      <Badge variant={item.estado === 'bueno' || item.estado === 'nuevo' ? 'outline' : 'secondary'} className={item.estado === 'bueno' || item.estado === 'nuevo' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>
                          {item.estado || 'N/A'}
                      </Badge>
                  </div>
                    <p className="text-sm"><span className="font-medium">No. Serie:</span> {item.numeroSerie || 'N/A'}</p>
                    <p className="text-sm"><span className="font-medium">Responsable:</span> {item.responsable || 'N/A'}</p>
                    <p className="text-sm"><span className="font-medium">Ubicación:</span> {item.ubicacion || 'N/A'}</p>
                  <div className="flex justify-end gap-2 pt-2">
                      <Button variant="outline" size="sm" onClick={() => setSelectedItemId(item.id)}>
                          <Eye className="mr-2 h-4 w-4" /> Ver
                      </Button>
                      <Button variant="outline" size="sm" asChild>
                          <Link href={`/crear-acta?inventarioId=${item.id}`}>
                              <Wrench className="mr-2 h-4 w-4" /> Mant.
                          </Link>
                      </Button>
                  </div>
                </CardContent>
              </Card>
          ))}
          {filteredInventory.length === 0 && <p className="text-center text-muted-foreground py-10">{searchTerm ? `No se encontraron equipos que coincidan con "${searchTerm}".` : "No hay equipos en la vista general."}</p>}
        </div>

        <Card className="hidden md:block">
          <CardContent className="p-0">
             {filteredInventory.length === 0 ? (
                <div className="text-center p-12 text-muted-foreground">
                  {searchTerm ? `No se encontraron equipos que coincidan con "${searchTerm}".` : "No hay equipos en la vista general."}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nombre Equipo</TableHead>
                      <TableHead>Activo Fijo</TableHead>
                      <TableHead>No. Serie</TableHead>
                      <TableHead>Tipo Equipo</TableHead>
                      <TableHead>Responsable</TableHead>
                      <TableHead>Ubicación</TableHead>
                      <TableHead>Regional</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredInventory.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.nombreEquipo || 'N/A'}</TableCell>
                        <TableCell>{item.activoFijo || 'N/A'}</TableCell>
                        <TableCell>{item.numeroSerie || 'N/A'}</TableCell>
                        <TableCell>{item.tipoEquipo || 'N/A'}</TableCell>
                        <TableCell>{item.responsable || 'N/A'}</TableCell>
                        <TableCell>{item.ubicacion || 'N/A'}</TableCell>
                        <TableCell>{item.regional || 'N/A'}</TableCell>
                        <TableCell>
                            <Badge variant={item.estado === 'bueno' || item.estado === 'nuevo' ? 'outline' : 'secondary'} className={item.estado === 'bueno' || item.estado === 'nuevo' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>
                                {item.estado || 'N/A'}
                            </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button variant="outline" size="sm" onClick={() => setSelectedItemId(item.id)}>
                                <Eye className="mr-2 h-4 w-4" /> Ver / Editar
                            </Button>
                            <Button variant="outline" size="sm" asChild>
                              <Link href={`/crear-acta?inventarioId=${item.id}`}>
                                <Wrench className="mr-2 h-4 w-4" /> Mantenimiento
                              </Link>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
          </CardContent>
        </Card>
      </div>

      <InventarioDetailModal
        inventoryId={selectedItemId}
        isOpen={!!selectedItemId}
        onClose={() => setSelectedItemId(null)}
        onSave={() => {
          setSelectedItemId(null);
          fetchInventory(); 
        }}
      />
      
      <Dialog open={isImporting} onOpenChange={setIsImporting}>
          <DialogContent onInteractOutside={(e) => e.preventDefault()} hideCloseButton={true}>
              <DialogHeader>
                  <DialogTitle>Importando Archivo</DialogTitle>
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

      

