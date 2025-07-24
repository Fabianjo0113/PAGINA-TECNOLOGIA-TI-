
"use client";

import { getInventarioEquipos } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Eye, Wrench, Search, Download, PlusCircle, Upload } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, useMemo, useRef } from 'react';
import type { InventarioEquipoData } from '@/lib/schema';
import { Badge } from '@/components/ui/badge';
import InventoryLoading from '../../loading';
import { InventarioDetailModal } from '@/components/inventario-detail-modal';
import { Input } from '@/components/ui/input';
import { saveAs } from 'file-saver';
import { format } from 'date-fns';

const RegionalInventoryPage = () => {
  const [inventory, setInventory] = useState<(InventarioEquipoData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const regionalName = 'BOLIVAR NORTE';

  const fetchInventory = async () => {
    setLoading(true);
    const data = await getInventarioEquipos();
    setInventory(data);
    setLoading(false);
  };
  
  useEffect(() => {
    fetchInventory();
  }, []);

  const filteredInventory = useMemo(() => {
    const regionalInventory = inventory.filter(item => 
        item.regional?.trim().toLowerCase() === regionalName.trim().toLowerCase()
    );
    if (!searchTerm) return regionalInventory;
    const lowercasedFilter = searchTerm.toLowerCase();
    return regionalInventory.filter(item =>
        Object.values(item).some(value =>
            String(value).toLowerCase().includes(lowercasedFilter)
        )
    );
  }, [inventory, searchTerm, regionalName]);
  
  const handleExport = () => {
    // Implement export functionality similar to general page
  };


  if (loading) {
    return <InventoryLoading />;
  }

  return (
    <>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
          <h2 className="text-2xl font-bold">Equipos en {regionalName} ({filteredInventory.length})</h2>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-grow">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input type="search" placeholder="Buscar en esta regional..." className="pl-8 w-full" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
            <Button variant="outline" onClick={handleExport}><Download className="mr-2 h-4 w-4" /> Exportar</Button>
          </div>
      </div>
      <Card>
        <CardContent className="p-0">
            {filteredInventory.length === 0 ? (
            <div className="text-center p-12 text-muted-foreground">
                No hay equipos registrados para la regional "{regionalName}".
            </div>
            ) : (
            <Table>
                <TableHeader>
                <TableRow>
                    <TableHead>Nombre Equipo</TableHead>
                    <TableHead>Activo Fijo</TableHead>
                    <TableHead>No. Serie</TableHead>
                    <TableHead>Responsable</TableHead>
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
                    <TableCell>{item.responsable || 'N/A'}</TableCell>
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
        <InventarioDetailModal
            inventoryId={selectedItemId}
            isOpen={!!selectedItemId}
            onClose={() => setSelectedItemId(null)}
            onSave={() => {
                setSelectedItemId(null);
                fetchInventory();
            }}
        />
    </>
  );
}

export default RegionalInventoryPage;
