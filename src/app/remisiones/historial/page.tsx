
"use client";

import { getRemisiones } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Eye, PlusCircle, Info, MoreHorizontal, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { RemisionData } from '@/lib/schema';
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
import { useEffect, useState } from 'react';

const statusColors: { [key in NonNullable<RemisionData['estado']>]: string } = {
  Pendiente: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  Recibido: 'bg-green-100 text-green-800 border-green-200',
};

export default function RemisionesHistorialPage() {
  const [remisiones, setRemisiones] = useState<(RemisionData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchRemisiones() {
      const data = await getRemisiones();
      setRemisiones(data);
      setLoading(false);
    }
    fetchRemisiones();
  }, []);

  return (
    <div className="w-full space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight">Historial de Remisiones</h1>
            <Dialog>
                <DialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                        <Info className="h-5 w-5 text-muted-foreground" />
                    </Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Historial de Remisiones</DialogTitle>
                        <DialogDescription>
                            Consulta y gestiona todas las remisiones generadas.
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
          <Link href="/remisiones">
            <PlusCircle className="mr-2 h-4 w-4" /> Nueva Remisión
          </Link>
        </Button>
      </header>

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : remisiones.length === 0 ? (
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
                       <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Abrir menú</span>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                             <Link href={`/remisiones/${remision.id}`}>
                              <Eye className="mr-2 h-4 w-4" /> Ver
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
