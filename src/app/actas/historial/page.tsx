
"use client";

import { getActas } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Eye, Loader2, Search, PlusCircle, Wrench, PackageOpen } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect, useMemo } from 'react';
import type { ActaData } from '@/lib/schema';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useRouter } from 'next/navigation';

export default function ActasHistorialPage() {
  const [allActas, setAllActas] = useState<(ActaData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [quickSearchTerm, setQuickSearchTerm] = useState('');
  const router = useRouter();

  useEffect(() => {
    async function fetchAllActas() {
      setLoading(true);
      try {
        const actas = await getActas();
        setAllActas(actas);
      } catch (error) {
        console.error("Error fetching actas:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchAllActas();
  }, []);

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickSearchTerm.trim()) {
      router.push(`/crear-acta?cedula=${quickSearchTerm.trim()}`);
    }
  }

  const filteredData = useMemo(() => {
    if (!searchTerm) return allActas;
    const lowercasedFilter = searchTerm.toLowerCase();
    return allActas.filter(acta =>
      (acta.consecutivo || '').toLowerCase().includes(lowercasedFilter) ||
      (acta.nombreUsuario || '').toLowerCase().includes(lowercasedFilter) ||
      (acta.cedula || '').toLowerCase().includes(lowercasedFilter) ||
      (acta.sede || '').toLowerCase().includes(lowercasedFilter)
    );
  }, [allActas, searchTerm]);

  return (
    <div className="w-full space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Gestión de Actas y Mantenimiento</h1>
        <p className="text-muted-foreground">
          Consulta el historial de mantenimientos o busca un equipo para iniciar una nueva acta.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Búsqueda Rápida para Nueva Acta</CardTitle>
          <CardDescription>Ingresa la cédula del usuario o el serial del equipo para cargar sus datos en un nuevo formato de acta de mantenimiento.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleQuickSearch} className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-grow">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Buscar por cédula de usuario o serial de equipo..."
                value={quickSearchTerm}
                onChange={(e) => setQuickSearchTerm(e.target.value)}
                className="pl-10 h-11"
              />
            </div>
            <Button type="submit" className="w-full sm:w-auto h-11">
              <Wrench className="mr-2 h-4 w-4" /> Crear Acta desde Búsqueda
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/crear-acta">
              <PlusCircle className="mr-2 h-4 w-4" /> Nueva Acta en Blanco
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/entrega-retiro-equipos">
              <PackageOpen className="mr-2 h-4 w-4" /> Acta Entrega/Retiro
            </Link>
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Historial de Actas de Mantenimiento</CardTitle>
           <div className="relative pt-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Filtrar historial..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 h-10 w-full max-w-sm"
              />
            </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center p-8 text-muted-foreground flex items-center justify-center h-64">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Cargando actas...
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Consecutivo</TableHead>
                    <TableHead>Fecha Creación</TableHead>
                    <TableHead>Usuario</TableHead>
                    <TableHead>Cédula</TableHead>
                    <TableHead>Sede</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredData.length > 0 ? (
                    filteredData.map((acta, index) => (
                      <TableRow key={acta.id || `acta-${index}`}>
                        <TableCell className="font-medium">{acta.consecutivo}</TableCell>
                        <TableCell>{acta.fechaCreacion ? format(new Date(acta.fechaCreacion), 'dd/MM/yyyy HH:mm', { locale: es }) : 'N/A'}</TableCell>
                        <TableCell>{acta.nombreUsuario}</TableCell>
                        <TableCell>{acta.cedula}</TableCell>
                        <TableCell>{acta.sede}</TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" variant="outline" asChild>
                            <Link href={`/actas/${acta.id}/preview`}><Eye className="mr-2 h-4 w-4"/>Ver</Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="h-24 text-center">No se encontraron actas que coincidan con la búsqueda.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

    
