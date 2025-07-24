
"use client";

import { getInventarioEquipos } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Eye, Wrench } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, useMemo } from 'react';
import type { InventarioEquipoData } from '@/lib/schema';
import { Badge } from '@/components/ui/badge';
import InventoryLoading from '../loading';
import { useParams } from 'next/navigation';
import { InventarioDetailModal } from '@/components/inventario-detail-modal';

const regionNameMapping: { [key: string]: string } = {
    'atlantico': 'ATLANTICO',
    'magdalena': 'MAGDALENA',
    'bolivar-norte': 'BOLIVAR NORTE',
    'bolivar-sur': 'BOLIVAR SUR',
    'bolivar-centro': 'BOLIVAR CENTRO',
    'concepcion': 'CONCEPCION',
    'sucre': 'SUCRE',
    'cordoba-bajo-sinu': 'CORDOBA BAJO SINU',
    'cordoba-alto-sinu': 'CORDOBA ALTO SINU',
};

export default function RegionalInventoryPage() {
  const [inventory, setInventory] = useState<(InventarioEquipoData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const params = useParams();
  const regionalSlug = typeof params.regional === 'string' ? params.regional : '';
  const regionalName = regionNameMapping[regionalSlug] || regionalSlug;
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

  const filteredInventory = useMemo(() => {
    if (!regionalName) return [];
    return inventory.filter(item => 
        item.regional?.trim().toLowerCase() === regionalName.trim().toLowerCase()
    );
  }, [inventory, regionalName]);

  if (loading) {
    return <InventoryLoading />;
  }

  return (
    <>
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
                    <TableHead>Tipo Equipo</TableHead>
                    <TableHead>Responsable</TableHead>
                    <TableHead>Ubicación</TableHead>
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
                fetchInventory(); // Re-fetch data after saving
            }}
        />
    </>
  );
}
