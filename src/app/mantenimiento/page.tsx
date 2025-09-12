

"use client";

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Search, Wrench, PlusCircle, History } from 'lucide-react';
import { findLatestActaBySerial, findInventarioByCedula } from '@/lib/actions';
import type { InventarioEquipoData, ActaData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { format } from 'date-fns';

type SearchResult = (InventarioEquipoData & { id: string })[] | (ActaData & { id: string }) | null;


export default function MantenimientoSearchPage() {
    const [searchType, setSearchType] = useState<'cedula' | 'serial' | 'actas'>('cedula');
    const [cedula, setCedula] = useState('');
    const [serial, setSerial] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [searchResult, setSearchResult] = useState<SearchResult>(null);
    const { toast } = useToast();
    const router = useRouter();

    const handleSearch = async () => {
        setIsLoading(true);
        setSearchResult(null);
        try {
            if (searchType === 'cedula') {
                 if (!cedula.trim()) {
                    toast({ title: "Campo vacío", description: "Por favor ingrese un número de cédula.", variant: "destructive" });
                    setIsLoading(false);
                    return;
                }
                const result = await findInventarioByCedula(cedula);
                 if (result && result.length > 0) {
                    setSearchResult(result);
                } else {
                    toast({ title: "No encontrado", description: "No se encontraron equipos para esta cédula. Puede crear un acta desde cero.", variant: "default" });
                }
            } else { // Handles 'serial' and 'actas'
                 if (!serial.trim()) {
                    toast({ title: "Campo vacío", description: "Por favor ingrese un serial.", variant: "destructive" });
                    setIsLoading(false);
                    return;
                }
                const result = await findLatestActaBySerial(serial);
                if (result) {
                    setSearchResult(result);
                } else {
                    toast({ title: "No encontrado", description: "No se encontró ningún acta anterior con ese serial.", variant: "default" });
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
      setCedula('');
      setSerial('');
      setSearchResult(null);
    };
    
    const renderResult = () => {
        if (!searchResult) return null;

        if (Array.isArray(searchResult)) {
            const items = searchResult as (InventarioEquipoData & { id: string })[];
             return (
              <Card className="animate-in fade-in-50 mt-6">
                  <CardHeader>
                      <CardTitle>Equipos Encontrados para Cédula: {cedula}</CardTitle>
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

        if (typeof searchResult === 'object' && searchResult !== null && 'fechaMantenimiento' in searchResult) {
          const item = searchResult as (ActaData & { id: string });
          return (
              <Card className="animate-in fade-in-50 mt-6">
                  <CardHeader>
                      <CardTitle>Resultado de la Búsqueda (Última Acta)</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                          <p><strong>Responsable:</strong> {item.nombreUsuario}</p>
                          <p><strong>Cédula:</strong> {item.cedula}</p>
                          <p><strong>Cargo:</strong> {item.cargo}</p>
                          <p><strong>Sede:</strong> {item.sede}</p>
                          <p><strong>Último Mantenimiento:</strong> {item.fechaMantenimiento ? new Date(item.fechaMantenimiento).toLocaleDateString() : 'N/A'}</p>
                      </div>
                      <Button onClick={() => handleCreateActaFromActa(item.id)}>
                        <Wrench className="mr-2 h-4 w-4"/> Iniciar Mantenimiento desde esta Acta
                      </Button>
                  </CardContent>
              </Card>
          );
        }
        return null;
    }

    return (
        <div className="w-full space-y-6">
            <h1 className="text-3xl font-bold">Portal de Mantenimiento</h1>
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
                    
                    <div className="mb-6 flex flex-wrap gap-2">
                        <Button asChild>
                            <Link href={`/crear-acta${cedula ? `?cedula=${cedula}` : ''}`}>
                                <PlusCircle className="mr-2 h-4 w-4" />
                                Nuevo Mantenimiento
                            </Link>
                        </Button>
                        <Button variant="outline" onClick={async () => { setSearchType('serial'); await handleSearch(); }}>
                            <History className="mr-2 h-4 w-4" />
                            Buscar Actas
                        </Button>
                    </div>

                    <Tabs value={searchType} onValueChange={(value) => setSearchType(value as any)} className="w-full">
                        <TabsList className="grid w-full grid-cols-1 sm:grid-cols-3 gap-2 bg-transparent p-0">
                            <TabsTrigger value="cedula" className="shadow-md data-[state=active]:shadow-inner data-[state=inactive]:hover:shadow-lg data-[state=inactive]:hover:-translate-y-px transition-transform duration-150">Buscar por Usuario (Cédula)</TabsTrigger>
                            <TabsTrigger value="serial" className="shadow-md data-[state=active]:shadow-inner data-[state=inactive]:hover:shadow-lg data-[state=inactive]:hover:-translate-y-px transition-transform duration-150">Buscar por Equipo (Serial)</TabsTrigger>
                            <TabsTrigger value="actas" className="shadow-md data-[state=active]:shadow-inner data-[state=inactive]:hover:shadow-lg data-[state=inactive]:hover:-translate-y-px transition-transform duration-150">Actas</TabsTrigger>
                        </TabsList>
                        <TabsContent value="cedula" className="pt-4">
                            <div className="flex flex-col sm:flex-row gap-2">
                                <Input placeholder="Nro Doc." value={cedula} onChange={(e) => setCedula(e.target.value)} onKeyDown={handleKeyDown} />
                                <Button onClick={handleSearch} disabled={isLoading} className="w-full sm:w-auto">
                                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    <Search className="mr-2 h-4 w-4" /> Buscar
                                </Button>
                                <Button variant="outline" onClick={handleClear} className="w-full sm:w-auto">Limpiar</Button>
                            </div>
                        </TabsContent>
                        <TabsContent value="serial" className="pt-4">
                            <div className="flex flex-col sm:flex-row gap-2">
                                <Input placeholder="Nro Serial" value={serial} onChange={(e) => setSerial(e.target.value)} onKeyDown={handleKeyDown} />
                                <Button onClick={handleSearch} disabled={isLoading} className="w-full sm:w-auto">
                                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    <Search className="mr-2 h-4 w-4" /> Buscar
                                </Button>
                                <Button variant="outline" onClick={handleClear} className="w-full sm:w-auto">Limpiar</Button>
                            </div>
                        </TabsContent>
                         <TabsContent value="actas" className="pt-4">
                            <div className="flex flex-col sm:flex-row gap-2">
                                <Input placeholder="Nro Serial" value={serial} onChange={(e) => setSerial(e.target.value)} onKeyDown={handleKeyDown} />
                                <Button onClick={handleSearch} disabled={isLoading} className="w-full sm:w-auto">
                                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    <Search className="mr-2 h-4 w-4" /> Buscar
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
            ) : searchResult ? renderResult() : (
                <div className="text-center text-muted-foreground py-12">
                    <Wrench className="h-16 w-16 mx-auto mb-4" />
                    <p>Seleccione un filtro y realice una búsqueda para obtener resultados.</p>
                </div>
            )}
        </div>
    );
}

    
