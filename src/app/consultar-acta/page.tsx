
"use client";

import { findActas, getActa, getActas } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Eye, Loader2, Search, Pencil, MoreHorizontal } from 'lucide-react';
import { useState, useMemo } from 'react';
import type { ActaData } from '@/lib/schema';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { ActaPreview } from '@/components/acta-preview';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import DynamicActaPreviewLoader from '@/components/dynamic-acta-preview-loader';
import { PageHeader } from '@/components/page-header';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

export default function SearchActasPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState<(ActaData & { id: string })[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedActa, setSelectedActa] = useState<(ActaData & { id: string }) | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [loadingDialog, setLoadingDialog] = useState(false);
  const { toast } = useToast();

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    
    setLoading(true);
    setHasSearched(true);
    let actas = await findActas(searchTerm);

    // If initial precise search finds nothing, perform a comprehensive client-side search
    if (actas.length === 0) {
        toast({ title: "Búsqueda Amplia", description: "No se encontraron coincidencias exactas. Realizando una búsqueda más amplia..." });
        const allActas = await getActas();
        const lowercasedFilter = searchTerm.toLowerCase();
        actas = allActas.filter(acta =>
            Object.values(acta).some(value => 
                String(value).toLowerCase().includes(lowercasedFilter)
            )
        );
    }
    setResults(actas);
    setLoading(false);
  };
  
  const handleViewClick = (acta: ActaData & { id: string }) => {
    // Directly use the acta object from the search results
    const actaWithDates: ActaData & { id: string } = {
        ...acta,
        fechaCreacion: acta.fechaCreacion ? new Date(acta.fechaCreacion) : undefined,
        fechaMantenimiento: acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento) : undefined,
    };
    setSelectedActa(actaWithDates);
    setIsDialogOpen(true);
  };


  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Búsqueda de Actas y Equipos"
        description="Busca por consecutivo de acta, cédula de usuario o serial de equipo para encontrar un registro específico."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Búsqueda Avanzada</CardTitle>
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
            <CardTitle className="text-xl">Resultados de la Búsqueda</CardTitle>
            <CardDescription>Se encontraron {results.length} resultado(s) para "{searchTerm}".</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center p-8 text-muted-foreground flex items-center justify-center h-64">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Buscando...
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Consecutivo</TableHead>
                      <TableHead>Fecha Creación</TableHead>
                      <TableHead>Usuario</TableHead>
                      <TableHead>Cédula</TableHead>
                      <TableHead>Sede</TableHead>
                      <TableHead className="text-right sticky right-0 bg-card p-4">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {results.length > 0 ? (
                      results.map((acta, index) => (
                        <TableRow key={acta.id || acta.consecutivo || index}>
                          <TableCell className="font-medium">{acta.consecutivo}</TableCell>
                          <TableCell>{acta.fechaCreacion ? format(new Date(acta.fechaCreacion as string), 'dd/MM/yyyy HH:mm', { locale: es }) : 'N/A'}</TableCell>
                          <TableCell>{acta.nombreUsuario}</TableCell>
                          <TableCell>{acta.cedula}</TableCell>
                          <TableCell>{acta.sede}</TableCell>
                          <TableCell className="text-right space-x-2 sticky right-0 bg-card p-4">
                             <Dialog>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" className="h-8 w-8 p-0">
                                            <span className="sr-only">Abrir menú</span>
                                            <MoreHorizontal className="h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DialogTrigger asChild>
                                            <DropdownMenuItem onClick={() => handleViewClick(acta)}>
                                                <Eye className="mr-2 h-4 w-4" /> Ver
                                            </DropdownMenuItem>
                                        </DialogTrigger>
                                        <DropdownMenuItem asChild>
                                            <Link href={`/actas/${acta.id}/edit`}>
                                                <Pencil className="mr-2 h-4 w-4" /> Editar
                                            </Link>
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                                {selectedActa && selectedActa.id === acta.id && (
                                     <DialogContent className="max-w-[90vw] md:max-w-6xl h-[90vh] flex flex-col">
                                        <DialogHeader>
                                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                                <div>
                                                    <DialogTitle>Vista Previa del Acta: {selectedActa?.consecutivo}</DialogTitle>
                                                    <DialogDescription>Visualización del acta de mantenimiento para imprimir o revisar.</DialogDescription>
                                                </div>
                                                {selectedActa && (
                                                    <div className="flex gap-2 print-hide flex-shrink-0">
                                                        <DynamicActaPreviewLoader acta={selectedActa} />
                                                        <Button asChild variant="outline" size="sm">
                                                            <Link href={`/actas/${selectedActa.id}/edit`}>
                                                                <Pencil className="mr-2 h-4 w-4" />Crear Nueva Basada en Ésta
                                                            </Link>
                                                        </Button>
                                                    </div>
                                                )}
                                            </div>
                                        </DialogHeader>
                                        <div className="flex-grow overflow-hidden">
                                            <ScrollArea className="h-full">
                                                {loadingDialog ? (
                                                    <div className="flex justify-center items-center h-full"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
                                                ) : selectedActa ? (
                                                    <ActaPreview acta={selectedActa} />
                                                ) : (
                                                    <div className="flex flex-col items-center justify-center h-full text-center text-destructive">
                                                        <p className="text-lg font-semibold">No se pudo cargar el acta.</p>
                                                        <p className="text-sm">Por favor, intente de nuevo o contacte a soporte si el problema persiste.</p>
                                                    </div>
                                                )}
                                            </ScrollArea>
                                        </div>
                                    </DialogContent>
                                )}
                            </Dialog>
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
