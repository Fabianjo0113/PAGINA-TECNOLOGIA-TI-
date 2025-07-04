
import { getInventory } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { Download, Search, PlusCircle, Upload } from 'lucide-react';
import { Input } from '@/components/ui/input';
import Link from 'next/link';

export default async function InventoryPage() {
  const inventory = await getInventory();

  return (
    <div className="w-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <h1 className="text-3xl font-bold">Inventario de Equipos</h1>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-grow">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input type="search" placeholder="Buscar por serial, usuario..." className="pl-8 w-full" />
          </div>
           <Button asChild>
              <Link href="/inventario/nuevo">
                <PlusCircle className="mr-2 h-4 w-4" /> Nuevo Equipo
              </Link>
            </Button>
          <Button variant="outline">
            <Upload className="mr-2 h-4 w-4" /> Importar
          </Button>
          <Button variant="outline">
            <Download className="mr-2 h-4 w-4" /> Exportar
          </Button>
        </div>
      </div>

      {inventory.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">No hay equipos registrados en el inventario.</p>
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
                {inventory.map((item) => {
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
