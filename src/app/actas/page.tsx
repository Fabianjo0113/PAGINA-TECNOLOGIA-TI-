
"use client";

import { getActas, findActas } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from '@/components/ui/card';
import { PlusCircle, Info, Search, Loader2, Wrench, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect, useCallback, useMemo } from 'react';
import type { ActaData } from '@/lib/schema';
import { ActasList } from '@/components/actas-list'; 
import ActasListLoading from './loading';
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
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useRouter } from 'next/navigation';


type SearchResult = (ActaData & { id: string })[] | null;

export default function ActasListPage() {
  const [allActas, setAllActas] = useState<(ActaData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<SearchResult | undefined>(undefined);
  const { toast } = useToast();
  const router = useRouter();


  const fetchAllActas = useCallback(async () => {
    setLoading(true);
    const actas = await getActas();
    setAllActas(actas);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAllActas();
  }, [fetchAllActas]);

  const handleSearch = async () => {
      setIsSearching(true);
      setSearchResult(undefined);
      try {
          if (!searchTerm.trim()) {
              toast({ title: "Campo vacío", description: "Ingrese un serial, cédula o consecutivo.", variant: "destructive" });
              setIsSearching(false);
              return;
          }
          const results = await findActas(searchTerm);
          setSearchResult(results);
          if (!results || results.length === 0) {
              toast({ title: "No encontrado", description: "No se encontraron actas con ese criterio de búsqueda.", variant: "default" });
          }
      } catch (error) {
          console.error("Search error:", error);
          toast({ title: "Error", description: "Ocurrió un error durante la búsqueda.", variant: "destructive" });
      } finally {
          setIsSearching(false);
      }
  };
  
  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Enter') {
          handleSearch();
      }
  };

  const handleCreateActaFromActa = (actaId: string) => {
      router.push(`/actas/${actaId}/edit`);
  };
  
  const handleClear = () => {
    setSearchTerm('');
    setSearchResult(undefined);
  };
  
  const renderResult = () => {
      if (isSearching) {
          return (
              <div className="text-center p-8">
                  <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                  <p className="mt-2 text-muted-foreground">Buscando...</p>
              </div>
          );
      }
      
      if (searchResult === undefined) {
           return <ActasList actas={allActas} />;
      }

      if (searchResult === null || searchResult.length === 0) {
          return (
              <Card className="animate-in fade-in-50 mt-6">
                   <CardContent className="text-center py-10">
                      <p className="text-muted-foreground mb-4">No se encontraron resultados para su búsqueda.</p>
                      <Button asChild>
                          <Link href={`/crear-acta?cedula=${searchTerm}`}>
                              <PlusCircle className="mr-2 h-4 w-4" />
                              Crear Nueva Acta en Blanco
                          </Link>
                      </Button>
                  </CardContent>
              </Card>
          );
      }

      return (
          <Card className="animate-in fade-in-50 mt-6">
              <CardHeader>
                  <CardTitle>Resultados de la Búsqueda ({searchResult.length})</CardTitle>
                  <CardDescription>Selecciona una para crear un nuevo mantenimiento a partir de sus datos.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                 <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Consecutivo</TableHead>
                            <TableHead>Fecha</TableHead>
                            <TableHead>Serial Principal</TableHead>
                            <TableHead>Usuario</TableHead>
                            <TableHead>Sede</TableHead>
                            <TableHead className="text-right">Acción</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {searchResult.map(item => {
                            const mainEquipment = Array.isArray(item.equipos)
                              ? item.equipos.find(e => e.tipo === 'ESCRITORIO' || e.tipo === 'PORTATIL')
                              : null;
                            return (
                                <TableRow key={item.consecutivo || item.id} className="hover:bg-muted/50">
                                    <TableCell className="font-medium">{item.consecutivo}</TableCell>
                                    <TableCell>{item.fechaMantenimiento ? format(new Date(item.fechaMantenimiento), "PPP", { locale: es }) : 'N/A'}</TableCell>
                                    <TableCell>{mainEquipment?.serial || 'N/A'}</TableCell>
                                    <TableCell>{item.nombreUsuario}</TableCell>
                                    <TableCell>{item.sede}</TableCell>
                                    <TableCell className="text-right">
                                        <Button size="sm" onClick={() => handleCreateActaFromActa(item.id)}>
                                            <Wrench className="mr-2 h-4 w-4"/> Crear desde esta Acta
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            )
                        })}
                    </TableBody>
                 </Table>
              </CardContent>
          </Card>
      );
  }


  return (
    <div className="w-full space-y-6">
      <header
        className="relative w-full h-52 bg-gray-100 dark:bg-gray-800/50 rounded-lg overflow-hidden flex flex-col justify-center items-center text-center p-4"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-white/30 to-transparent dark:from-black/30"></div>
        <Wrench className="h-16 w-16 text-primary/70 mb-4 z-10" />
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground z-10">
          Gestión de Actas de Mantenimiento
        </h1>
        <p className="text-muted-foreground max-w-2xl z-10">Busca un acta por serial, cédula o consecutivo para reutilizar la información, o explora el historial completo a continuación.</p>
        <div className="absolute bottom-4 right-4 z-10">
            <Button asChild>
                <Link href="/crear-acta" passHref>
                    <PlusCircle className="mr-2 h-4 w-4" /> Nueva Acta en Blanco
                </Link>
            </Button>
        </div>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Búsqueda y Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-grow">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input 
                placeholder="Buscar por serial, cédula o consecutivo..." 
                value={searchTerm} 
                onChange={(e) => setSearchTerm(e.target.value)} 
                onKeyDown={handleKeyDown} 
                className="pl-10 h-11"
              />
            </div>
            <Button onClick={handleSearch} disabled={isSearching} className="w-full sm:w-auto h-11">
                {isSearching && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Buscar en Actas
            </Button>
            <Button variant="outline" onClick={handleClear} className="w-full sm:w-auto h-11">Limpiar Búsqueda</Button>
          </div>
        </CardContent>
      </Card>
      
      {loading ? (
        <div className="p-8 text-center text-muted-foreground flex items-center justify-center h-64">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Cargando actas...
        </div>
      ) : renderResult()}
    </div>
  );
}
