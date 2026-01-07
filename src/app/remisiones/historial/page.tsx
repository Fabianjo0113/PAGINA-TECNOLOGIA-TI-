
"use client";

import { getRemisiones } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Eye, FilePlus, MoreHorizontal, Truck, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, useMemo, useCallback } from 'react';
import { type RemisionData } from '@/lib/schema';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { PageHeader } from '@/components/page-header';
import { useAuth } from '@/hooks/use-auth';
import { AppShell } from '@/components/app-shell';

const statusColors: { [key in RemisionData['estado']]: string } = {
  Pendiente: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  Recibido: 'bg-green-100 text-green-800 border-green-200',
};

function HistorialRemisionesPageComponent() {
  const [remisiones, setRemisiones] = useState<(RemisionData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const { user, userProfile } = useAuth();

  const fetchRemisiones = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const data = await getRemisiones({
      userId: user.uid,
      userRoles: Array.isArray(userProfile?.role) ? userProfile!.role : [userProfile!.role || ''],
      userName: userProfile?.displayName || ''
    });
    setRemisiones(data);
    setLoading(false);
  }, [user, userProfile]);

  useEffect(() => {
    fetchRemisiones();
  }, [fetchRemisiones]);

  if (loading) {
    return (
        <div className="flex justify-center items-center h-64">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <PageHeader 
        title="Historial de Remisiones"
        description="Consulta todas las guías de remisión generadas en el sistema."
      >
        <Button asChild className="bg-[#2a2a2a] text-white hover:bg-gray-700">
          <Link href="/remisiones">
            <FilePlus className="mr-2 h-4 w-4" /> Nueva Remisión
          </Link>
        </Button>
      </PageHeader>
      
      {remisiones.length === 0 ? (
        <Card>
          <CardContent className="pt-10 text-center text-muted-foreground">
            <Truck className="mx-auto h-12 w-12" />
            <h3 className="mt-4 text-lg font-semibold">No hay remisiones</h3>
            <p className="mt-2 text-sm">Aún no se han generado guías de remisión.</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Consecutivo</TableHead>
                  <TableHead className="text-xs">Fecha</TableHead>
                  <TableHead className="text-xs">Origen</TableHead>
                  <TableHead className="text-xs">Destino</TableHead>
                  <TableHead className="text-xs">Estado</TableHead>
                  <TableHead className="text-right text-xs">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {remisiones.map((remision) => (
                  <TableRow key={remision.id} className="text-xs">
                    <TableCell className="font-medium">{remision.consecutivo}</TableCell>
                    <TableCell>{remision.fechaSolicitud ? format(new Date(remision.fechaSolicitud as string), 'dd/MM/yyyy') : 'N/A'}</TableCell>
                    <TableCell>{remision.origen}</TableCell>
                    <TableCell>{remision.destino}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn("text-xs", statusColors[remision.estado])}>{remision.estado}</Badge>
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
                                <Eye className="mr-2 h-4 w-4" /> Ver Detalles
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

export default function HistorialRemisionesPage() {
    return (
        <AppShell>
            <HistorialRemisionesPageComponent />
        </AppShell>
    );
}
