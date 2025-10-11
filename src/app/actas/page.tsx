"use client";

import { getActas } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { format, addMonths, isPast, differenceInDays } from 'date-fns';
import { Eye, PlusCircle, Pencil, Search, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useState, useEffect, useCallback, useMemo } from 'react';
import type { ActaData } from '@/lib/schema';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';

export default function ActasListPage() {
  const [allActas, setAllActas] = useState<(ActaData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const fetchAllActas = useCallback(async () => {
    setLoading(true);
    const actas = await getActas();
    setAllActas(actas);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAllActas();
  }, [fetchAllActas]);

  const filteredActas = useMemo(() => {
    if (!searchTerm.trim()) {
      return allActas;
    }
    const lowercasedTerm = searchTerm.toLowerCase();
    return allActas.filter(acta => 
      acta.consecutivo?.toLowerCase().includes(lowercasedTerm) ||
      acta.nombreUsuario?.toLowerCase().includes(lowercasedTerm) ||
      acta.cedula?.toLowerCase().includes(lowercasedTerm) ||
      acta.sede?.toLowerCase().includes(lowercasedTerm) ||
      (acta.equipos && acta.equipos.some(eq => eq.serial?.toLowerCase().includes(lowercasedTerm)))
    );
  }, [allActas, searchTerm]);
  

  const getStatus = (fechaCreacion: Date | string) => {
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
    <div className="w-full space-y-6">
       <header
        className="relative w-full h-52 bg-cover bg-center rounded-lg overflow-hidden flex flex-col justify-center items-center text-white"
        style={{ backgroundImage: "url('https://i.ibb.co/sJRX9CtC/descarga-12.png')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-black/20 z-0" />
        <div className="relative z-10 text-center">
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
               Listado de Actas y Programación
            </h1>
        </div>
        <div className="absolute bottom-4 right-4 z-10">
            <Button asChild>
              <Link href="/crear-acta">
                <PlusCircle className="mr-2 h-4 w-4" /> Nueva Acta
              </Link>
            </Button>
        </div>
      </header>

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
             {loading ? (
                <div className="p-8 text-center text-muted-foreground flex items-center justify-center">
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Cargando actas...
                </div>
              ) : filteredActas.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                    No se encontraron actas que coincidan con la búsqueda.
                </div>
              ) : (
                <>
                  {/* Mobile View */}
                  <div className="md:hidden space-y-4 p-4">
                    {filteredActas.map((acta) => {
                      const status = getStatus(acta.fechaCreacion);
                      const badgeClass = badgeClassMap[status.variant] || '';
                      return (
                        <Card key={acta.consecutivo || acta.id}>
                          <CardContent className="p-4 space-y-3">
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="text-sm font-semibold">Consecutivo</p>
                                <p className="text-sm text-muted-foreground">{acta.consecutivo || 'N/A'}</p>
                              </div>
                              <Badge variant={status.variant} className={badgeClass}>{status.text}</Badge>
                            </div>
                            <div>
                              <p className="text-sm font-semibold">Usuario</p>
                              <p className="text-sm text-muted-foreground">{acta.nombreUsuario || 'N/A'}</p>
                            </div>
                            <div>
                              <p className="text-sm font-semibold">Sede</p>
                              <p className="text-sm text-muted-foreground">{acta.sede || 'N/A'}</p>
                            </div>
                             <div>
                                <p className="text-sm font-semibold">Próximo Mantenimiento</p>
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <span className={cn('h-3 w-3 rounded-full', status.colorClass)} title={status.text} />
                                    <span>{status.date}</span>
                                </div>
                            </div>
                            <div className="flex justify-end gap-2 pt-2 border-t mt-3">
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
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>

                  {/* Desktop View */}
                  <div className="hidden md:block">
                      <div className="overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Consecutivo</TableHead>
                                <TableHead>Fecha Creación</TableHead>
                                <TableHead>Próximo Mant.</TableHead>
                                <TableHead>Usuario</TableHead>
                                <TableHead>Cédula</TableHead>
                                <TableHead>Sede</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {filteredActas.map((acta) => {
                                const status = getStatus(acta.fechaCreacion);
                                const badgeClass = badgeClassMap[status.variant] || '';
                                return (
                                  <TableRow key={acta.consecutivo || acta.id}>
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
                                    <TableCell className="text-right">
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
                  </div>
                </>
            )}
          </CardContent>
      </Card>
      
    </div>
  );
}
