

"use client";

import { getInventarioEquipos, importInventarioEquipos, deleteAllInventario } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { Download, Search, PlusCircle, Upload, Eye, Wrench, Trash2, Loader2 } from 'lucide-react';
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
import { Progress } from "@/components/ui/progress";
import Papa from 'papaparse';
import { InventarioDetailModal } from '@/components/inventario-detail-modal';
import { auth } from '@/lib/firebase';
import type { Timestamp } from 'firebase/firestore';


export default function Inventario2Page() {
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
      "Usuario", "Cédula", "regional", "localizacion", "area", "name equipo", "Tipo", "manufacturer", "modelo", "serial_no", "placa", "Estado", "Fecha de Compra", "Garantia", "Memory", "S.O", "Processor Type",
      "Monitor Modelo", "Monitor Serial", "Monitor Placa",
      "Impresora Modelo", "Impresora Serial", "Impresora Placa",
      "Escaner Modelo", "Escáner placa", "Escáner serial",
      "Teléfono IP", "Teléfono IP Placa", "Teléfono IP Serial",
      "Observaciones", "NOTAS"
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
        escapeCsvCell(item.responsable),
        escapeCsvCell(item.documentoIdentidad),
        escapeCsvCell(item.regional),
        escapeCsvCell(item.ubicacion),
        escapeCsvCell(item.dependencia),
        escapeCsvCell(item.nombreEquipo),
        escapeCsvCell(item.tipoEquipo),
        escapeCsvCell(item.marca),
        escapeCsvCell(item.modelo),
        escapeCsvCell(item.numeroSerie),
        escapeCsvCell(item.activoFijo),
        escapeCsvCell(item.estado),
        escapeCsvCell(item.fechaCompra ? format(new Date(item.fechaCompra), 'dd/MM/yyyy') : ''),
        escapeCsvCell(item.fechaGarantia ? format(new Date(item.fechaGarantia), 'dd/MM/yyyy') : ''),
        '', // Memory
        '', // S.O
        '', // Processor Type
        escapeCsvCell(item.monitor?.modelo),
        escapeCsvCell(item.monitor?.serial),
        escapeCsvCell(item.monitor?.placa),
        escapeCsvCell(item.impresora?.modelo),
        escapeCsvCell(item.impresora?.serial),
        escapeCsvCell(item.impresora?.placa),
        escapeCsvCell(item.escaner?.modelo),
        escapeCsvCell(item.escaner?.placa),
        escapeCsvCell(item.escaner?.serial),
        escapeCsvCell(item.telefonoIp?.modelo),
        escapeCsvCell(item.telefonoIp?.placa),
        escapeCsvCell(item.telefonoIp?.serial),
        '', // Observaciones
        '' // NOTAS
    ].join(','));
    
    const bom = '\uFEFF';
    const csvString = bom + [headers.join(','), ...csvRows].join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });

    saveAs(blob, "reporte_inventario_completo.csv");
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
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
          
          const productsToImport = results.data.map(row => ({
            nombreEquipo: row['Nombre Equipo'] || row['Nombre Equ'] || row.nombreEquipo || '',
            activoFijo: row['Activo Fijo'] || row.activoFijo || '',
            numeroSerie: row['No. Serie'] || row.numeroSerie || '',
            modelo: row.Modelo || row.modelo || '',
            marca: row.Marca || row.marca || '',
            tipoEquipo: row['Tipo Equipo'] || row.tipoEquipo || '',
            estado: row.Estado || row.estado || 'bueno',
            enServicio: ['si', 'true', '1'].includes(String(row['En Servicio'] || row.enServicio || 'false').toLowerCase()),
            responsable: row.Responsable || row.responsable || '',
            documentoIdentidad: row.documentoIdentidad || row.documentol || row['Cédula'] || '',
            cargo: row.Cargo || row.cargo || '',
            dependencia: row['Dependencia o Área'] || row.dependencia || '',
            regional: row.Regional || row.regional || '',
            ubicacion: row.Ubicación || row.ubicacion || '',
            auxiliarTI: row.auxiliarTI || '',
            precioCompra: String(row['Precio de Compra'] || row.precioCompra || row['Precio de Co'] || '0').replace(/[^\d.,-]/g, '').replace(',', '.') || '0',
            fechaCompra: row['Fecha de Compra'] || row.fechaCompra || null,
            fechaGarantia: row['Fecha de Garantía'] || row.fechaGarantia || null,
          }));
          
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
            await fetchInventory(); // RE-FETCH DATA AFTER IMPORT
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
    // ... clear logic remains the same
  };


  if (loading) {
    return <InventoryLoading />;
  }
  
  return (
    <>
      <div className="w-full space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h2 className="text-2xl font-bold">Inventario - Vista Completa ({filteredInventory.length})</h2>
           <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-grow">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input 
                type="search" 
                placeholder="Buscar en todo el inventario..." 
                className="pl-8 w-full"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Button variant="outline" onClick={handleImportClick}>
              <Upload className="mr-2 h-4 w-4" /> Importar
            </Button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept=".csv"
            />
            <Button variant="outline" onClick={handleExport}>
              <Download className="mr-2 h-4 w-4" /> Exportar
            </Button>
          </div>
        </div>
        
        <Card>
          <CardContent className="p-0">
             {filteredInventory.length === 0 ? (
                <div className="text-center p-12 text-muted-foreground">
                  {searchTerm ? `No se encontraron equipos que coincidan con "${searchTerm}".` : "No hay equipos en el inventario."}
                </div>
              ) : (
                <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Usuario</TableHead>
                      <TableHead>Cédula</TableHead>
                      <TableHead>Regional</TableHead>
                      <TableHead>Localización</TableHead>
                      <TableHead>Área</TableHead>
                      <TableHead>Nombre Equipo</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Fabricante</TableHead>
                      <TableHead>Modelo</TableHead>
                      <TableHead>Serial No.</TableHead>
                      <TableHead>Placa</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Fecha de Compra</TableHead>
                      <TableHead>Garantía</TableHead>
                      <TableHead>Memoria</TableHead>
                      <TableHead>S.O</TableHead>
                      <TableHead>Procesador</TableHead>
                      <TableHead>Monitor Modelo</TableHead>
                      <TableHead>Monitor Serial</TableHead>
                      <TableHead>Monitor Placa</TableHead>
                      <TableHead>Impresora Modelo</TableHead>
                      <TableHead>Impresora Serial</TableHead>
                      <TableHead>Impresora Placa</TableHead>
                      <TableHead>Escáner Modelo</TableHead>
                      <TableHead>Escáner Placa</TableHead>
                      <TableHead>Escáner Serial</TableHead>
                      <TableHead>Teléfono IP</TableHead>
                      <TableHead>Teléfono IP Placa</TableHead>
                      <TableHead>Teléfono IP Serial</TableHead>
                      <TableHead>Observaciones</TableHead>
                      <TableHead>NOTAS</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredInventory.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>{item.responsable}</TableCell>
                        <TableCell>{item.documentoIdentidad}</TableCell>
                        <TableCell>{item.regional}</TableCell>
                        <TableCell>{item.ubicacion}</TableCell>
                        <TableCell>{item.dependencia}</TableCell>
                        <TableCell>{item.nombreEquipo}</TableCell>
                        <TableCell>{item.tipoEquipo}</TableCell>
                        <TableCell>{item.marca}</TableCell>
                        <TableCell>{item.modelo}</TableCell>
                        <TableCell>{item.numeroSerie}</TableCell>
                        <TableCell>{item.activoFijo}</TableCell>
                        <TableCell><Badge variant={item.estado === 'bueno' || item.estado === 'nuevo' ? 'outline' : 'secondary'} className={item.estado === 'bueno' || item.estado === 'nuevo' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>{item.estado}</Badge></TableCell>
                        <TableCell>{item.fechaCompra ? format(new Date(item.fechaCompra), 'dd/MM/yyyy') : 'N/A'}</TableCell>
                        <TableCell>{item.fechaGarantia ? format(new Date(item.fechaGarantia), 'dd/MM/yyyy') : 'N/A'}</TableCell>
                        <TableCell>{}</TableCell> {/* Memory */}
                        <TableCell>{}</TableCell> {/* S.O */}
                        <TableCell>{}</TableCell> {/* Processor */}
                        <TableCell>{item.monitor?.modelo}</TableCell>
                        <TableCell>{item.monitor?.serial}</TableCell>
                        <TableCell>{item.monitor?.placa}</TableCell>
                        <TableCell>{item.impresora?.modelo}</TableCell>
                        <TableCell>{item.impresora?.serial}</TableCell>
                        <TableCell>{item.impresora?.placa}</TableCell>
                        <TableCell>{item.escaner?.modelo}</TableCell>
                        <TableCell>{item.escaner?.placa}</TableCell>
                        <TableCell>{item.escaner?.serial}</TableCell>
                        <TableCell>{item.telefonoIp?.modelo}</TableCell>
                        <TableCell>{item.telefonoIp?.placa}</TableCell>
                        <TableCell>{item.telefonoIp?.serial}</TableCell>
                        <TableCell>{}</TableCell> {/* Observaciones */}
                        <TableCell>{}</TableCell> {/* NOTAS */}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                </div>
              )}
          </CardContent>
        </Card>
      </div>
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



