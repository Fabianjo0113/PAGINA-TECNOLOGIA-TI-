
import { getPrestamoEquipo } from '@/lib/actions';
import { notFound } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { PrestamoEquipoData } from '@/lib/schema';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { PrestamoStatusActions } from '@/components/prestamo-status-actions';

const statusColors: { [key in PrestamoEquipoData['status']]: string } = {
  Pendiente: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  Aprobado: 'bg-blue-100 text-blue-800 border-blue-200',
  Rechazado: 'bg-red-100 text-red-800 border-red-200',
  Entregado: 'bg-purple-100 text-purple-800 border-purple-200',
  Devuelto: 'bg-green-100 text-green-800 border-green-200',
};

interface PrestamoDetailPageProps {
  params: {
    id: string;
  };
}

export default async function PrestamoDetailPage({ params }: PrestamoDetailPageProps) {
  const prestamo = await getPrestamoEquipo(params.id);

  if (!prestamo) {
    notFound();
  }

  // Ensure all date fields are converted to ISO strings to be serializable
  const serializablePrestamo = {
      ...prestamo,
      fechaSolicitud: prestamo.fechaSolicitud ? new Date(prestamo.fechaSolicitud).toISOString() : '',
      fechaInicio: prestamo.fechaInicio ? new Date(prestamo.fechaInicio).toISOString() : '',
      fechaFin: prestamo.fechaFin ? new Date(prestamo.fechaFin).toISOString() : '',
      fechaAprobacion: prestamo.fechaAprobacion ? new Date(prestamo.fechaAprobacion).toISOString() : undefined,
      fechaDevolucion: prestamo.fechaDevolucion ? new Date(prestamo.fechaDevolucion).toISOString() : undefined,
  } as unknown as PrestamoEquipoData & { id: string };


  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Detalle de Préstamo #{serializablePrestamo.consecutivo}</h1>
        <Button asChild variant="outline">
          <Link href="/prestamos/historial">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Historial
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Solicitud de {serializablePrestamo.solicitanteNombre}</CardTitle>
            <Badge variant="outline" className={cn("text-base", statusColors[serializablePrestamo.status])}>
              {serializablePrestamo.status}
            </Badge>
          </div>
          <CardDescription>
            Solicitado el {format(new Date(serializablePrestamo.fechaSolicitud), "dd 'de' MMMM, yyyy", { locale: es })}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h4 className="font-semibold">Información del Solicitante</h4>
            <p className="text-sm"><strong>Cédula:</strong> {serializablePrestamo.solicitanteCedula}</p>
            <p className="text-sm"><strong>Cargo:</strong> {serializablePrestamo.solicitanteCargo}</p>
          </div>
          <div className="space-y-4">
            <h4 className="font-semibold">Detalles del Préstamo</h4>
            <p className="text-sm"><strong>Desde:</strong> {format(new Date(serializablePrestamo.fechaInicio), "PPP", { locale: es })}</p>
            <p className="text-sm"><strong>Hasta:</strong> {format(new Date(serializablePrestamo.fechaFin), "PPP", { locale: es })}</p>
          </div>
          <div className="md:col-span-2 space-y-2">
            <h4 className="font-semibold">Justificación</h4>
            <p className="text-sm text-muted-foreground p-3 border rounded-md bg-muted/50">{serializablePrestamo.justificacion}</p>
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Equipos Solicitados</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3">
            {serializablePrestamo.equipos.map((equipo, index) => (
              <li key={index} className="flex justify-between p-3 border rounded-md">
                <div>
                  <p className="font-semibold">{equipo.tipo} <span className="font-normal text-muted-foreground"> (x{equipo.cantidad})</span></p>
                  {equipo.accesorios && <p className="text-xs text-muted-foreground">Accesorios: {equipo.accesorios}</p>}
                </div>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <PrestamoStatusActions prestamoId={serializablePrestamo.id} currentStatus={serializablePrestamo.status} />
    </div>
  );
}
