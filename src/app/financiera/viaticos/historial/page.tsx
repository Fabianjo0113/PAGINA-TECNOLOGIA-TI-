
import { getViaticos } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Eye, PlusCircle, Pencil, Info, MoreHorizontal } from 'lucide-react';
import Link from 'next/link';
import type { ViaticoItem, ViaticosData } from '@/lib/schema';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  DialogTrigger,
} from "@/components/ui/dialog";


const statusColors: { [key in NonNullable<ViaticosData['status']>]: string } = {
  Pendiente: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  Aprobado: 'bg-blue-100 text-blue-800 border-blue-200',
  Rechazado: 'bg-red-100 text-red-800 border-red-200',
  Pagado: 'bg-green-100 text-green-800 border-green-200',
};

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
  if (!items) return 0;
  return items.reduce((total, item) => {
    return total + 
      (Number(item.transporteIntermunicipal) || 0) +
      (Number(item.transporteUrbano) || 0) +
      (Number(item.viaticoPernoctado) || 0) +
      (Number(item.viaticosSinPernotar) || 0) +
      (Number(item.alimentacion) || 0);
  }, 0);
};

export default async function ViaticosHistorialPage() {
  const viaticos = await getViaticos();

  return (
    <div className="w-full space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight">Historial de Viáticos</h1>
            <Dialog>
                <DialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                        <Info className="h-5 w-5 text-muted-foreground" />
                    </Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Historial de Viáticos</DialogTitle>
                        <DialogDescription>
                            Consulta y gestiona todas las solicitudes de viáticos.
                        </DialogDescription>
                    </DialogHeader>
                     <DialogFooter>
                        <DialogClose asChild>
                            <Button type="button">Cerrar</Button>
                        </DialogClose>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
        <Button asChild>
          <Link href="/financiera">
            <PlusCircle className="mr-2 h-4 w-4" /> Nuevo Viático
          </Link>
        </Button>
      </header>

      {viaticos.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">No hay viáticos procesados en el historial.</p>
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
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {viaticos.map((viatico) => (
                  <TableRow key={viatico.consecutivo || viatico.id}>
                    <TableCell className="font-medium">{viatico.consecutivo || 'N/A'}</TableCell>
                    <TableCell>
                      {viatico.fecha ? format(new Date(viatico.fecha), "dd 'de' MMM, yyyy", { locale: es }) : 'N/A'}
                    </TableCell>
                    <TableCell>{viatico.nombreTrabajador || 'N/A'}</TableCell>
                    <TableCell>{formatCurrency(calculateTotal(viatico.items))}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn(statusColors[viatico.status || 'Pendiente'])}>
                          {viatico.status || 'Pendiente'}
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
                            <Link href={`/financiera/viaticos/${viatico.id}`}>
                              <Eye className="mr-2 h-4 w-4" /> Ver
                            </Link>
                          </DropdownMenuItem>
                          {viatico.status === 'Rechazado' && (
                            <DropdownMenuItem asChild>
                              <Link href={`/financiera/viaticos/${viatico.id}/edit`}>
                                <Pencil className="mr-2 h-4 w-4" /> Editar
                              </Link>
                            </DropdownMenuItem>
                          )}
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
