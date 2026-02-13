
"use client";

import { findActas, saveActa, getInventarioEquiposByCedula } from '@/lib/actions/actas';
import { findInventarioByIdentifier } from '@/lib/actions/inventory';
import { findPersonalByCedula } from '@/lib/actions/planta-personal';
import { saveEntregaRetiroActa } from '@/lib/actions/actas-entrega-retiro';
import { saveInformeTecnico } from '@/lib/actions/informes-tecnicos';
import type { ActaData, PlantaPersonalData, EntregaRetiroActaData, InformeTecnicoData, InventarioEquipoData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Eye, Loader2, Search, Pencil, MoreHorizontal, User, FilePlus, FileText, Package, AlertTriangle, PlayCircle } from 'lucide-react';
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
import DynamicActaPreviewLoader from '@/components/dynamic-mantenimiento-preview-loader';
import { PageHeader } from '@/components/page-header';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';

import { ActaForm } from '@/components/acta-form';
import { EntregaRetiroForm } from '@/components/entrega-retiro-form';
import { InformeTecnicoForm } from '@/components/informe-tecnico-form';
import { useAuth } from '@/hooks/use-auth';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { AppShell } from '@/components/app-shell';


interface CombinedInfo {
    personal: PlantaPersonalData & { id: string };
    equipos: (InventarioEquipoData & { id: string })[];
}

const getInitials = (name?: string | null): string => {
  if (!name) return 'U';
  return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
};


function SearchActasPageComponent() {
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState<(ActaData & { id: string })[]>([]);
  const [combinedInfo, setCombinedInfo] = useState<CombinedInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedActaToView, setSelectedActaToView] = useState<(ActaData & { id: string }) | null>(null);
  const [selectedForAction, setSelectedForAction] = useState<{ type: 'acta' | 'usuario' | 'equipo', data: any } | null>(null);
  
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
    setSelectedForAction(null);

    const [actas, personalData, equiposPorCedula, equipoPorSerial] = await Promise.all([
      findActas(searchTerm),
      findPersonalByCedula(searchTerm),
      getInventarioEquiposByCedula(searchTerm),
      findInventarioByIdentifier(searchTerm)
    ]);
    
    setResults(actas);
    
    let info: CombinedInfo | null = null;
    let finalPersonalData = personalData;
    
    const allEquipos = [...equiposPorCedula];
    if (equipoPorSerial && !allEquipos.some(e => e.id === equipoPorSerial.id)) {
        allEquipos.push(equipoPorSerial);
        if (!finalPersonalData && equipoPorSerial.cedula) {
            const personalFromEquipo = await findPersonalByCedula(equipoPorSerial.cedula);
            if(personalFromEquipo) finalPersonalData = personalFromEquipo;
        }
    }
    
    if (allEquipos.length > 0 && !finalPersonalData) {
        const cedulaFromEquipo = allEquipos[0].cedula;
        if(cedulaFromEquipo) {
           const personalFromEquipo = await findPersonalByCedula(cedulaFromEquipo);
            if(personalFromEquipo) finalPersonalData = personalFromEquipo;
        }
    }

    if (finalPersonalData) {
        info = {
            personal: finalPersonalData,
            equipos: allEquipos
        };
    } else if (allEquipos.length > 0) {
        // Fallback if personal data is not in the planta-personal collection but is in inventory
        const mainEquipo = allEquipos[0];
        info = {
            personal: {
                id: mainEquipo.id, // temp id
                nombres: mainEquipo.usuarioAsignado || 'Usuario del Inventario',
                apellidos: '',
                identificacion: mainEquipo.cedula || searchTerm,
                descripcion_cargo: mainEquipo.cargo || 'No especificado',
                correo: '',
                nombre_centro_costo: mainEquipo.area || 'No especificado'
            },
            equipos: allEquipos
        };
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
    
    const handleSelection = (type: 'acta' | 'usuario' | 'equipo', data: any) => {
      setSelectedForAction({ type, data });
    };

    const initialDataForForm = useMemo(() => {
        if (!selectedForAction && !combinedInfo) return undefined;

        let sourceData: any;
        if (selectedForAction) {
            sourceData = selectedForAction.data;
            // If an equipment is selected, we need to merge user info with it.
            if (selectedForAction.type === 'equipo') {
                sourceData = {
                    ...combinedInfo?.personal, // Start with user info
                    equipos: [sourceData] // And add the selected equipment
                };
            }
        } else if (combinedInfo) {
            // Default to combinedInfo if nothing is explicitly selected
            sourceData = { ...combinedInfo?.personal, equipos: combinedInfo?.equipos || [] };
        }

        if (!sourceData) return undefined;
        
        return {
            nombreUsuario: sourceData.nombreUsuario || `${sourceData.nombres || ''} ${sourceData.apellidos || ''}`.trim(),
            cedula: sourceData.cedula || sourceData.identificacion || '',
            cargo: sourceData.cargo || sourceData.descripcion_cargo || '',
            sede: sourceData.sede || sourceData.ubicacion || '',
            // Ensure equipos is an array of plain objects
            equipos: (sourceData.equipos || []).map((eq: any) => ({
                tipo: eq.tipo,
                modelo: eq.modelo,
                serial: eq.serial,
                placa: eq.placa
            })),
            // For entrega/retiro forms
            nombreTrabajador: sourceData.nombreUsuario || `${sourceData.nombres || ''} ${sourceData.apellidos || ''}`.trim(),
            documentoIdentidad: sourceData.cedula || sourceData.identificacion || '',
            cargoTrabajador: sourceData.cargo || sourceData.descripcion_cargo || '',
        };
    }, [combinedInfo, selectedForAction]);

    const getSelectedValue = () => {
        if (!selectedForAction) return undefined;
        if (selectedForAction.type === 'usuario') return combinedInfo?.personal.id;
        return selectedForAction.data.id;
    }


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
           <RadioGroup value={getSelectedValue()} onValueChange={(value) => {
              // This is a bit complex because we need to find the item based on its ID
              const selectedActa = results.find(r => r.id === value);
              if (selectedActa) {
                handleSelection('acta', selectedActa);
                return;
              }
              if (combinedInfo?.personal.id === value) {
                handleSelection('usuario', combinedInfo.personal);
                return;
              }
              const selectedEquipo = combinedInfo?.equipos.find(e => e.id === value);
              if (selectedEquipo) {
                handleSelection('equipo', selectedEquipo);
              }
           }}>
            {results.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-xl">Actas Existentes Encontradas</CardTitle>
                        <CardDescription>Se encontraron {results.length} acta(s) para &quot;{searchTerm}&quot;. Puedes seleccionar una para basar una nueva acción en ella.</CardDescription>
                    </CardHeader>
                    <CardContent className="overflow-x-auto">
                        <Dialog>
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead className="w-[40px]"></TableHead>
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
                                      <TableCell>
                                        <RadioGroupItem value={acta.id} id={`acta-${acta.id}`} />
                                      </TableCell>
                                      <TableCell className="font-medium">{acta.consecutivo}</TableCell>
                                      <TableCell>{acta.fechaCreacion ? format(new Date(acta.fechaCreacion as string), 'dd/MM/yyyy HH:mm', { locale: es }) : 'N/A'}</TableCell>
                                      <TableCell>{acta.nombreUsuario}</TableCell>
                                      <TableCell>{acta.cedula}</TableCell>
                                      <TableCell>{acta.sede}</TableCell>
                                      <TableCell className="text-right space-x-2 sticky right-0 bg-card p-4">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><span className="sr-only">Abrir menú</span><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DialogTrigger asChild><DropdownMenuItem onSelect={() => handleViewClick(acta)}><Eye className="mr-2 h-4 w-4" /> Ver Vista Previa</DropdownMenuItem></DialogTrigger>
                                                    <DropdownMenuItem asChild><Link href={`/actas/${acta.id}`}><Eye className="mr-2 h-4 w-4" />Ver Detalles</Link></DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                      </TableCell>
                                    </TableRow>
                                  ))}
                              </TableBody>
                            </Table>
                            <DialogContent className="max-w-5xl max-h-[90vh] flex flex-col">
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
                    </CardContent>
                </Card>
            )}

            {combinedInfo && (
                <Card className="animate-in fade-in-50">
                  <CardHeader>
                    <CardTitle>Usuario y Equipos Encontrados</CardTitle>
                    <CardDescription>Selecciona el usuario o un equipo específico para basar tu acción.</CardDescription>
                  </CardHeader>
                  <CardContent>
                     <div className="flex items-center gap-4 p-3 rounded-lg hover:bg-muted/50">
                         <RadioGroupItem value={combinedInfo.personal.id} id={`user-${combinedInfo.personal.id}`} />
                         <Avatar className="h-12 w-12"><AvatarFallback className="text-lg bg-muted">{getInitials(combinedInfo.personal.nombres)}</AvatarFallback></Avatar>
                        <div className="space-y-1">
                          <p className="font-semibold text-base">{`${combinedInfo.personal.nombres || ''} ${combinedInfo.personal.apellidos || ''}`.trim()}</p>
                          <p className="text-xs text-muted-foreground">C.C: {combinedInfo.personal.identificacion} | Cargo: {combinedInfo.personal.descripcion_cargo}</p>
                        </div>
                    </div>
                     {combinedInfo.equipos.length > 0 && (
                        <div className="mt-4 pt-4 border-t">
                            <h4 className="text-sm font-semibold mb-2 flex items-center gap-2"><Package className="h-4 w-4"/> Equipos Asignados</h4>
                            <div className="flex flex-wrap gap-4 pl-6">
                                {combinedInfo.equipos.map((equipo) => (
                                  <div key={equipo.id} className="flex items-center gap-3 p-2 rounded-md hover:bg-muted/50 border">
                                     <RadioGroupItem value={equipo.id} id={`equipo-${equipo.id}`} />
                                    <div className="text-xs">
                                        <p className="font-medium text-foreground truncate">
                                            <strong>{equipo.tipo}</strong> - S/N: {equipo.serial} (Modelo: {equipo.modelo})
                                        </p>
                                    </div>
                                  </div>
                                ))}
                            </div>
                        </div>
                    )}
                  </CardContent>
                </Card>
            )}
            </RadioGroup>

            {noResultsFound && (
                <Card className="text-center py-12 animate-in fade-in-50">
                    <CardHeader>
                        <div className="mx-auto bg-yellow-100 rounded-full p-3 w-fit text-yellow-600">
                          <AlertTriangle className="h-8 w-8" />
                        </div>
                        <CardTitle className="mt-4">No se encontraron resultados</CardTitle>
                        <CardDescription>No hay actas, equipos o personal que coincidan con &quot;{searchTerm}&quot;.</CardDescription>
                    </CardHeader>
                </Card>
            )}

            <Card>
                <CardHeader>
                    <CardTitle>Acciones Rápidas</CardTitle>
                    <CardDescription>
                        Crea un nuevo documento. La información del acta o equipo seleccionado se precargará.
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                    <Dialog open={openDialog === 'mantenimiento'} onOpenChange={(open) => !open && setOpenDialog(null)}>
                        <DialogTrigger asChild>
                            <Button onClick={() => setOpenDialog('mantenimiento')}><FileText className="mr-2 h-4 w-4"/>Crear Acta de Mantenimiento</Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-5xl">
                            <ActaForm onSaveDraft={handleSaveActa} onFinalize={handleSaveActa} isLoading={isSubmitting} userNameForSignature={user?.displayName} initialData={initialDataForForm} />
                        </DialogContent>
                    </Dialog>
                    <Dialog open={openDialog === 'entrega'} onOpenChange={(open) => !open && setOpenDialog(null)}>
                        <DialogTrigger asChild>
                            <Button onClick={() => setOpenDialog('entrega')} variant="outline"><FilePlus className="mr-2 h-4 w-4"/>Crear Acta Entrega/Retiro</Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-5xl">
                            <EntregaRetiroForm onSubmit={handleSaveEntregaRetiro} isLoading={isSubmitting} initialData={initialDataForForm} />
                        </DialogContent>
                    </Dialog>
                     <Dialog open={openDialog === 'informe'} onOpenChange={(open) => !open && setOpenDialog(null)}>
                        <DialogTrigger asChild>
                            <Button onClick={() => setOpenDialog('informe')} variant="outline"><Pencil className="mr-2 h-4 w-4"/>Crear Informe Técnico</Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-5xl">
                            <InformeTecnicoForm onSubmit={handleSaveInforme} isLoading={isSubmitting} initialData={initialDataForForm} />
                        </DialogContent>
                    </Dialog>
                </CardContent>
            </Card>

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

export default function SearchActasPage() {
    return (
        <AppShell>
            <SearchActasPageComponent />
        </AppShell>
    )
}
