
import { getActas } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format, addMonths, isPast, differenceInDays } from 'date-fns';
import { Eye, PlusCircle } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';

export default async function ActasListPage() {
  const actas = await getActas();

  const getStatus = (fechaCreacion: Date | string) => {
    if (!fechaCreacion) {
      return { text: 'N/A', variant: 'outline' as const, date: 'N/A' };
    }
    const fecha = new Date(fechaCreacion);
    const proximoMantenimiento = addMonths(fecha, 6);
    const hoy = new Date();
    const diasParaVencer = differenceInDays(proximoMantenimiento, hoy);
    const proximoMantenimientoStr = format(proximoMantenimiento, 'dd/MM/yyyy');

    if (isPast(proximoMantenimiento)) {
      return { text: 'Vencido', variant: 'destructive' as const, date: proximoMantenimientoStr };
    }
    if (diasParaVencer <= 30) {
      return { text: 'Próximo', variant: 'secondary' as const, date: proximoMantenimientoStr };
    }
    return { text: 'OK', variant: 'outline' as const, date: proximoMantenimientoStr };
  };

  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Listado de Actas y Programación</h1>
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
                  <TableHead>Próximo Mant.</TableHead>
                  <TableHead>Usuario</TableHead>
                  <TableHead>Cédula</TableHead>
                  <TableHead>Sede</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {actas.map((acta) => {
                  const status = getStatus(acta.fechaCreacion);
                  return (
                    <TableRow key={acta.id}>
                      <TableCell>{acta.consecutivo || 'N/A'}</TableCell>
                      <TableCell>
                        {acta.fechaCreacion ? format(new Date(acta.fechaCreacion), 'dd/MM/yyyy HH:mm') : 'N/A'}
                      </TableCell>
                       <TableCell>
                        <div className="flex items-center gap-2">
                          <span>{status.date}</span>
                          {status.text !== 'OK' && <Badge variant={status.variant}>{status.text}</Badge>}
                        </div>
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
