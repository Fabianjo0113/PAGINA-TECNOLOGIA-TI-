
"use client";

import { getActas, getActa, findActas } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Eye, Loader2, Search, PlusCircle, Wrench, PackageOpen, Download, Edit, MoreHorizontal } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect, useMemo } from 'react';
import type { ActaData } from '@/lib/schema';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useRouter } from 'next/navigation';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ActaPreview } from '@/components/acta-preview';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from "@/hooks/use-toast";
import DynamicActaPreviewLoader from '@/components/dynamic-acta-preview-loader';
import { PageHeader } from '@/components/page-header';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const statusColors: { [key in NonNullable<ActaData['status']>]: string } = {
  Borrador: 'bg-yellow-100 text-yellow-800',
  Finalizado: 'bg-green-100 text-green-800',
};


export default function ActasHistorialPage() {
  const [allActas, setAllActas] = useState<(ActaData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [quickSearchTerm, setQuickSearchTerm] = useState('');
  const [selectedActa, setSelectedActa] = useState<(ActaData & { id: string }) | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [loadingDialog, setLoadingDialog] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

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

  const handleRowClick = (acta: ActaData & { id: string }) => {
    if (acta.status === 'Borrador') {
      router.push(`/crear-acta?editId=${acta.id}`);
    } else {
      handleViewClick(acta.id, acta.consecutivo);
    }
  };

  const handleViewClick = async (actaId?: string, consecutivo?: string) => {
    const identifier = actaId || consecutivo;
    if (!identifier) {
      toast({
        title: "ID de Acta Inválido",
        description: "El acta que intentas ver no tiene un identificador válido.",
        variant: "destructive",
      });
      return;
    }
    
    setLoadingDialog(true);
    setIsDialogOpen(true);
    setSelectedActa(null); // Reset previous selection
    
    try {
        let actaDetails: (ActaData & { id: string }) | null = null;
        if (actaId) {
            actaDetails = await getActa(actaId);
        }
        
        if (!actaDetails && consecutivo) {
            const results = await findActas(consecutivo);
            if (results.length > 0) {
                actaDetails = results[0];
            }
        }
        
        if (actaDetails) {
            // Ensure dates are valid Date objects for the preview component
            const actaWithDates: ActaData & { id: string } = {
                ...actaDetails,
                fechaCreacion: actaDetails.fechaCreacion ? new Date(actaDetails.fechaCreacion) : undefined,
                fechaMantenimiento: actaDetails.fechaMantenimiento ? new Date(actaDetails.fechaMantenimiento) : undefined,
                equipos: actaDetails.equipos || [],
                componentes: actaDetails.componentes || {},
                hardwareSoftwareTasks: actaDetails.hardwareSoftwareTasks || {},
                conectividadTasks: actaDetails.conectividadTasks || {},
                capacitacionTasks: actaDetails.capacitacionTasks || {},
                evidenciasTasks: actaDetails.evidenciasTasks || {},
            };
            setSelectedActa(actaWithDates);
        } else {
            console.error("Acta details not found for ID:", identifier);
            toast({
              title: "Error al Cargar",
              description: "No se pudieron encontrar los detalles del acta.",
              variant: "destructive"
            });
            setIsDialogOpen(false);
        }
    } catch (error) {
        console.error("Error fetching acta details:", error);
        setSelectedActa(null);
        toast({
          title: "Error",
          description: "Ocurrió un problema al cargar el acta.",
          variant: "destructive"
        });
        setIsDialogOpen(false);
    } finally {
        setLoadingDialog(false);
    }
  };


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
      <PageHeader
        title="Gestión de Actas y Mantenimiento"
        description="Consulta el historial de mantenimientos o busca un equipo para iniciar una nueva acta."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Búsqueda Rápida para Nueva Acta</CardTitle>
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
          <CardTitle className="text-xl">Historial de Actas de Mantenimiento</CardTitle>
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
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredData.length > 0 ? (
                    filteredData.map((acta) => (
                      <TableRow 
                        key={acta.id || acta.consecutivo}
                        onClick={() => handleRowClick(acta)}
                        className={acta.status === 'Borrador' ? 'cursor-pointer' : ''}
                      >
                        <TableCell className="font-medium">{acta.consecutivo}</TableCell>
                        <TableCell>{acta.fechaCreacion ? format(new Date(acta.fechaCreacion as string), 'dd/MM/yyyy HH:mm', { locale: es }) : 'N/A'}</TableCell>
                        <TableCell>{acta.nombreUsuario}</TableCell>
                        <TableCell>{acta.cedula}</TableCell>
                        <TableCell>{acta.sede}</TableCell>
                         <TableCell>
                          <Badge variant="outline" className={cn(statusColors[acta.status || 'Borrador'])}>
                            {acta.status || 'Borrador'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                           <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0" onClick={(e) => e.stopPropagation()}>
                                <span className="sr-only">Abrir menú</span>
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleViewClick(acta.id, acta.consecutivo); }}>
                                <Eye className="mr-2 h-4 w-4" />
                                <span>Ver</span>
                              </DropdownMenuItem>
                               {acta.status === 'Borrador' && (
                                <DropdownMenuItem asChild onClick={(e) => e.stopPropagation()}>
                                  <Link href={`/crear-acta?editId=${acta.id}`}>
                                    <Edit className="mr-2 h-4 w-4" />
                                    <span>Editar Borrador</span>
                                  </Link>
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={7} className="h-24 text-center">No se encontraron actas que coincidan con la búsqueda.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
      
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-[90vw] md:max-w-6xl h-[90vh] flex flex-col">
              <DialogHeader>
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                      <div>
                        <DialogTitle>Vista Previa del Acta: {selectedActa?.consecutivo}</DialogTitle>
                        <DialogDescription>
                            Visualización del acta de mantenimiento para imprimir o revisar.
                        </DialogDescription>
                      </div>
                       {selectedActa && (
                          <div className="flex gap-2 print-hide flex-shrink-0">
                              <DynamicActaPreviewLoader acta={selectedActa as ActaData & {id: string}} />
                          </div>
                       )}
                  </div>
              </DialogHeader>
              <div className="flex-grow overflow-hidden">
                <ScrollArea className="h-full">
                    {loadingDialog ? (
                        <div className="flex justify-center items-center h-full">
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        </div>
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
      </Dialog>

    </div>
  );
}

    