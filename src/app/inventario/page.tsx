
"use client";

import { getInventarioEquipos } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { Download, Search, PlusCircle, Upload, Pencil } from 'lucide-react';
import { Input } from '@/components/ui/input';
import Link from 'next/link';
import { useEffect, useState, useMemo, useRef } from 'react';
import type { InventarioEquipoData } from '@/lib/schema';
import InventoryLoading from './loading';
import { saveAs } from 'file-saver';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";

export default function InventoryPage() {
  const [inventory, setInventory] = useState<InventarioEquipoData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importFileName, setImportFileName] = useState("");

  useEffect(() => {
    const fetchInventory = async () => {
      setLoading(true);
      const data = await getInventarioEquipos();
      setInventory(data);
      setLoading(false);
    };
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
    if (!searchTerm) {
      return inventory;
    }
    const lowercasedFilter = searchTerm.toLowerCase();
    return inventory.filter(item => {
      const flatItem = flattenObject(item);
      return Object.values(flatItem).some(value =>
        String(value).toLowerCase().includes(lowercasedFilter)
      );
    });
  }, [inventory, searchTerm]);

  const handleExport = () => {
    const headers = [
      "Nombre Equipo", "Activo Fijo", "Número de Serie", "Modelo", "Marca", "Tipo de Equipo", "Estado", "En Servicio",
      "Responsable", "Cédula", "Cargo", "Regional", "Ubicación",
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
      escapeCsvCell(item.responsable), escapeCsvCell(item.cedula), escapeCsvCell(item.cargo), escapeCsvCell(item.regional), escapeCsvCell(item.ubicacion),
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

    saveAs(blob, "reporte_inventario_detallado.csv");
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImportFileName(file.name);
      setIsImporting(true);
      setImportProgress(0);

      // Simulate upload progress
      const interval = setInterval(() => {
        setImportProgress(prev => {
          if (prev >= 95) {
            clearInterval(interval);
            // Finish the progress
            setTimeout(() => {
                setImportProgress(100);
                toast({
                    title: "Importación Completa",
                    description: `El archivo "${file.name}" ha sido cargado. La lógica de procesamiento no está implementada.`,
                });
                setTimeout(() => {
                    setIsImporting(false);
                }, 1000); // Wait a bit before closing dialog
            }, 500);
            return 100;
          }
          return prev + 5;
        });
      }, 150); // Update every 150ms
    }
    // Reset file input to allow selecting the same file again
    if (event.target) {
      event.target.value = '';
    }
  };


  if (loading) {
    return <InventoryLoading />;
  }
  
  return (
    <>
      <div className="w-full">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <h1 className="text-3xl font-bold">Inventario de Equipos</h1>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-grow">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input 
                type="search" 
                placeholder="Buscar..." 
                className="pl-8 w-full" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Button asChild>
              <Link href="/inventario/nuevo">
                <PlusCircle className="mr-2 h-4 w-4" /> Nuevo Equipo
              </Link>
            </Button>
            <Button variant="outline" onClick={handleImportClick}>
              <Upload className="mr-2 h-4 w-4" /> Importar
            </Button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
            />
            <Button variant="outline" onClick={handleExport}>
              <Download className="mr-2 h-4 w-4" /> Exportar
            </Button>
          </div>
        </div>

        {filteredInventory.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-muted-foreground">
                {searchTerm ? 'No se encontraron equipos que coincidan con su búsqueda.' : 'No hay equipos registrados en el inventario.'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nombre Equipo</TableHead>
                    <TableHead>No. Serie</TableHead>
                    <TableHead>Marca</TableHead>
                    <TableHead>Responsable</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Fecha Registro</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInventory.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{item.nombreEquipo || 'N/A'}</TableCell>
                      <TableCell>{item.numeroSerie || 'N/A'}</TableCell>
                      <TableCell>{item.marca || 'N/A'}</TableCell>
                      <TableCell>{item.responsable || 'N/A'}</TableCell>
                      <TableCell>
                          <Badge variant={item.estado === 'bueno' || item.estado === 'nuevo' ? 'outline' : 'secondary'} className={item.estado === 'bueno' || item.estado === 'nuevo' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>
                              {item.estado || 'N/A'}
                          </Badge>
                      </TableCell>
                      <TableCell>
                        {item.createdAt ? format(new Date(item.createdAt), 'dd/MM/yyyy') : 'N/A'}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="outline" size="sm" disabled>
                          <Pencil className="mr-2 h-3 w-3" /> Editar
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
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
