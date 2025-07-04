
"use client";

import { getInventory } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { Download, Search, PlusCircle, Upload } from 'lucide-react';
import { Input } from '@/components/ui/input';
import Link from 'next/link';
import { useEffect, useState, useMemo } from 'react';
import type { InventoryItem } from '@/app/actions';
import InventoryLoading from './loading';
import { saveAs } from 'file-saver';

export default function InventoryPage() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchInventory = async () => {
      setLoading(true);
      const data = await getInventory();
      setInventory(data);
      setLoading(false);
    };
    fetchInventory();
  }, []);

  const filteredInventory = useMemo(() => {
    if (!searchTerm) {
      return inventory;
    }
    const lowercasedFilter = searchTerm.toLowerCase();
    return inventory.filter(item =>
      Object.values(item).some(value =>
        String(value).toLowerCase().includes(lowercasedFilter)
      )
    );
  }, [inventory, searchTerm]);

  const handleExport = () => {
    const headers = [
      "ID", "Tipo", "Sede", "Usuario Asignado", "Serial",
      "Placa", "Modelo", "Fecha de Registro"
    ];

    const csvRows = filteredInventory.map(item => [
      `"${item.id}"`,
      `"${item.tipo || ''}"`,
      `"${item.sede || ''}"`,
      `"${item.nombreUsuario || ''}"`,
      `"${item.serial || ''}"`,
      `"${item.placa || ''}"`,
      `"${item.modelo || ''}"`,
      `"${item.fechaCreacion ? format(new Date(item.fechaCreacion), 'dd/MM/yyyy') : ''}"`
    ].join(','));
    
    // The BOM (Byte Order Mark) is important for Excel to open UTF-8 CSVs correctly
    const bom = '\uFEFF';
    const csvString = bom + [headers.join(','), ...csvRows].join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });

    saveAs(blob, "reporte_inventario.csv");
  };

  if (loading) {
    return <InventoryLoading />;
  }
  
  return (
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
          <Button variant="outline">
            <Upload className="mr-2 h-4 w-4" /> Importar
          </Button>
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
                  <TableHead>Tipo de Equipo</TableHead>
                  <TableHead>Sede</TableHead>
                  <TableHead>Usuario Asignado</TableHead>
                  <TableHead>Serial</TableHead>
                  <TableHead>Placa</TableHead>
                  <TableHead>Modelo</TableHead>
                  <TableHead>Fecha de Registro</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInventory.map((item) => {
                  const actaId = item.id.split('-')[0];
                  return (
                    <TableRow key={item.id}>
                      <TableCell>{item.tipo || 'N/A'}</TableCell>
                      <TableCell>{item.sede || 'N/A'}</TableCell>
                      <TableCell>{item.nombreUsuario || 'N/A'}</TableCell>
                      <TableCell>{item.serial || 'N/A'}</TableCell>
                      <TableCell>{item.placa || 'N/A'}</TableCell>
                      <TableCell>{item.modelo || 'N/A'}</TableCell>
                      <TableCell>
                        {item.fechaCreacion ? format(new Date(item.fechaCreacion), 'dd/MM/yyyy') : 'N/A'}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="outline" size="sm" asChild>
                          <Link href={`/actas/${actaId}`}>
                            Acta de Mantenimiento
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
