import { getEntregaRetiroActas } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { Eye, PackageOpenIcon, Pencil } from 'lucide-react';
import Link from 'next/link';

export default async function ActasEntregaRetiroListPage() {
  const actas = await getEntregaRetiroActas();

  return (
    <div className="w-full space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">
            Historial de Actas (Entrega/Retiro)
          </h1>
          <p className="text-sm text-muted-foreground">
            Consulta el registro de todos los movimientos de equipos.
          </p>
        </div>
        <Button asChild>
          <Link href="/entrega-retiro-equipos">
            <PackageOpenIcon className="mr-2 h-4 w-4" /> Nueva Acta
          </Link>
        </Button>
      </header>
      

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
