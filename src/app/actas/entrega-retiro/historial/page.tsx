
"use client";

import { getEntregaRetiroActas } from '@/lib/actions/actas-entrega-retiro';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Eye, FilePlus, MoreHorizontal } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { EntregaRetiroActaData } from '@/lib/schema';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PageHeader } from '@/components/page-header';
import { AppShell } from '@/components/app-shell';

function HistorialEntregaRetiroPageComponent() {
  const [actas, setActas] = useState<(EntregaRetiroActaData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchActas = async () => {
    setLoading(true);
    const data = await getEntregaRetiroActas();
    setActas(data);
    setLoading(false);
  }

  useEffect(() => {
    fetchActas();
  }, []);

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Historial de Actas de Entrega/Retiro"
        description="Consulta y gestiona todas las actas de entrega y retiro de equipos."
      >
        <Button asChild className="bg-[#2a2a2a] text-white hover:bg-gray-700">
          <Link href="/entrega-retiro-equipos">
            <FilePlus className="mr-2 h-4 w-4" /> Nueva Acta
          </Link>
        </Button>
      </PageHeader>
      
      <Card>
        <CardContent className="p-0">
          <div className="table-responsive">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Consecutivo</TableHead>
                  <TableHead>Fecha Creación</TableHead>
                  <TableHead>Usuario</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={6} className="h-24 text-center">Cargando...</TableCell></TableRow>
                ) : actas.length > 0 ? (
                  actas.map((acta) => (
                    <TableRow key={acta.id}>
                      <TableCell className="font-medium">{acta.consecutivo}</TableCell>
                      <TableCell>{acta.fechaCreacion ? format(new Date(acta.fechaCreacion as string), 'dd/MM/yyyy') : 'N/A'}</TableCell>
                      <TableCell>{acta.nombreUsuario}</TableCell>
                      <TableCell>
                        <Badge variant={acta.tipoActa === 'ENTREGA' ? 'default' : 'secondary'}>{acta.tipoActa}</Badge>
                      </TableCell>
                      <TableCell>{/* Placeholder for status if it exists */}</TableCell>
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
                               <Link href={`/actas/entrega-retiro/${acta.id}`}>
                                  <Eye className="mr-2 h-4 w-4" /> Ver Detalles
                              </Link>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">No se encontraron actas.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function HistorialEntregaRetiroPage() {
    return (
        <AppShell>
            <HistorialEntregaRetiroPageComponent />
        </AppShell>
    )
}
