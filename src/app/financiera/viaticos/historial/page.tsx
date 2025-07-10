import { getViaticos } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Eye, PlusCircle } from 'lucide-react';
import Link from 'next/link';
import type { ViaticoItem } from '@/lib/schema';

const formatCurrency = (value: number | undefined | null) => {
  if (value === undefined || value === null) return '$ 0';
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

const calculateTotal = (items: ViaticoItem[]) => {
  return items.reduce((total, item) => {
    return total + 
      (Number(item.transporteIntermunicipal) || 0) +
      (Number(item.transporteUrbano) || 0) +
      (Number(item.viaticoPernoctado) || 0) +
      (Number(item.viaticosSinPernoctar) || 0) +
      (Number(item.alimentacion) || 0);
  }, 0);
};

export default async function ViaticosHistorialPage() {
  const viaticos = await getViaticos();

  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Historial de Viáticos</h1>
        <Button asChild>
          <Link href="/financiera/viaticos">
            <PlusCircle className="mr-2 h-4 w-4" /> Nuevo Viático
          </Link>
        </Button>
      </div>

      {viaticos.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">No hay viáticos guardados todavía.</p>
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
                  <TableHead>Trabajador</TableHead>
                  <TableHead>Valor Total</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {viaticos.map((viatico) => (
                  <TableRow key={viatico.id}>
                    <TableCell className="font-medium">{viatico.consecutivo || 'N/A'}</TableCell>
                    <TableCell>
                      {viatico.fecha ? format(new Date(viatico.fecha), "dd 'de' MMM, yyyy", { locale: es }) : 'N/A'}
                    </TableCell>
                    <TableCell>{viatico.nombreTrabajador || 'N/A'}</TableCell>
                    <TableCell>{formatCurrency(calculateTotal(viatico.items))}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/financiera/viaticos/${viatico.id}`}>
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