
"use client";

import { findActas, findPersonalByCedula, type ActaData, type PlantaPersonalData, saveActa, saveEntregaRetiroActa, saveInformeTecnico, findInventarioByCedula, findInventarioBySerial } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Eye, Loader2, Search, Pencil, MoreHorizontal, User, FilePlus, FileText, Package, AlertTriangle } from 'lucide-react';
import { useState, useMemo, useEffect } from 'react';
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

import { ActaForm } from '@/components/acta-form';
import { EntregaRetiroForm } from '@/components/entrega-retiro-form';
import { InformeTecnicoForm } from '@/components/informe-tecnico-form';
import type { EntregaRetiroActaData, InformeTecnicoData, InventarioEquipoData } from '@/lib/schema';
import { useAuth } from '@/hooks/use-auth';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';


interface CombinedInfo {
    personal: PlantaPersonalData & { id: string };
    equipo?: InventarioEquipoData;
}

const getInitials = (name?: string | null): string => {
  if (!name) return 'U';
  return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
};


export default function SearchActasPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState<(ActaData & { id: string })[]>([]);
  const [combinedInfo, setCombinedInfo] = useState<CombinedInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedActaToView, setSelectedActaToView] = useState<(ActaData & { id: string }) | null>(null);
  const [selectedActaForAction, setSelectedActaForAction] = useState<(ActaData & { id: string }) | null>(null);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [openDialog, setOpenDialog] = useState<string | null>(null);

  const { toast } = useToast();
  const { user } = useAuth();
  
  const refreshResults = async () => {
      if(searchTerm.trim()){
         const actas = await findActas(searchTerm);
         setResults(actas);
      }
  };


 const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;

    setLoading(true);
    setHasSearched(true);
    setResults([]);
    setCombinedInfo(null);
    setSelectedActaForAction(null);

    const [actas, inventarioData, personalData] = await Promise.all([
      findActas(searchTerm),
      findInventarioBySerial(searchTerm).then(inv => inv || findInventarioByCedula(searchTerm)),
      findPersonalByCedula(searchTerm)
    ]);
    
    setResults(actas);
    
    let info: CombinedInfo | null = null;
    
    if (inventarioData) {
        info = {
            personal: {
                id: inventarioData.id || personalData?.id || 'temp-id',
                nombres: inventarioData.usuarioAsignado || personalData?.nombres || 'N/A',
                apellidos: personalData?.apellidos || '',
                identificacion: inventarioData.cedula || personalData?.identificacion || searchTerm,
                descripcion_cargo: inventarioData.cargo || personalData?.descripcion_cargo || 'No especificado',
                correo: personalData?.correo || '',
                nombre_centro_costo: inventarioData.area || personalData?.nombre_centro_costo || 'No especificado'
            },
            equipo: inventarioData
        };
    } else if (personalData) {
        info = { personal: personalData, equipo: undefined };
    }

    setCombinedInfo(info);
    
    setLoading(false);
  };
  
  const handleViewClick = (acta: ActaData & { id: string }) => {
    const actaWithDates: ActaData & { id: string } = {
        ...acta,
        fechaCreacion: acta.fechaCreacion ? new Date(acta.fechaCreacion) : undefined,
        fechaMantenimiento: acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento) : undefined,
    };
    setSelectedActaToView(actaWithDates);
  };
  
  const handleSaveActa = async (data: ActaData, status: 'Borrador' | 'Finalizado') => {
        if (!user) {
            toast({ title: "No autenticado", description: "Necesitas iniciar sesión para guardar.", variant: "destructive" });
            return;
        }
        setIsSubmitting(true);
        const result = await saveActa({ ...data, status, firmaEntregaNombre: user.displayName || '' });
        setIsSubmitting(false);
        if (result.id) {
            toast({ title: status === 'Borrador' ? 'Borrador Guardado' : 'Acta Finalizada', description: `El acta ${result.consecutivoPlaceholder} ha sido guardada.` });
            setOpenDialog(null);
            refreshResults();
        } else {
            toast({ title: 'Error al Guardar', description: result.error || 'No se pudo guardar el acta.', variant: 'destructive' });
        }
    };

    const handleSaveEntregaRetiro = async (data: EntregaRetiroActaData) => {
        setIsSubmitting(true);
        const result = await saveEntregaRetiroActa(data);
        setIsSubmitting(false);
        if (result.id) {
            toast({ title: 'Acta Guardada', description: `El acta de entrega/retiro ${result.consecutivoPlaceholder} ha sido creada.` });
            setOpenDialog(null);
            refreshResults();
        } else {
            toast({ title: 'Error al Guardar', description: result.error || 'No se pudo guardar el acta.', variant: 'destructive' });
        }
    };
    
    const handleSaveInforme = async (data: InformeTecnicoData) => {
        setIsSubmitting(true);
        const result = await saveInformeTecnico(data);
        setIsSubmitting(false);
        if(result.id) {
            toast({ title: 'Informe Guardado', description: `El informe técnico ${result.consecutivoPlaceholder} ha sido creado.` });
            setOpenDialog(null);
            refreshResults();
        } else {
             toast({ title: 'Error al Guardar', description: result.error || 'No se pudo guardar el informe.', variant: 'destructive' });
        }
    };
    
    const initialDataForForm = useMemo(() => {
        const source = selectedActaForAction || (combinedInfo ? {
            ...combinedInfo.personal,
            nombreUsuario: `${combinedInfo.personal.nombres || ''} ${combinedInfo.personal.apellidos || ''}`.trim(),
            cedula: combinedInfo.personal.identificacion,
            cargo: combinedInfo.personal.descripcion_cargo,
            sede: combinedInfo.equipo?.ubicacion || '',
            equipos: combinedInfo.equipo ? [{
                tipo: combinedInfo.equipo.tipo.toUpperCase(),
                modelo: combinedInfo.equipo.modelo,
                serial: combinedInfo.equipo.serial,
                placa: combinedInfo.equipo.placa
            }] : [],
        } : null);

        if (!source) return undefined;
        
        return {
            nombreUsuario: source.nombreUsuario || `${(source as any).nombres || ''} ${(source as any).apellidos || ''}`.trim(),
            cedula: source.cedula || (source as any).identificacion || '',
            cargo: source.cargo || (source as any).descripcion_cargo || '',
            sede: source.sede || '',
            nombreTrabajador: source.nombreUsuario || `${(source as any).nombres || ''} ${(source as any).apellidos || ''}`.trim(),
            documentoIdentidad: source.cedula || (source as any).identificacion || '',
            cargoTrabajador: source.cargo || (source as any).descripcion_cargo || '',
            equipos: source.equipos || [],
        };
    }, [combinedInfo, selectedActaForAction]);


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
    
    const noResultsFound = results.length === 0 && !combinedInfo;

    return (
        <div className="space-y-6">
            {results.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-xl">Resultados de la Búsqueda</CardTitle>
                        <CardDescription>Se encontraron {results.length} acta(s) para &quot;{searchTerm}&quot;. Puedes seleccionar una para basar una nueva acción en ella.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto">
                            <Dialog>
                               <RadioGroup onValueChange={(value) => setSelectedActaForAction(results.find(r => r.id === value) || null)}>
                                <Table>
                                  <TableHeader>
                                    <TableRow>
                                      <TableHead className="w-[50px]"></TableHead>
                                      <TableHead>Consecutivo</TableHead>
                                      <TableHead>Fecha Creación</TableHead>
                                      <TableHead>Usuario</TableHead>
                                      <TableHead>Cédula</TableHead>
                                      <TableHead>Sede</TableHead>
                                      <TableHead className="text-right sticky right-0 bg-card p-4">Acciones</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {results.map((acta, index) => (
                                        <TableRow key={acta.id || acta.consecutivo || index}>
                                          <TableCell><RadioGroupItem value={acta.id} id={acta.id}/></TableCell>
                                          <TableCell><Label htmlFor={acta.id} className="font-medium cursor-pointer">{acta.consecutivo}</Label></TableCell>
                                          <TableCell>{acta.fechaCreacion ? format(new Date(acta.fechaCreacion as string), 'dd/MM/yyyy HH:mm', { locale: es }) : 'N/A'}</TableCell>
                                          <TableCell>{acta.nombreUsuario}</TableCell>
                                          <TableCell>{acta.cedula}</TableCell>
                                          <TableCell>{acta.sede}</TableCell>
                                          <TableCell className="text-right space-x-2 sticky right-0 bg-card p-4">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><span className="sr-only">Abrir menú</span><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DialogTrigger asChild><DropdownMenuItem onSelect={() => handleViewClick(acta)}><Eye className="mr-2 h-4 w-4" /> Ver</DropdownMenuItem></DialogTrigger>
                                                        <DropdownMenuItem asChild><Link href={`/actas/${acta.id}/edit`}><Pencil className="mr-2 h-4 w-4" />Crear Nueva Basada en Ésta</Link></DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                          </TableCell>
                                        </TableRow>
                                      ))}
                                  </TableBody>
                                </Table>
                                </RadioGroup>
                                <DialogContent className="max-w-[90vw] md:max-w-6xl h-[90vh] flex flex-col">
                                    <DialogHeader>
                                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                            <div>
                                                <DialogTitle>Vista Previa del Acta: {selectedActaToView?.consecutivo}</DialogTitle>
                                                <DialogDescription>Visualización del acta de mantenimiento para imprimir o revisar.</DialogDescription>
                                            </div>
                                            {selectedActaToView && ( <div className="flex gap-2 print-hide flex-shrink-0"><DynamicActaPreviewLoader acta={selectedActaToView} /></div>)}
                                        </div>
                                    </DialogHeader>
                                    <div className="flex-grow overflow-hidden"><ScrollArea className="h-full">{selectedActaToView ? ( <ActaPreview acta={selectedActaToView} />) : (<div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground"><p>Seleccione un acta para ver la vista previa.</p></div>)}</ScrollArea></div>
                                </DialogContent>
                            </Dialog>
                        </div>
                    </CardContent>
                </Card>
            )}

            {combinedInfo && (
                <Card className="animate-in fade-in-50">
                  <CardHeader>
                    <CardTitle>Usuario Encontrado</CardTitle>
                    <CardDescription>Se encontró información del usuario. ¿Qué deseas hacer?</CardDescription>
                  </CardHeader>
                  <CardContent>
                     <div className="flex items-start gap-6">
                        <Avatar className="h-16 w-16">
                          <AvatarFallback className="text-xl bg-muted">{getInitials(combinedInfo.personal.nombres)}</AvatarFallback>
                        </Avatar>
                        <div className="space-y-1 flex-grow">
                          <p className="font-semibold text-lg">{`${combinedInfo.personal.nombres || ''} ${combinedInfo.personal.apellidos || ''}`.trim()}</p>
                          <p className="text-sm text-muted-foreground">C.C: {combinedInfo.personal.identificacion}</p>
                          <p className="text-sm text-muted-foreground">Cargo: {combinedInfo.personal.descripcion_cargo}</p>
                        </div>
                    </div>
                     {combinedInfo.equipo && (
                        <div className="mt-4 pt-4 border-t">
                            <h4 className="text-sm font-semibold mb-2 flex items-center gap-2"><Package className="h-4 w-4"/> Equipo Principal Asignado</h4>
                            <div className="text-xs text-muted-foreground space-y-1 pl-6">
                                <p><strong>Tipo:</strong> {combinedInfo.equipo.tipo}</p>
                                <p><strong>Modelo:</strong> {combinedInfo.equipo.modelo}</p>
                                <p><strong>Serial:</strong> {combinedInfo.equipo.serial}</p>
                            </div>
                        </div>
                    )}
                  </CardContent>
                  <CardFooter className="flex flex-wrap gap-2">
                     <Dialog open={openDialog === 'mantenimiento'} onOpenChange={(open) => !open && setOpenDialog(null)}><DialogTrigger asChild><Button onClick={() => setOpenDialog('mantenimiento')}><FileText className="mr-2 h-4 w-4"/>Crear Acta de Mantenimiento</Button></DialogTrigger><DialogContent className="max-w-5xl"><ActaForm onSaveDraft={handleSaveActa} onFinalize={handleSaveActa} isLoading={isSubmitting} userNameForSignature={user?.displayName} initialData={initialDataForForm} /></DialogContent></Dialog>
                     <Dialog open={openDialog === 'entrega'} onOpenChange={(open) => !open && setOpenDialog(null)}><DialogTrigger asChild><Button onClick={() => setOpenDialog('entrega')} variant="outline"><FilePlus className="mr-2 h-4 w-4"/>Crear Acta Entrega/Retiro</Button></DialogTrigger><DialogContent className="max-w-5xl"><EntregaRetiroForm onSubmit={handleSaveEntregaRetiro} isLoading={isSubmitting} initialData={initialDataForForm} /></DialogContent></Dialog>
                     <Dialog open={openDialog === 'informe'} onOpenChange={(open) => !open && setOpenDialog(null)}><DialogTrigger asChild><Button onClick={() => setOpenDialog('informe')} variant="outline"><Pencil className="mr-2 h-4 w-4"/>Crear Informe Técnico</Button></DialogTrigger><DialogContent className="max-w-5xl"><InformeTecnicoForm onSubmit={handleSaveInforme} isLoading={isSubmitting} initialData={initialDataForForm} /></DialogContent></Dialog>
                  </CardFooter>
                </Card>
            )}

            {noResultsFound && (
                <Card className="text-center py-12 animate-in fade-in-50">
                    <CardHeader>
                        <div className="mx-auto bg-yellow-100 rounded-full p-3 w-fit text-yellow-600">
                          <AlertTriangle className="h-8 w-8" />
                        </div>
                        <CardTitle className="mt-4">No se encontraron resultados</CardTitle>
                        <CardDescription>No hay actas, equipos o personal que coincidan con &quot;{searchTerm}&quot;.</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap justify-center gap-2">
                      <Dialog open={openDialog === 'mantenimiento'} onOpenChange={(open) => !open && setOpenDialog(null)}><DialogTrigger asChild><Button onClick={() => setOpenDialog('mantenimiento')}><FileText className="mr-2 h-4 w-4"/>Crear Acta de Mantenimiento</Button></DialogTrigger><DialogContent className="max-w-5xl"><ActaForm onSaveDraft={handleSaveActa} onFinalize={handleSaveActa} isLoading={isSubmitting} userNameForSignature={user?.displayName} /></DialogContent></Dialog>
                      <Dialog open={openDialog === 'entrega'} onOpenChange={(open) => !open && setOpenDialog(null)}><DialogTrigger asChild><Button onClick={() => setOpenDialog('entrega')} variant="outline"><FilePlus className="mr-2 h-4 w-4"/>Crear Acta Entrega/Retiro</Button></DialogTrigger><DialogContent className="max-w-5xl"><EntregaRetiroForm onSubmit={handleSaveEntregaRetiro} isLoading={isSubmitting} /></DialogContent></Dialog>
                      <Dialog open={openDialog === 'informe'} onOpenChange={(open) => !open && setOpenDialog(null)}><DialogTrigger asChild><Button onClick={() => setOpenDialog('informe')} variant="outline"><Pencil className="mr-2 h-4 w-4"/>Crear Informe Técnico</Button></DialogTrigger><DialogContent className="max-w-5xl"><InformeTecnicoForm onSubmit={handleSaveInforme} isLoading={isSubmitting} /></DialogContent></Dialog>
                    </CardContent>
                </Card>
            )}
        </div>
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
