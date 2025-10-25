
"use client";

import { findActas } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Eye, Loader2, Search } from 'lucide-react';
import Link from 'next/link';
import { useState, useMemo } from 'react';
import type { ActaData } from '@/lib/schema';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export default function SearchActasPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState<(ActaData & { id: string })[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    
    setLoading(true);
    setHasSearched(true);
    const actas = await findActas(searchTerm);
    setResults(actas);
    setLoading(false);
  };

  return (
    <div className="w-full space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Búsqueda de Actas y Equipos</CardTitle>
          <CardDescription>
            Busca por consecutivo de acta, cédula de usuario o serial de equipo para encontrar un registro específico.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-grow">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Ingresa un consecutivo, cédula o serial..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 h-11"
              />
            </div>
            <Button type="submit" className="w-full sm:w-auto h-11" disabled={loading}>
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
              Buscar
            </Button>
          </form>
        </CardContent>
      </Card>

      {hasSearched && (
        <Card>
          <CardHeader>
            <CardTitle>Resultados de la Búsqueda</CardTitle>
            <CardDescription>Se encontraron {results.length} resultado(s) para "{searchTerm}".</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center p-8 text-muted-foreground flex items-center justify-center h-64">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Buscando...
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
                    {results.length > 0 ? (
                      results.map((acta, index) => (
                        <TableRow key={acta.id || acta.consecutivo || index}>
                          <TableCell className="font-medium">{acta.consecutivo}</TableCell>
                          <TableCell>{acta.fechaCreacion ? format(new Date(acta.fechaCreacion), 'dd/MM/yyyy HH:mm', { locale: es }) : 'N/A'}</TableCell>
                          <TableCell>{acta.nombreUsuario}</TableCell>
                          <TableCell>{acta.cedula}</TableCell>
                          <TableCell>{acta.sede}</TableCell>
                          <TableCell className="text-right">
                            <Button size="sm" variant="outline" asChild>
                              <Link href={`/actas/${acta.id}`}><Eye className="mr-2 h-4 w-4"/>Ver</Link>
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
      )}
    </div>
  );
}
