
import { getPrestamosEquipos } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Eye, PlusCircle, Package } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { PrestamoEquipoData } from '@/lib/schema';

const statusColors: { [key in PrestamoEquipoData['status']]: string } = {
  Pendiente: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  Aprobado: 'bg-blue-100 text-blue-800 border-blue-200',
  Rechazado: 'bg-red-100 text-red-800 border-red-200',
  Entregado: 'bg-purple-100 text-purple-800 border-purple-200',
  Devuelto: 'bg-green-100 text-green-800 border-green-200',
};

export default async function PrestamosHistorialPage() {
  const prestamosData = await getPrestamosEquipos();
  
  // Serialize dates before rendering
  const prestamos = prestamosData.map(p => ({
    ...p,
    fechaSolicitud: p.fechaSolicitud ? new Date(p.fechaSolicitud).toISOString() : '',
    fechaInicio: p.fechaInicio ? new Date(p.fechaInicio).toISOString() : '',
  }));

  return (
    <div className="w-full">
      <header
        className="relative w-full h-52 bg-cover bg-center rounded-lg overflow-hidden flex flex-col justify-center items-center text-white mb-8"
        style={{ backgroundImage: "url('https://i.ibb.co/xSCfT7qv/hardware1.png')" }}
        data-ai-hint="laptops loan"
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-black/30 z-0" />
        <div className="relative z-10 text-center">
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Historial de Préstamos</h1>
        </div>
        <div className="absolute bottom-4 right-4 z-10">
            <Button asChild>
              <Link href="/solicitud-prestamo">
                <PlusCircle className="mr-2 h-4 w-4" /> Nueva Solicitud
              </Link>
            </Button>
        </div>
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
                  <TableHead>Consecutivo</TableHead>
                  <TableHead>Fecha Solicitud</TableHead>
                  <TableHead>Solicitante</TableHead>
                  <TableHead>Fecha Préstamo</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {prestamos.map((prestamo) => (
                  <TableRow key={prestamo.id}>
                    <TableCell className="font-medium">{prestamo.consecutivo || 'N/A'}</TableCell>
                    <TableCell>
                      {prestamo.fechaSolicitud ? format(new Date(prestamo.fechaSolicitud), "dd 'de' MMM, yyyy", { locale: es }) : 'N/A'}
                    </TableCell>
                    <TableCell>{prestamo.solicitanteNombre}</TableCell>
                    <TableCell>
                      {prestamo.fechaInicio ? format(new Date(prestamo.fechaInicio), "dd/MM/yyyy", { locale: es }) : 'N/A'}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn(statusColors[prestamo.status])}>
                        {prestamo.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/prestamos/${prestamo.id}`}>
                          <Eye className="mr-2 h-4 w-4" /> Ver Detalles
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
