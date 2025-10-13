
"use client";

import { useState, useMemo, useEffect } from 'react';
import type { ActaData } from '@/lib/schema';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Eye, Pencil, Search, ArrowUpDown } from 'lucide-react';
import Link from 'next/link';
import { format, addMonths, isPast, differenceInDays } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { DataTableViewOptions } from '@/components/data-table-view-options';
import { DataTableFacetedFilter } from '@/components/data-table-faceted-filter';
import type { Column } from "@tanstack/react-table"


interface ActasListProps {
  actas: (ActaData & { id: string })[];
}

type SortConfig = {
  key: keyof (ActaData & { status?: string });
  direction: 'ascending' | 'descending';
} | null;

const columnsConfig = {
  consecutivo: { label: "Consecutivo" },
  fechaCreacion: { label: "Fecha Creación" },
  status: { label: "Próximo Mant." },
  nombreUsuario: { label: "Usuario" },
  cedula: { label: "Cédula" },
  sede: { label: "Sede" },
};

const statusOptions = [
    { value: 'OK', label: 'OK' },
    { value: 'Próximo', label: 'Próximo' },
    { value: 'Vencido', label: 'Vencido' },
];

export function ActasList({ actas }: ActasListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState<SortConfig>(null);
  const [columnVisibility, setColumnVisibility] = useState<Record<string, boolean>>(
    Object.keys(columnsConfig).reduce((acc, key) => ({ ...acc, [key]: true }), {})
  );
  const [statusFilter, setStatusFilter] = useState<string[]>([]);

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
    let sortableItems = [...actas].map(acta => ({
        ...acta,
        status: getStatus(acta.fechaCreacion).text
    }));

    // General text search
    if (searchTerm.trim()) {
        const lowercasedTerm = searchTerm.toLowerCase();
        sortableItems = sortableItems.filter(acta => 
          acta.consecutivo?.toLowerCase().includes(lowercasedTerm) ||
          acta.nombreUsuario?.toLowerCase().includes(lowercasedTerm) ||
          acta.cedula?.toLowerCase().includes(lowercasedTerm) ||
          acta.sede?.toLowerCase().includes(lowercasedTerm) ||
          (acta.equipos && acta.equipos.some(eq => eq.serial?.toLowerCase().includes(lowercasedTerm)))
        );
    }
    
    // Faceted filter for status
    if (statusFilter.length > 0) {
        sortableItems = sortableItems.filter(acta => 
            statusFilter.includes(acta.status)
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
  }, [actas, searchTerm, sortConfig, statusFilter]);

  const requestSort = (key: keyof (ActaData & { status: string })) => {
    let direction: 'ascending' | 'descending' = 'ascending';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };
  
  const getSortIndicator = (key: string) => {
    if (!sortConfig || sortConfig.key !== key) {
        return <ArrowUpDown className="ml-2 h-4 w-4" />;
    }
    return sortConfig.direction === 'ascending' ? ' ▲' : ' ▼';
  };

  const badgeClassMap = {
    destructive: 'bg-red-100 text-red-800 border-transparent hover:bg-red-200',
    secondary: 'bg-yellow-100 text-yellow-800 border-transparent hover:bg-yellow-200',
    outline: 'bg-green-100 text-green-800 border-green-200 hover:bg-green-200',
  };

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex flex-col sm:flex-row gap-2 w-full">
            <div className="relative flex-grow w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input 
                    placeholder="Filtrar por consecutivo, usuario, etc..." 
                    value={searchTerm} 
                    onChange={(e) => setSearchTerm(e.target.value)} 
                    className="pl-10 h-11 w-full"
                />
            </div>
            <DataTableFacetedFilter
                title="Estado"
                options={statusOptions}
                selectedValues={statusFilter}
                onSelectedValuesChange={setStatusFilter}
            />
        </div>
        <DataTableViewOptions
            columns={columnsConfig}
            columnVisibility={columnVisibility}
            setColumnVisibility={setColumnVisibility}
        />
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="w-full whitespace-nowrap">
          <Table className="min-w-full table-fixed">
            <TableHeader className="sticky top-0 bg-card z-10">
              <TableRow>
                 {columnVisibility.consecutivo && <TableHead className="w-[150px]"><Button variant="ghost" onClick={() => requestSort('consecutivo')}>Consecutivo{getSortIndicator('consecutivo')}</Button></TableHead>}
                 {columnVisibility.fechaCreacion && <TableHead className="w-[180px]"><Button variant="ghost" onClick={() => requestSort('fechaCreacion')}>Fecha Creación{getSortIndicator('fechaCreacion')}</Button></TableHead>}
                 {columnVisibility.status && <TableHead className="w-[220px]"><Button variant="ghost" onClick={() => requestSort('status')}>Próximo Mant.{getSortIndicator('status')}</Button></TableHead>}
                 {columnVisibility.nombreUsuario && <TableHead className="w-[250px]"><Button variant="ghost" onClick={() => requestSort('nombreUsuario')}>Usuario{getSortIndicator('nombreUsuario')}</Button></TableHead>}
                 {columnVisibility.cedula && <TableHead className="w-[150px]"><Button variant="ghost" onClick={() => requestSort('cedula')}>Cédula{getSortIndicator('cedula')}</Button></TableHead>}
                 {columnVisibility.sede && <TableHead className="w-[180px]"><Button variant="ghost" onClick={() => requestSort('sede')}>Sede{getSortIndicator('sede')}</Button></TableHead>}
                <TableHead className="sticky right-0 bg-card z-20 text-right w-[200px] p-4">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="h-[55vh] overflow-y-auto">
              {sortedAndFilteredActas.length === 0 ? (
                <TableRow>
                    <TableCell colSpan={Object.values(columnVisibility).filter(v => v).length + 1} className="h-24 text-center">
                        No se encontraron resultados.
                    </TableCell>
                </TableRow>
              ) : (
                sortedAndFilteredActas.map((acta, index) => {
                  const status = getStatus(acta.fechaCreacion);
                  const badgeClass = badgeClassMap[status.variant] || '';
                  return (
                    <TableRow key={acta.id || index}>
                      {columnVisibility.consecutivo && <TableCell className="truncate">{acta.consecutivo || 'N/A'}</TableCell>}
                      {columnVisibility.fechaCreacion && <TableCell>
                        {acta.fechaCreacion ? format(new Date(acta.fechaCreacion), 'dd/MM/yyyy HH:mm') : 'N/A'}
                      </TableCell>}
                       {columnVisibility.status && <TableCell>
                        <div className="flex items-center gap-2">
                          <span className={cn('h-3 w-3 rounded-full', status.colorClass)} title={status.text} />
                          <span className="min-w-[80px]">{status.date}</span>
                          <Badge variant={status.variant} className={badgeClass}>{status.text}</Badge>
                        </div>
                      </TableCell>}
                      {columnVisibility.nombreUsuario && <TableCell className="truncate max-w-[200px]">{acta.nombreUsuario || 'N/A'}</TableCell>}
                      {columnVisibility.cedula && <TableCell>{acta.cedula || 'N/A'}</TableCell>}
                      {columnVisibility.sede && <TableCell className="truncate max-w-[150px]">{acta.sede || 'N/A'}</TableCell>}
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
        </ScrollArea>
        <ScrollBar orientation="horizontal" />
      </CardContent>
    </Card>
  );
}
