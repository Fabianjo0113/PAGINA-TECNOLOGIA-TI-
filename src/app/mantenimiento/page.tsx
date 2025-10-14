
"use client";

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Search, Wrench, PlusCircle, CheckCircle, Info } from 'lucide-react';
import { findActas } from '@/lib/actions';
import type { ActaData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';


type SearchResult = (ActaData & { id: string })[] | null;

export default function MantenimientoSearchPage() {
    const [searchTerm, setSearchTerm] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [searchResult, setSearchResult] = useState<SearchResult | undefined>(undefined);
    const { toast } = useToast();
    const router = useRouter();

    const handleSearch = async () => {
        setIsLoading(true);
        setSearchResult(undefined);
        try {
            if (!searchTerm.trim()) {
                toast({ title: "Campo vacío", description: "Ingrese un serial, cédula o consecutivo.", variant: "destructive" });
                setIsLoading(false);
                return;
            }
            const results = await findActas(searchTerm);
            setSearchResult(results); // Always set results, even if empty
            
            if (!results || results.length === 0) {
                toast({ title: "No encontrado", description: "No se encontraron actas con ese criterio de búsqueda.", variant: "default" });
            }
        } catch (error) {
            console.error("Search error:", error);
            toast({ title: "Error", description: "Ocurrió un error durante la búsqueda.", variant: "destructive" });
        } finally {
            setIsLoading(false);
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
        if (searchResult === undefined) {
             return (
                <div className="text-center text-muted-foreground py-12 border-2 border-dashed rounded-lg mt-6">
                    <Wrench className="h-12 w-12 mx-auto mb-4 text-primary/30" />
                    <p className="font-semibold">Realiza una búsqueda para empezar</p>
                    <p className="text-sm">Encuentra un acta para reutilizar sus datos y agilizar tu trabajo.</p>
                </div>
            );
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

        const items = searchResult as (ActaData & { id: string })[];
        return (
            <Card className="animate-in fade-in-50 mt-6">
                <CardHeader>
                    <CardTitle>Resultados de la Búsqueda</CardTitle>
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
                          {items.map(item => {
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
            <header className="space-y-1">
                <h1 className="text-2xl font-bold tracking-tight">Crear/Buscar Acta</h1>
            </header>

            <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-grow flex items-center">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input 
                    placeholder="Buscar por serial, cédula o consecutivo..." 
                    value={searchTerm} 
                    onChange={(e) => setSearchTerm(e.target.value)} 
                    onKeyDown={handleKeyDown} 
                    className="pl-10 h-11"
                  />
                  <Dialog>
                    <DialogTrigger asChild>
                       <Button variant="ghost" size="icon" className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8">
                          <Info className="h-5 w-5 text-muted-foreground" />
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Información de Búsqueda</DialogTitle>
                            <DialogDescription>
                                Busca un acta por número de serial, cédula o consecutivo para reutilizar la información en un nuevo mantenimiento.
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <DialogClose asChild>
                                <Button type="button">Cerrar</Button>
                            </DialogClose>
                        </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
                <Button onClick={handleSearch} disabled={isLoading} className="w-full sm:w-auto h-11">
                    {isLoading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            <span>Buscando...</span>
                        </>
                    ) : (
                        "Buscar en Actas"
                    )}
                </Button>
                <Button variant="outline" onClick={handleClear} className="w-full sm:w-auto h-11">Limpiar</Button>
            </div>

            {searchResult !== undefined && !isLoading && (
                <div className="text-sm font-medium text-muted-foreground animate-in fade-in-50 flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-green-500" />
                    <span>Se encontraron {searchResult?.length || 0} actas.</span>
                </div>
            )}
            
            {isLoading ? (
              <div className="text-center p-8">
                  <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                  <p className="mt-2 text-muted-foreground">Buscando...</p>
              </div>
            ) : renderResult()}
        </div>
    );
}
