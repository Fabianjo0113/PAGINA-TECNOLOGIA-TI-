
import { getActas, getEntregaRetiroActas } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { ArrowLeft, Eye, FileText, Package } from 'lucide-react';
import Link from 'next/link';

export default async function DashboardPage() {
  const maintenanceActas = await getActas();
  const deliveryActas = await getEntregaRetiroActas();

  const allActas = [
    ...maintenanceActas.map(acta => ({ ...acta, type: 'Mantenimiento', link: `/actas/${acta.id}` })),
    ...deliveryActas.map(acta => ({ ...acta, type: 'Entrega/Retiro', link: `/actas-entrega-retiro/${acta.id}`, cedula: acta.cedulaUsuario }))
  ];

  // Sort all actas by creation date, descending
  allActas.sort((a, b) => {
    const dateA = a.fechaCreacion ? new Date(a.fechaCreacion).getTime() : 0;
    const dateB = b.fechaCreacion ? new Date(b.fechaCreacion).getTime() : 0;
    return dateB - dateA;
  });

  const totalMaintenance = maintenanceActas.length;
  const totalDelivery = deliveryActas.length;
  const totalActas = totalMaintenance + totalDelivery;

  return (
    <div className="container mx-auto py-10 px-4">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Reporte de Actas</h1>
        <Button asChild variant="outline">
          <Link href="/">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Menú
          </Link>
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Actas de Mantenimiento</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalMaintenance}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Actas de Entrega/Retiro</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalDelivery}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Actas</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalActas}</div>
          </CardContent>
        </Card>
      </div>

      {/* Combined History Table */}
      <h2 className="text-2xl font-bold mb-4">Historial de Movimientos Recientes</h2>
      <Card>
        <CardContent className="p-0">
          {allActas.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tipo de Acta</TableHead>
                  <TableHead>Consecutivo</TableHead>
                  <TableHead>Fecha Creación</TableHead>
                  <TableHead>Usuario</TableHead>
                  <TableHead>Cédula</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allActas.slice(0, 50).map((acta) => ( // Show recent 50
                  <TableRow key={`${acta.type}-${acta.id}`}>
                    <TableCell>{acta.type}</TableCell>
                    <TableCell>{acta.consecutivo || 'N/A'}</TableCell>
                    <TableCell>
                      {acta.fechaCreacion ? format(new Date(acta.fechaCreacion), 'dd/MM/yyyy HH:mm') : 'N/A'}
                    </TableCell>
                    <TableCell>{acta.nombreUsuario || 'N/A'}</TableCell>
                    <TableCell>{acta.cedula || 'N/A'}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={acta.link}>
                          <Eye className="mr-2 h-4 w-4" /> Ver
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="p-6 text-center text-muted-foreground">
              No se han registrado movimientos.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
