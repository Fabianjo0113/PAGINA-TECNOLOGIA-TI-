
import { getPrestamosEquipos } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Eye, PlusCircle, Package, MoreHorizontal } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { PrestamoEquipoData } from '@/lib/schema';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const statusColors: { [key in PrestamoEquipoData['status']]: string } = {
  Pendiente: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  Aprobado: 'bg-blue-100 text-blue-800 border-blue-200',
  Rechazado: 'bg-red-100 text-red-800 border-red-200',
  Entregado: 'bg-purple-100 text-purple-800 border-purple-300',
  Devuelto: 'bg-green-100 text-green-800 border-green-200',
};

export default async function PrestamosHistorialPage() {
  const prestamos = await getPrestamosEquipos();
  
  return (
    <div className="w-full space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <h1 className="text-lg font-bold tracking-tight">Historial de Préstamos</h1>
          <p className="text-xs text-muted-foreground">Consulta todas las solicitudes de préstamo de equipos.</p>
        </div>
        <Button asChild>
          <Link href="/solicitud-prestamo">
            <PlusCircle className="mr-2 h-4 w-4" /> Nueva Solicitud
          </Link>
        </Button>
      </header>

      {prestamos.length === 0 ? (
        <Card>
            <CardContent className="pt-10 text-center text-muted-foreground">
                <Package className="mx-auto h-12 w-12" />
                <h3 className="mt-4 text-lg font-semibold">No hay solicitudes</h3>
                <p className="mt-2 text-sm">Aún no se han registrado solicitudes de préstamo.</p>
            </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Consecutivo</TableHead>
                  <TableHead className="text-xs">Fecha Solicitud</TableHead>
                  <TableHead className="text-xs">Solicitante</TableHead>
                  <TableHead className="text-xs">Fecha Préstamo</TableHead>
                  <TableHead className="text-xs">Estado</TableHead>
                  <TableHead className="text-right text-xs">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {prestamos.map((prestamo) => (
                  <TableRow key={prestamo.id} className="text-xs">
                    <TableCell className="font-medium">{prestamo.consecutivo || 'N/A'}</TableCell>
                    <TableCell>
                      {prestamo.fechaSolicitud ? format(new Date(prestamo.fechaSolicitud), "dd 'de' MMM, yyyy", { locale: es }) : 'N/A'}
                    </TableCell>
                    <TableCell>{prestamo.solicitanteNombre}</TableCell>
                    <TableCell>
                      {prestamo.fechaInicio ? format(new Date(prestamo.fechaInicio), "dd/MM/yyyy", { locale: es }) : 'N/A'}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn("text-xs", statusColors[prestamo.status])}>
                        {prestamo.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Abrir menú</span>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link href={`/prestamos/${prestamo.id}`}>
                              <Eye className="mr-2 h-4 w-4" /> Ver Detalles
                            </Link>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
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
