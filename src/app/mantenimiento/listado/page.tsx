
import { getMantenimientosProgramados } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Calendar, PlusCircle } from 'lucide-react';
import Link from 'next/link';

export default async function MantenimientoListPage() {
  const mantenimientos = await getMantenimientosProgramados();

  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Listado de Mantenimientos Programados</h1>
        <Button asChild>
          <Link href="/mantenimiento/cronograma">
            <PlusCircle className="mr-2 h-4 w-4" /> Programar Nuevo
          </Link>
        </Button>
      </div>

      {mantenimientos.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">No hay mantenimientos programados todavía.</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Título del Mantenimiento</TableHead>
                  <TableHead>Fecha Programada</TableHead>
                  <TableHead>Fecha de Creación</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mantenimientos.map((mantenimiento) => (
                  <TableRow key={mantenimiento.id}>
                    <TableCell className="font-medium">{mantenimiento.title}</TableCell>
                    <TableCell>
                      {mantenimiento.date ? format(new Date(mantenimiento.date), "dd 'de' MMMM 'de' yyyy", { locale: es }) : 'N/A'}
                    </TableCell>
                    <TableCell>
                      {mantenimiento.createdAt ? format(new Date(mantenimiento.createdAt), 'dd/MM/yyyy HH:mm') : 'N/A'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
