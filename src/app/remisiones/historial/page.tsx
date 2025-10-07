
import { getRemisiones } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Eye, PlusCircle } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { RemisionData } from '@/lib/schema';

const statusColors: { [key in NonNullable<RemisionData['estado']>]: string } = {
  Pendiente: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  Recibido: 'bg-green-100 text-green-800 border-green-200',
};

export default async function RemisionesHistorialPage() {
  const remisiones = await getRemisiones();

  return (
    <div className="w-full">
      <header
        className="relative w-full h-52 bg-cover bg-center rounded-lg overflow-hidden flex flex-col justify-center items-center text-white mb-8"
        style={{ backgroundImage: "url('https://i.ibb.co/sJRX9CtC/descarga-12.png')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-black/20 z-0" />
        <div className="relative z-10 text-center">
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
               Historial de Remisiones
            </h1>
        </div>
        <div className="absolute bottom-4 right-4 z-10">
            <Button asChild>
              <Link href="/remisiones">
                <PlusCircle className="mr-2 h-4 w-4" /> Nueva Remisión
              </Link>
            </Button>
        </div>
      </header>

      {remisiones.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">No hay remisiones guardadas todavía.</p>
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
                  <TableHead>Origen</TableHead>
                  <TableHead>Destino</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {remisiones.map((remision) => (
                  <TableRow key={remision.id || remision.consecutivo}>
                    <TableCell>{remision.consecutivo || 'N/A'}</TableCell>
                    <TableCell>
                      {remision.fechaSolicitud ? format(new Date(remision.fechaSolicitud), "dd/MM/yyyy") : 'N/A'}
                    </TableCell>
                    <TableCell>{remision.origen || 'N/A'}</TableCell>
                    <TableCell>{remision.destino || 'N/A'}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn(statusColors[remision.estado || 'Pendiente'])}>
                          {remision.estado || 'Pendiente'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/remisiones/${remision.id}`}>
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
