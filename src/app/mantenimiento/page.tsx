

"use client";

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Search, Wrench, PlusCircle, History, FileText } from 'lucide-react';
import { findLatestActaBySerial, findInventarioByCedula, findActas } from '@/lib/actions';
import type { InventarioEquipoData, ActaData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

type SearchResult = (InventarioEquipoData & { id: string })[] | (ActaData & { id: string })[] | null;


export default function MantenimientoSearchPage() {
    const [searchType, setSearchType] = useState<'cedula' | 'serial' | 'actas'>('cedula');
    const [searchTerm, setSearchTerm] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [searchResult, setSearchResult] = useState<SearchResult | undefined>(undefined); // Use undefined to distinguish from empty results
    const { toast } = useToast();
    const router = useRouter();

    const handleSearch = async () => {
        setIsLoading(true);
        setSearchResult(undefined);
        try {
            if (searchType === 'cedula') {
                 if (!searchTerm.trim()) {
                    toast({ title: "Campo vacío", description: "Por favor ingrese un número de cédula.", variant: "destructive" });
                    setIsLoading(false);
                    return;
                }
                const result = await findInventarioByCedula(searchTerm);
                setSearchResult(result);
                 if (!result || result.length === 0) {
                    toast({ title: "No encontrado", description: "No se encontraron equipos para esta cédula.", variant: "default" });
                }
            } else if (searchType === 'serial') {
                 if (!searchTerm.trim()) {
                    toast({ title: "Campo vacío", description: "Por favor ingrese un serial.", variant: "destructive" });
                    setIsLoading(false);
                    return;
                }
                const result = await findLatestActaBySerial(searchTerm);
                setSearchResult(result ? [result] : null);
                 if (!result) {
                    toast({ title: "No encontrado", description: "No se encontró ningún acta anterior con ese número de serial.", variant: "default" });
                }
            } else if (searchType === 'actas') {
                if (!searchTerm.trim()) {
                    toast({ title: "Campo vacío", description: "Ingrese un serial, cédula o consecutivo.", variant: "destructive" });
                    setIsLoading(false);
                    return;
                }
                const results = await findActas(searchTerm);
                setSearchResult(results);
                 if (!results || results.length === 0) {
                    toast({ title: "No encontrado", description: "No se encontraron actas con ese criterio de búsqueda.", variant: "default" });
                }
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

    const handleCreateActaFromInventory = (inventarioId: string) => {
        router.push(`/crear-acta?inventarioId=${inventarioId}`);
    };
    
    const handleClear = () => {
      setSearchTerm('');
      setSearchResult(undefined);
    };
    
    const renderResult = () => {
        if (searchResult === undefined) {
             return (
                <div className="text-center text-muted-foreground py-12">
                    <Wrench className="h-16 w-16 mx-auto mb-4" />
                    <p>Seleccione un filtro y realice una búsqueda para obtener resultados.</p>
                </div>
            );
        }

        if (searchResult === null || searchResult.length === 0) {
            return (
                <Card className="animate-in fade-in-50 mt-6">
                     <CardContent className="text-center py-10">
                        <p className="text-muted-foreground mb-4">No se encontraron resultados para su búsqueda.</p>
                        <Button asChild>
                            <Link href={`/crear-acta${searchType === 'cedula' && searchTerm ? `?cedula=${searchTerm}` : ''}`}>
                                <PlusCircle className="mr-2 h-4 w-4" />
                                Crear Nueva Acta
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            );
        }

        if (searchType === 'cedula' && 'numeroSerie' in searchResult[0]) {
            const items = searchResult as (InventarioEquipoData & { id: string })[];
             return (
              <Card className="animate-in fade-in-50 mt-6">
                  <CardHeader>
                      <CardTitle>Equipos Encontrados para Cédula: {searchTerm}</CardTitle>
                      <CardDescription>Se encontraron {items.length} equipos asignados a este usuario. Seleccione uno para iniciar el mantenimiento.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                      {items.map(item => (
                          <div key={item.id} className="border p-4 rounded-lg flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                              <div>
                                  <p className="font-bold">{item.nombreEquipo}</p>
                                  <p className="text-sm text-muted-foreground">Serial: {item.numeroSerie} | Ubicación: {item.ubicacion}</p>
                              </div>
                              <Button onClick={() => handleCreateActaFromInventory(item.id)}>
                                  <Wrench className="mr-2 h-4 w-4"/> Iniciar Mantenimiento
                              </Button>
                          </div>
                      ))}
                  </CardContent>
              </Card>
          );
        }

        if (searchType === 'serial' || searchType === 'actas') {
          const items = searchResult as (ActaData & { id: string })[];
          return (
              <Card className="animate-in fade-in-50 mt-6">
                  <CardHeader>
                      <CardTitle>Resultado de la Búsqueda de Actas</CardTitle>
                      <CardDescription>Se encontraron {items.length} actas que coinciden con su búsqueda.</CardDescription>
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
                                const mainEquipment = item.equipos?.find(e => e.tipo === 'ESCRITORIO' || e.tipo === 'PORTATIL');
                                return (
                                    <TableRow key={item.id}>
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
        return null;
    }

    return (
        <div className="w-full space-y-6">
             <header
                className="relative w-full h-52 bg-cover bg-center rounded-lg overflow-hidden flex flex-col justify-center items-center text-white"
                style={{ backgroundImage: "url('https://i.ibb.co/sJRX9CtC/descarga-12.png')" }}
            >
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-black/20 z-0" />
                <div className="relative z-10 text-center">
                    <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
                       Portal de Mantenimiento
                    </h1>
                </div>
            </header>
            <Card>
                 <CardHeader>
                    <CardTitle className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
                        <span>Consultar Equipo o Usuario</span>
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-4 sm:p-6 rounded-b-lg bg-muted/30">
                    <CardDescription className="mb-4">
                        Busque por cédula del responsable para ver sus equipos o por serial del equipo para ver su última acta.
                    </CardDescription>
                    
                    <Tabs value={searchType} onValueChange={(value) => setSearchType(value as any)} className="w-full">
                        <TabsList className="grid w-full grid-cols-3">
                            <TabsTrigger value="cedula">Buscar por Usuario (Cédula)</TabsTrigger>
                            <TabsTrigger value="serial">Buscar por Equipo (Serial)</TabsTrigger>
                            <TabsTrigger value="actas">Buscar Actas</TabsTrigger>
                        </TabsList>
                        <TabsContent value="cedula" className="pt-4">
                            <div className="flex flex-col sm:flex-row gap-2">
                                <Input placeholder="Nro Doc." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} onKeyDown={handleKeyDown} />
                                <Button onClick={handleSearch} disabled={isLoading} className="w-full sm:w-auto">
                                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    <Search className="mr-2 h-4 w-4" /> Buscar
                                </Button>
                                <Button variant="outline" onClick={handleClear} className="w-full sm:w-auto">Limpiar</Button>
                            </div>
                        </TabsContent>
                        <TabsContent value="serial" className="pt-4">
                            <div className="flex flex-col sm:flex-row gap-2">
                                <Input placeholder="Nro Serial" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} onKeyDown={handleKeyDown} />
                                <Button onClick={handleSearch} disabled={isLoading} className="w-full sm:w-auto">
                                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    <Search className="mr-2 h-4 w-4" /> Buscar
                                </Button>
                                <Button variant="outline" onClick={handleClear} className="w-full sm:w-auto">Limpiar</Button>
                            </div>
                        </TabsContent>
                         <TabsContent value="actas" className="pt-4">
                            <div className="flex flex-col sm:flex-row gap-2">
                                <Input placeholder="Buscar por serial, cédula o consecutivo..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} onKeyDown={handleKeyDown} />
                                <Button onClick={handleSearch} disabled={isLoading} className="w-full sm:w-auto">
                                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    <FileText className="mr-2 h-4 w-4" /> Buscar en Actas
                                </Button>
                                <Button variant="outline" onClick={handleClear} className="w-full sm:w-auto">Limpiar</Button>
                            </div>
                        </TabsContent>
                    </Tabs>
                </CardContent>
            </Card>
            
            {isLoading ? (
              <div className="text-center p-8">
                  <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
              </div>
            ) : renderResult()}
        </div>
    );
}

    

    


