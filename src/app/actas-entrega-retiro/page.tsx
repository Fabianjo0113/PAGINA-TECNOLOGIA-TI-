
import { getEntregaRetiroActas } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { Eye, PackageOpenIcon, Pencil } from 'lucide-react';
import Link from 'next/link';

export default async function ActasEntregaRetiroListPage() {
  const actas = await getEntregaRetiroActas();

  return (
    <div className="container mx-auto py-10 px-4">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Listado de Actas (Entrega/Retiro)</h1>
        <Button asChild>
          <Link href="/entrega-retiro-equipos">
            <PackageOpenIcon className="mr-2 h-4 w-4" /> Nueva Acta (Entrega/Retiro)
          </Link>
        </Button>
      </div>

      {actas.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">No hay actas de entrega/retiro guardadas todavía.</p>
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
                  <TableHead>Tipo Acta</TableHead>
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
                    <TableCell>{acta.cedulaUsuario || 'N/A'}</TableCell>
                    <TableCell>{acta.tipoActa || 'N/A'}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="outline" size="sm" asChild>
                          <Link href={`/actas-entrega-retiro/${acta.id}`}>
                            <Eye className="mr-2 h-4 w-4" /> Ver
                          </Link>
                        </Button>
                        <Button variant="outline" size="sm" asChild>
                          <Link href={`/actas-entrega-retiro/${acta.id}/edit`}>
                            <Pencil className="mr-2 h-4 w-4" /> Editar
                          </Link>
                        </Button>
                      </div>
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
