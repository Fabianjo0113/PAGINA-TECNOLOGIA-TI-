
"use client";

import { findActas, getActas, findPersonalByCedula, type ActaData, type PlantaPersonalData } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Eye, Loader2, Search, Pencil, MoreHorizontal, User, FilePlus, FileText } from 'lucide-react';
import { useState, useMemo } from 'react';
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';

const getInitials = (name?: string | null): string => {
  if (!name) return 'U';
  return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
};


export default function SearchActasPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState<(ActaData & { id: string })[]>([]);
  const [personalInfo, setPersonalInfo] = useState<(PlantaPersonalData & { id: string}) | null>(null);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedActa, setSelectedActa] = useState<(ActaData & { id: string }) | null>(null);
  const { toast } = useToast();

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    
    setLoading(true);
    setHasSearched(true);
    setResults([]);
    setPersonalInfo(null);

    // 1. Search for existing acts
    let actas = await findActas(searchTerm);

    if (actas.length > 0) {
        setResults(actas);
    } else {
        // 2. If no acts, search for personal data by ID card
        const personalData = await findPersonalByCedula(searchTerm);
        if (personalData) {
            setPersonalInfo(personalData);
        } else {
            // 3. If nothing found, perform a broader search on all acts as a fallback
            toast({ title: "Búsqueda Amplia", description: "No se encontraron coincidencias exactas. Realizando una búsqueda más amplia en actas..." });
            const allActas = await getActas();
            const lowercasedFilter = searchTerm.toLowerCase();
            actas = allActas.filter(acta =>
                Object.values(acta).some(value => 
                    String(value).toLowerCase().includes(lowercasedFilter)
                )
            );
            setResults(actas);
        }
    }
    setLoading(false);
  };
  
  const handleViewClick = (acta: ActaData & { id: string }) => {
    const actaWithDates: ActaData & { id: string } = {
        ...acta,
        fechaCreacion: acta.fechaCreacion ? new Date(acta.fechaCreacion) : undefined,
        fechaMantenimiento: acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento) : undefined,
    };
    setSelectedActa(actaWithDates);
  };

  const renderContent = () => {
    if (loading) {
      return (
        <div className="text-center p-8 text-muted-foreground flex items-center justify-center h-64">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Buscando...
        </div>
      );
    }

    if (!hasSearched) {
      return null;
    }
    
    if (results.length > 0) {
      return (
         <Card>
          <CardHeader>
            <CardTitle className="text-xl">Resultados de la Búsqueda</CardTitle>
            <CardDescription>Se encontraron {results.length} acta(s) para "{searchTerm}".</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
                 <Dialog>
                    <Table>
                      <TableHeader><TableRow><TableHead>Consecutivo</TableHead><TableHead>Fecha Creación</TableHead><TableHead>Usuario</TableHead><TableHead>Cédula</TableHead><TableHead>Sede</TableHead><TableHead className="text-right sticky right-0 bg-card p-4">Acciones</TableHead></TableRow></TableHeader>
                      <TableBody>
                        {results.map((acta, index) => (
                            <TableRow key={acta.id || acta.consecutivo || index}>
                              <TableCell className="font-medium">{acta.consecutivo}</TableCell>
                              <TableCell>{acta.fechaCreacion ? format(new Date(acta.fechaCreacion as string), 'dd/MM/yyyy HH:mm', { locale: es }) : 'N/A'}</TableCell>
                              <TableCell>{acta.nombreUsuario}</TableCell>
                              <TableCell>{acta.cedula}</TableCell>
                              <TableCell>{acta.sede}</TableCell>
                              <TableCell className="text-right space-x-2 sticky right-0 bg-card p-4">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><span className="sr-only">Abrir menú</span><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DialogTrigger asChild><DropdownMenuItem onSelect={() => handleViewClick(acta)}><Eye className="mr-2 h-4 w-4" /> Ver</DropdownMenuItem></DialogTrigger>
                                            <DropdownMenuItem asChild><Link href={`/crear-acta?inventarioId=${acta.id}`}><Pencil className="mr-2 h-4 w-4" />Crear Nueva Basada en Ésta</Link></DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                              </TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                     <DialogContent className="max-w-[90vw] md:max-w-6xl h-[90vh] flex flex-col">
                        <DialogHeader>
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                <div>
                                    <DialogTitle>Vista Previa del Acta: {selectedActa?.consecutivo}</DialogTitle>
                                    <DialogDescription>Visualización del acta de mantenimiento para imprimir o revisar.</DialogDescription>
                                </div>
                                {selectedActa && ( <div className="flex gap-2 print-hide flex-shrink-0"><DynamicActaPreviewLoader acta={selectedActa} /></div>)}
                            </div>
                        </DialogHeader>
                        <div className="flex-grow overflow-hidden"><ScrollArea className="h-full">{selectedActa ? ( <ActaPreview acta={selectedActa} />) : (<div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground"><p>Seleccione un acta para ver la vista previa.</p></div>)}</ScrollArea></div>
                    </DialogContent>
                </Dialog>
              </div>
          </CardContent>
        </Card>
      );
    }
    
    if (personalInfo) {
      return (
        <Card className="animate-in fade-in-50">
          <CardHeader>
            <CardTitle>Usuario Encontrado en Planta de Personal</CardTitle>
            <CardDescription>No se encontraron actas o equipos, pero sí un registro de este funcionario. ¿Qué deseas hacer?</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center gap-6">
            <Avatar className="h-16 w-16">
              <AvatarFallback className="text-xl bg-muted">{getInitials(personalInfo.nombres)}</AvatarFallback>
            </Avatar>
            <div className="space-y-1">
              <p className="font-semibold text-lg">{personalInfo.nombres} {personalInfo.apellidos}</p>
              <p className="text-sm text-muted-foreground">C.C: {personalInfo.identificacion}</p>
              <p className="text-sm text-muted-foreground">Cargo: {personalInfo.descripcion_cargo}</p>
            </div>
          </CardContent>
          <CardFooter className="flex flex-wrap gap-2">
             <Button asChild><Link href={`/crear-acta`}><FileText className="mr-2 h-4 w-4"/>Crear Acta de Mantenimiento</Link></Button>
             <Button asChild variant="outline"><Link href={`/entrega-retiro-equipos`}><FilePlus className="mr-2 h-4 w-4"/>Crear Acta Entrega/Retiro</Link></Button>
             <Button asChild variant="outline"><Link href={`/gestion-actas/informe-tecnico`}><Pencil className="mr-2 h-4 w-4"/>Crear Informe Técnico</Link></Button>
          </CardFooter>
        </Card>
      );
    }

    return (
        <Card className="text-center py-12 animate-in fade-in-50">
          <CardHeader>
            <CardTitle>No se encontraron resultados</CardTitle>
            <CardDescription>No hay actas, equipos o personal que coincidan con &quot;{searchTerm}&quot;.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap justify-center gap-2">
            <Button asChild><Link href={`/crear-acta`}><FileText className="mr-2 h-4 w-4"/>Crear Acta de Mantenimiento</Link></Button>
            <Button asChild variant="outline"><Link href={`/entrega-retiro-equipos`}><FilePlus className="mr-2 h-4 w-4"/>Crear Acta Entrega/Retiro</Link></Button>
            <Button asChild variant="outline"><Link href={`/gestion-actas/informe-tecnico`}><Pencil className="mr-2 h-4 w-4"/>Crear Informe Técnico</Link></Button>
          </CardContent>
        </Card>
    );
  };

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Centro de Búsqueda de Operaciones"
        description="Busca actas, préstamos, remisiones o viáticos por consecutivo, cédula, serial o cualquier otro dato relevante."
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
                placeholder="Buscar en todas las operaciones..."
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
      {renderContent()}
    </div>
  );
}

