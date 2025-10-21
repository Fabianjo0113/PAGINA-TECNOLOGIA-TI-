
"use client";

import { useState, useMemo, useEffect } from 'react';
import type { ActaData } from '@/lib/schema';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Eye, Pencil, Search } from 'lucide-react';
import Link from 'next/link';
import { format, addMonths, isPast, differenceInDays } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';

interface ActasListProps {
  actas: (ActaData & { id: string })[];
}

type SortConfig = {
  key: keyof ActaData;
  direction: 'ascending' | 'descending';
} | null;

export function ActasList({ actas }: ActasListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState<SortConfig | null>(null);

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

  const sortedAndFilteredActas = useMemo(() => {
    let sortableItems = [...actas];
    if (searchTerm.trim()) {
      const lowercasedTerm = searchTerm.toLowerCase();
      sortableItems = sortableItems.filter(acta => 
        acta.consecutivo?.toLowerCase().includes(lowercasedTerm) ||
        acta.nombreUsuario?.toLowerCase().includes(lowercasedTerm) ||
        acta.cedula?.includes(searchTerm) || // Corrected: Search directly without toLowerCase
        acta.sede?.toLowerCase().includes(lowercasedTerm) ||
        (Array.isArray(acta.equipos) && acta.equipos.some(eq => eq.serial?.toLowerCase().includes(lowercasedTerm)))
      );
    }
    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        const aValue = a[sortConfig.key];
        const bValue = b[sortConfig.key];

        if (aValue === null || aValue === undefined) return 1;
        if (bValue === null || bValue === undefined) return -1;
        
        let comparison = 0;
        if (typeof aValue === 'string' && typeof bValue === 'string') {
            comparison = aValue.localeCompare(bValue);
        } else if (aValue instanceof Date && bValue instanceof Date) {
            comparison = aValue.getTime() - bValue.getTime();
        } else if (typeof aValue === 'number' && typeof bValue === 'number') {
            comparison = aValue - bValue;
        }

        return sortConfig.direction === 'ascending' ? comparison : -comparison;
      });
    }
    return sortableItems;
  }, [actas, searchTerm, sortConfig]);

  const requestSort = (key: keyof ActaData) => {
    let direction: 'ascending' | 'descending' = 'ascending';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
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
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
                placeholder="Filtrar por consecutivo, usuario, etc..." 
                value={searchTerm} 
                onChange={(e) => setSearchTerm(e.target.value)} 
                className="pl-8 max-w-sm"
            />
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="w-full whitespace-nowrap">
            <div className="max-h-[60vh] overflow-y-auto">
                <Table className="min-w-full table-fixed">
                    <TableHeader className="sticky top-0 bg-card z-10">
                    <TableRow>
                        <TableHead className="w-[150px]">
                        <Button variant="ghost" onClick={() => requestSort('consecutivo')}>
                            Consecutivo
                        </Button>
                        </TableHead>
                        <TableHead className="w-[180px]">
                        <Button variant="ghost" onClick={() => requestSort('fechaCreacion')}>
                            Fecha Creación
                        </Button>
                        </TableHead>
                        <TableHead className="w-[220px]">Próximo Mant.</TableHead>
                        <TableHead className="w-[250px] truncate max-w-[200px]">
                        <Button variant="ghost" onClick={() => requestSort('nombreUsuario')}>
                            Usuario
                        </Button>
                        </TableHead>
                        <TableHead className="w-[150px]">
                        <Button variant="ghost" onClick={() => requestSort('cedula')}>
                            Cédula
                        </Button>
                        </TableHead>
                        <TableHead className="w-[180px] truncate max-w-[200px]">
                        <Button variant="ghost" onClick={() => requestSort('sede')}>
                            Sede
                        </Button>
                        </TableHead>
                        <TableHead className="sticky right-0 bg-card z-20 text-right w-[200px] p-4">Acciones</TableHead>
                    </TableRow>
                    </TableHeader>
                    <TableBody>
                    {sortedAndFilteredActas.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={7} className="h-24 text-center">
                                No se encontraron resultados.
                            </TableCell>
                        </TableRow>
                    ) : (
                        sortedAndFilteredActas.map((acta, index) => {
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
                                <span className="min-w-[80px]">{status.date}</span>
                                <Badge variant={status.variant} className={badgeClass}>{status.text}</Badge>
                                </div>
                            </TableCell>
                            <TableCell className="truncate max-w-[200px]">{acta.nombreUsuario || 'N/A'}</TableCell>
                            <TableCell>{acta.cedula || 'N/A'}</TableCell>
                            <TableCell className="truncate max-w-[200px]">{acta.sede || 'N/A'}</TableCell>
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
                        })
                    )}
                    </TableBody>
                </Table>
            </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
