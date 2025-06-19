
import { getActas } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { Eye, PlusCircle } from 'lucide-react';
import Link from 'next/link';

export default async function ActasListPage() {
  const actas = await getActas();

  return (
    <div className="container mx-auto py-10 px-4">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Listado de Actas</h1>
        <Button asChild>
          <Link href="/crear-acta">
            <PlusCircle className="mr-2 h-4 w-4" /> Nueva Acta
          </Link>
        </Button>
      </div>

      {actas.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">No hay actas guardadas todavía.</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Consecutivo</TableHead>
                  <TableHead>Fecha Creación</TableHead>
                  <TableHead>Usuario</TableHead>
                  <TableHead>Cédula</TableHead>
                  <TableHead>Sede</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {actas.map((acta) => (
                  <TableRow key={acta.id}>
                    <TableCell>{acta.consecutivo || 'N/A'}</TableCell>
                    <TableCell>
                      {acta.fechaCreacion ? format(new Date(acta.fechaCreacion), 'dd/MM/yyyy HH:mm') : 'N/A'}
                    </TableCell>
                    <TableCell>{acta.nombreUsuario || 'N/A'}</TableCell>
                    <TableCell>{acta.cedula || 'N/A'}</TableCell>
                    <TableCell>{acta.sede || 'N/A'}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/actas/${acta.id}`}>
                          <Eye className="mr-2 h-4 w-4" /> Ver
                        </Link>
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
  );
}
