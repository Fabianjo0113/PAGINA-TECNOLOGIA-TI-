
"use client";

import { useState, useMemo } from 'react';
import type { ActaData } from '@/lib/schema';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Eye, Pencil, Search, Info } from 'lucide-react';
import Link from 'next/link';
import { format, addMonths, isPast, differenceInDays } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";

interface ActasListProps {
  actas: (ActaData & { id: string })[];
}

export function ActasList({ actas }: ActasListProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredActas = useMemo(() => {
    if (!searchTerm.trim()) {
      return actas;
    }
    const lowercasedTerm = searchTerm.toLowerCase();
    return actas.filter(acta => 
      acta.consecutivo?.toLowerCase().includes(lowercasedTerm) ||
      acta.nombreUsuario?.toLowerCase().includes(lowercasedTerm) ||
      acta.cedula?.toLowerCase().includes(lowercasedTerm) ||
      acta.sede?.toLowerCase().includes(lowercasedTerm) ||
      (acta.equipos && acta.equipos.some(eq => eq.serial?.toLowerCase().includes(lowercasedTerm)))
    );
  }, [actas, searchTerm]);

  const getStatus = (fechaCreacion: Date | string | undefined) => {
    if (!fechaCreacion) {
      return { text: 'N/A', variant: 'outline' as const, colorClass: 'bg-gray-400' };
    }
    const fecha = new Date(fechaCreacion);
    const proximoMantenimiento = addMonths(fecha, 6);
    const hoy = new Date();
    const diasParaVencer = differenceInDays(proximoMantenimiento, hoy);
    const proximoMantenimientoStr = format(proximoMantenimiento, 'dd/MM/yyyy');

    if (isPast(proximoMantenimiento)) {
      return { text: 'Vencido', variant: 'destructive' as const, date: proximoMantenimientoStr, colorClass: 'bg-red-500' };
    }
    if (diasParaVencer <= 30) {
      return { text: 'Próximo', variant: 'secondary' as const, date: proximoMantenimientoStr, colorClass: 'bg-yellow-400' };
    }
    return { text: 'OK', variant: 'outline' as const, date: proximoMantenimientoStr, colorClass: 'bg-green-500' };
  };

  const badgeClassMap = {
    destructive: 'bg-red-100 text-red-800 border-transparent hover:bg-red-200',
    secondary: 'bg-yellow-100 text-yellow-800 border-transparent hover:bg-yellow-200',
    outline: 'bg-green-100 text-green-800 border-green-200 hover:bg-green-200',
  };

  return (
    <Card>
      <CardHeader>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input 
            placeholder="Filtrar por consecutivo, usuario, cédula, sede o serial..." 
            value={searchTerm} 
            onChange={(e) => setSearchTerm(e.target.value)} 
            className="pl-10 h-11"
          />
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {filteredActas.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            No se encontraron actas que coincidan con la búsqueda.
          </div>
        ) : (
          <ScrollArea className="w-full whitespace-nowrap">
            <div className="max-h-[60vh] overflow-y-auto">
              <Table className="min-w-full">
                <TableHeader className="sticky top-0 bg-card z-10">
                  <TableRow>
                    <TableHead className="w-[120px]">Consecutivo</TableHead>
                    <TableHead className="w-[150px]">Fecha Creación</TableHead>
                    <TableHead className="w-[200px]">Próximo Mant.</TableHead>
                    <TableHead className="w-[200px]">Usuario</TableHead>
                    <TableHead className="w-[120px]">Cédula</TableHead>
                    <TableHead className="w-[150px]">Sede</TableHead>
                    <TableHead className="sticky right-0 bg-card z-20 text-right w-[200px]">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredActas.map((acta, index) => {
                    const status = getStatus(acta.fechaCreacion);
                    const badgeClass = badgeClassMap[status.variant] || '';
                    return (
                      <TableRow key={acta.id || index}>
                        <TableCell>{acta.consecutivo || 'N/A'}</TableCell>
                        <TableCell>
                          {acta.fechaCreacion ? format(new Date(acta.fechaCreacion), 'dd/MM/yyyy HH:mm') : 'N/A'}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className={cn('h-3 w-3 rounded-full', status.colorClass)} title={status.text} />
                            <span>{status.date}</span>
                            <Badge variant={status.variant} className={badgeClass}>{status.text}</Badge>
                          </div>
                        </TableCell>
                        <TableCell>{acta.nombreUsuario || 'N/A'}</TableCell>
                        <TableCell>{acta.cedula || 'N/A'}</TableCell>
                        <TableCell>{acta.sede || 'N/A'}</TableCell>
                        <TableCell className="sticky right-0 bg-card z-10 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button variant="outline" size="sm" asChild>
                              <Link href={`/actas/${acta.id}`}>
                                <Eye className="mr-2 h-4 w-4" /> Ver
                              </Link>
                            </Button>
                            <Button variant="outline" size="sm" asChild>
                              <Link href={`/actas/${acta.id}/edit`}>
                                <Pencil className="mr-2 h-4 w-4" /> Editar
                              </Link>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
