
"use client";

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Search, Wrench } from 'lucide-react';
import { findInventarioByCedula, findLatestActaBySerial } from '@/app/actions';
import type { InventarioEquipoData, ActaData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';

type SearchResult = (InventarioEquipoData & { id: string })[] | (ActaData & { id: string }) | null;

export default function MantenimientoSearchPage() {
    const [searchType, setSearchType] = useState<'cedula' | 'serial'>('cedula');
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
                    toast({ title: "Campo vacío", description: "Por favor ingrese una cédula.", variant: "destructive" });
                    setIsLoading(false);
                    return;
                }
                const results = await findInventarioByCedula(cedula);
                if (results && results.length > 0) {
                    setSearchResult(results);
                } else {
                    toast({ title: "No encontrado", description: "No se encontró ningún equipo asociado a esa cédula en el inventario.", variant: "default" });
                }
            } else {
                 if (!serial.trim()) {
                    toast({ title: "Campo vacío", description: "Por favor ingrese un serial.", variant: "destructive" });
                    setIsLoading(false);
                    return;
                }
                const result = await findLatestActaBySerial(serial);
                if (result) {
                    setSearchResult(result);
                } else {
                    toast({ title: "No encontrado", description: "No se encontró ningún acta con ese serial.", variant: "default" });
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
    
    const handleCreateActaFromInventory = (inventarioId: string) => {
        router.push(`/crear-acta?inventarioId=${inventarioId}`);
    };

    const handleCreateActaFromActa = (actaId: string) => {
        router.push(`/actas/${actaId}/edit`);
    };
    
    const handleClear = () => {
      setCedula('');
      setSerial('');
      setSearchResult(null);
    };
    
    const renderResult = () => {
        if (!searchResult) return null;

        if (Array.isArray(searchResult)) { // Multiple inventory items for a cedula
            const firstItem = searchResult[0];
            return (
                 <Card className="animate-in fade-in-50">
                    <CardHeader>
                        <CardTitle>Resultado de la Búsqueda</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm p-4 border rounded-lg bg-muted/30">
                            <p><strong>Responsable:</strong> {firstItem.responsable}</p>
                            <p><strong>Cédula:</strong> {firstItem.cedula}</p>
                            <p><strong>Cargo:</strong> {firstItem.cargo}</p>
                            <p><strong>Ubicación:</strong> {firstItem.ubicacion}</p>
                        </div>
                        <div className="space-y-3">
                          <h4 className="font-semibold">Equipos Asignados ({searchResult.length}):</h4>
                          {searchResult.map((item) => (
                              <div key={item.id} className="flex justify-between items-center p-3 border rounded-md hover:bg-muted/50">
                                  <div>
                                      <p className="font-medium">{item.nombreEquipo}</p>
                                      <p className="text-xs text-muted-foreground">Serial: {item.numeroSerie}</p>
                                  </div>
                                  <Button onClick={() => handleCreateActaFromInventory(item.id)}>
                                    <Wrench className="mr-2 h-4 w-4"/> Iniciar Mantenimiento
                                  </Button>
                              </div>
                          ))}
                        </div>
                    </CardContent>
                </Card>
            )
        }
        
        // Single Acta or single inventory item
        const item = searchResult;
        const isActa = 'fechaCreacion' in item;

        return (
            <Card className="animate-in fade-in-50">
                <CardHeader>
                    <CardTitle>Resultado de la Búsqueda</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <p><strong>Responsable:</strong> {isActa ? item.nombreUsuario : item.responsable}</p>
                        <p><strong>Cédula:</strong> {item.cedula}</p>
                        <p><strong>Cargo:</strong> {item.cargo}</p>
                        <p><strong>Ubicación:</strong> {isActa ? item.sede : item.ubicacion}</p>
                        {!isActa && <p><strong>Equipo:</strong> {item.nombreEquipo}</p>}
                        {!isActa && <p><strong>Serial Principal:</strong> {item.numeroSerie}</p>}
                    </div>
                    <Button onClick={() => isActa ? handleCreateActaFromActa(item.id) : handleCreateActaFromInventory(item.id)}>
                      <Wrench className="mr-2 h-4 w-4"/> Iniciar Mantenimiento
                    </Button>
                </CardContent>
            </Card>
        )
    }

    return (
        <div className="w-full space-y-6">
            <h1 className="text-3xl font-bold">Portal de Mantenimiento</h1>
            <Card>
                <CardHeader>
                    <CardTitle>Consultar Equipo</CardTitle>
                    <CardDescription>Busque por cédula del responsable o por serial del equipo para iniciar un mantenimiento.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Tabs value={searchType} onValueChange={(value) => setSearchType(value as any)} className="w-full">
                        <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="cedula">Buscar por Usuario (Cédula)</TabsTrigger>
                            <TabsTrigger value="serial">Buscar por Equipo (Serial)</TabsTrigger>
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
                    </Tabs>
                </CardContent>
            </Card>
            
            {isLoading && (
              <div className="text-center p-8">
                  <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
              </div>
            )}
            
            {searchResult ? renderResult() : !isLoading && (
                <div className="text-center text-muted-foreground py-12">
                    <Wrench className="h-16 w-16 mx-auto mb-4" />
                    <p>Seleccione un filtro y realice una búsqueda para obtener resultados.</p>
                </div>
            )}
        </div>
    );
}
