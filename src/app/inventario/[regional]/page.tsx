
"use client";

import { getInventarioEquipos } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Eye, Wrench, Search, PlusCircle, Upload, Download, Pencil } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, useMemo, useRef } from 'react';
import type { InventarioEquipoData } from '@/lib/schema';
import { Badge } from '@/components/ui/badge';
import InventoryLoading from '../loading';
import { InventarioDetailModal } from '@/components/inventario-detail-modal';
import { Input } from '@/components/ui/input';
import { saveAs } from 'file-saver';
import { format } from 'date-fns';
import { useParams } from 'next/navigation';
import { atlanticoMunicipios, sucreMunicipios, magdalenaMunicipios } from '@/lib/regional-data';
import { auxiliaresPorRegional } from '@/lib/viaticos-data';

const regionNameMapping: { [key: string]: string } = {
    'atlantico': 'ATLANTICO',
    'magdalena': 'MAGDALENA',
    'concepcion': 'CONCEPCION',
    'sucre': 'SUCRE',
};

export default function RegionalInventoryPage() {
  const params = useParams<{ regional: string }>();
  const [inventory, setInventory] = useState<(InventarioEquipoData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const regionalSlug = params.regional || '';
  const regionalName = regionNameMapping[regionalSlug] || regionalSlug.toUpperCase().replace('-', ' ');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);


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
    let regionalInventory = [];
    const lowerCaseRegionalName = regionalName.trim().toLowerCase();

    if (lowerCaseRegionalName === 'atlantico') {
        regionalInventory = inventory.filter(item => 
            (item.regional?.trim().toLowerCase() === 'atlantico') || 
            atlanticoMunicipios.includes(item.ubicacion?.trim().toUpperCase() || '')
        );
    } else if (lowerCaseRegionalName === 'magdalena') {
        regionalInventory = inventory.filter(item => 
            (item.regional?.trim().toLowerCase() === 'magdalena') || 
            magdalenaMunicipios.includes(item.ubicacion?.trim().toUpperCase() || '')
        );
    } else if (lowerCaseRegionalName === 'sucre') {
        regionalInventory = inventory.filter(item => {
            const itemUbicacion = item.ubicacion?.trim().toUpperCase();
            return (item.regional?.trim().toLowerCase() === 'sucre') || (itemUbicacion && sucreMunicipios.includes(itemUbicacion));
        });
    } else if (lowerCaseRegionalName === 'concepcion') {
        regionalInventory = inventory.filter(item =>
          item.regional?.trim().toLowerCase().startsWith('concepcion')
        );
    } else {
        regionalInventory = inventory.filter(item => 
            item.regional?.trim().toLowerCase() === lowerCaseRegionalName
        );
    }
    
    if (!searchTerm) return regionalInventory;

    const lowercasedFilter = searchTerm.toLowerCase();
    return regionalInventory.filter(item =>
        Object.values(item).some(value =>
            String(value).toLowerCase().includes(lowercasedFilter)
        )
    );
  }, [inventory, searchTerm, regionalName]);

  const handleExport = () => {
    const headers = [
      "Nombre Equipo", "Activo Fijo", "No. Serie", "Modelo", "Marca", "Tipo Equipo", "Estado", "En Servicio",
      "Responsable", "Cédula", "Cargo", "Dependencia o Área", "Regional", "Ubicación",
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
      escapeCsvCell(item.responsable), escapeCsvCell(item.cedula), escapeCsvCell(item.cargo), escapeCsvCell(item.dependencia), escapeCsvCell(item.regional), escapeCsvCell(item.ubicacion),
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
    
    saveAs(blob, `reporte_inventario_${regionalName.toLowerCase().replace(/\s/g, '_')}.csv`);
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };
  
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    // Implement file import logic
  };

  if (loading) {
    return <InventoryLoading />;
  }

  return (
    <>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
          <h2 className="text-2xl font-bold capitalize">{regionalName.toLowerCase()} ({filteredInventory.length})</h2>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-grow">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input type="search" placeholder={`Buscar en ${regionalName.toLowerCase()}...`} className="pl-8 w-full" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
             <Button asChild variant="outline">
              <Link href="/inventario/nuevo">
                <PlusCircle className="mr-2 h-4 w-4" /> Nuevo
              </Link>
            </Button>
            <Button variant="outline" onClick={handleImportClick}>
              <Upload className="mr-2 h-4 w-4" /> Importar
            </Button>
            <Button variant="outline" onClick={handleExport}><Download className="mr-2 h-4 w-4" /> Exportar</Button>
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
            {filteredInventory.length === 0 && <p className="text-center text-muted-foreground py-10">No hay equipos que coincidan con la búsqueda.</p>}
        </div>
        <Card className="hidden md:block">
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
                        <TableHead>Auxiliar TI</TableHead>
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
                        <TableCell>{auxiliaresPorRegional[regionalName.toUpperCase() as keyof typeof auxiliaresPorRegional] || 'No Asignado'}</TableCell>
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
