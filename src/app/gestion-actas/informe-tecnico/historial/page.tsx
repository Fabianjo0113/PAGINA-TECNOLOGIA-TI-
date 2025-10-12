
"use client";

import { getInformesTecnicos } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { Eye, FilePlus } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { type InformeTecnicoData } from '@/lib/schema';
import InformeTecnicoLoading from './loading';

export default function HistorialInformesPage() {
  const [informes, setInformes] = useState<(InformeTecnicoData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      const data = await getInformesTecnicos();
      setInformes(data);
      setLoading(false);
    }
    fetchData();
  }, []);
  
  if (loading) {
    return <InformeTecnicoLoading />;
  }

  return (
    <div className="w-full space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Historial de Informes Técnicos</h1>
          <p className="text-muted-foreground">Consulta los informes técnicos generados.</p>
        </div>
        <Button asChild>
          <Link href="/gestion-actas/informe-tecnico">
            <FilePlus className="mr-2 h-4 w-4" /> Nuevo Informe
          </Link>
        </Button>
      </header>

      {informes.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">No hay informes técnicos guardados todavía.</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Consecutivo</TableHead>
                  <TableHead>Fecha Informe</TableHead>
                  <TableHead>Trabajador</TableHead>
                  <TableHead>Cédula</TableHead>
                  <TableHead>Lugar Evento</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {informes.map((informe) => (
                  <TableRow key={informe.id}>
                    <TableCell>{informe.consecutivo || 'N/A'}</TableCell>
                    <TableCell>
                      {informe.fechaInforme ? format(new Date(informe.fechaInforme), 'dd/MM/yyyy') : 'N/A'}
                    </TableCell>
                    <TableCell>{informe.nombreTrabajador || 'N/A'}</TableCell>
                    <TableCell>{informe.documentoIdentidad || 'N/A'}</TableCell>
                    <TableCell>{informe.lugarEvento || 'N/A'}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/gestion-actas/informe-tecnico/${informe.id}`}>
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
