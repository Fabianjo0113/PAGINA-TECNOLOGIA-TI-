"use client";
import React, { useState } from 'react';
import { useActa } from '@/store/actaStore';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Search, Loader2 } from 'lucide-react';
import { findPersonalByCedula } from '@/lib/actions/planta-personal';
import { findInventarioByIdentifier } from '@/lib/actions/inventory';
import { useToast } from '@/hooks/use-toast';
import { DatePicker } from '../ui/date-picker';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import type { TipoActa } from '@/lib/schema';
import { cn } from '@/lib/utils';
import CalendarioFluentCO from "@/components/ui/CalendarioFluentCO";


export default function Paso1Identificacion() {
    const { data, patch, setTipo } = useActa();
    const { toast } = useToast();
    const [isSearching, setIsSearching] = useState(false);
    const [cedulaToSearch, setCedulaToSearch] = useState(data.usuario?.cc || '');
    const [assetKey, setAssetKey] = useState('');
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [alertInfo, setAlertInfo] = useState({ title: '', description: '' });

    const showAssetLookup = data.tipo === 'RETIRO' || data.tipo === 'REUBICACION';

    const handleSearchUser = async () => {
        if (!cedulaToSearch) {
            setAlertInfo({ title: "Error", description: "Por favor ingrese un documento de identidad." });
            setIsAlertOpen(true);
            return;
        }
        setIsSearching(true);
        toast({ title: 'Buscando usuario...' });
        const result = await findPersonalByCedula(cedulaToSearch);
        setIsSearching(false);
        if (result) {
            patch({
                usuario: {
                    nombre: `${result.nombres || ''} ${result.apellidos || ''}`.trim(),
                    cc: result.identificacion || cedulaToSearch,
                    idRed: result.correo || '',
                    telefono: '', 
                },
                ubicacion: {
                    ...data.ubicacion,
                    area: result.nombre_centro_costo || "",
                },
                equipo: {
                  ...data.equipo,
                  responsable: `${result.nombres || ''} ${result.apellidos || ''}`.trim(),
                }
            });
            toast({ title: 'Usuario Encontrado', description: `Se han precargado los datos de ${result.nombres}.` });
        } else {
            toast({ title: "No encontrado", description: "No se encontró ningún usuario con ese documento en la planta de personal.", variant: 'destructive'});
        }
    };

    const handleSearchAsset = async () => {
        if (!assetKey.trim()) {
            setAlertInfo({ title: "Error", description: "Por favor ingrese un Servitag/Serial/Placa." });
            setIsAlertOpen(true);
            return;
        }
        setIsSearching(true);
        toast({ title: 'Buscando activo...' });
        try {
            const hit = await findInventarioByIdentifier(assetKey);
            if (hit) {
                const asignados = (hit.dispositivosAdicionales || [])
                    .map(d => d.tipo || '')
                    .filter(Boolean);
                
                setCedulaToSearch(hit.cedula || '');

                patch({
                    usuario: {
                        nombre: hit.usuarioAsignado || '',
                        cc: hit.cedula || '',
                        idRed: hit.email || '',
                        telefono: data.usuario?.telefono || '',
                    },
                    ubicacion: {
                        regional: hit.regional || '',
                        sede: hit.ubicacion || '',
                        area: hit.area || '',
                        piso: data.ubicacion?.piso || '',
                        puesto: data.ubicacion?.puesto || '',
                    },
                    equipo: {
                      ...data.equipo,
                      nombreEquipo: hit.nombreEquipo || '',
                      responsable: hit.usuarioAsignado || '',
                      portatil: {
                          placa: hit.placa || '',
                          marca: hit.marca || '',
                          sn: hit.serial || '',
                          modelo: hit.modelo || '',
                          procesador: hit.processorType || '',
                          ram: hit.memoria || '',
                          disco: hit.discoDuro || '',
                          so: hit.sistemaOperativo || '',
                      },
                      perifericos: {
                          asignados: asignados,
                          trasladados: data.equipo?.perifericos?.trasladados || []
                      }
                    }
                });
                toast({ title: 'Activo encontrado', description: 'Todos los datos del equipo y usuario han sido precargados.' });
            } else {
                toast({ title: 'No se encontró el activo', variant: 'destructive' });
            }
        } finally {
            setIsSearching(false);
        }
    };
    
    const handleNestedChange = (path: string, value: string) => {
      const keys = path.split('.');
      const nestedObject = keys[0];
      const property = keys[1];
      patch({
          [nestedObject]: {
              ...(data as any)[nestedObject],
              [property]: value
          }
      });
    };

    return (
        <div className="space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle>Paso 1: Información General</CardTitle>
                    <CardDescription>Diligencia los datos del usuario, el equipo y la operación.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end mb-6">
                        <div className="md:col-span-2">
                            <Label>Tipo de Acta</Label>
                            <RadioGroup onValueChange={(v) => setTipo(v as any)} value={data.tipo || ''} className="flex items-center space-x-4 pt-2">
                                <div className="flex items-center space-x-2"><RadioGroupItem value="ENTREGA" /><Label className="font-normal">Entrega</Label></div>
                                <div className="flex items-center space-x-2"><RadioGroupItem value="RETIRO" /><Label className="font-normal">Retiro</Label></div>
                                <div className="flex items-center space-x-2"><RadioGroupItem value="REUBICACION" /><Label className="font-normal">Reubicación</Label></div>
                            </RadioGroup>
                        </div>
                        <div>
                            <Label>Nº Caso Zonatic</Label>
                            <Input value={data.noCaso||''} onChange={e=>patch({ noCaso:e.target.value })} />
                        </div>
                         <div>
                            <Label>Fecha de Entrega</Label>
                            <CalendarioFluentCO
                                value={data.firmas?.fechaEntrega ? new Date(data.firmas.fechaEntrega) : null}
                                onChange={(d) => patch({ firmas: { ...data.firmas, fechaEntrega: d ?? undefined } })}
                                placeholder="Selecciona fecha de entrega"
                            />
                        </div>
                    </div>

                    <div className={cn("transition-all duration-300 ease-in-out", showAssetLookup ? "opacity-100 max-h-screen" : "opacity-0 max-h-0 overflow-hidden")}>
                        <Card className="mb-6">
                            <CardHeader>
                                <CardTitle className="text-base">Búsqueda de Activo</CardTitle>
                                <CardDescription className="text-xs">Para retiros y reubicaciones, busca el activo por su identificador.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="flex gap-2">
                                    <Input placeholder="Buscar por Servitag, Serial o Placa..." value={assetKey} onChange={e => setAssetKey(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSearchAsset()} />
                                    <Button type="button" size="icon" onClick={handleSearchAsset} disabled={isSearching}>
                                        {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    <div className="space-y-4">
                        <Card>
                            <CardHeader><CardTitle className="text-base">Datos del Solicitante y Responsable</CardTitle></CardHeader>
                             <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <div className="md:col-span-1">
                                    <Label>Cédula del Usuario</Label>
                                    <div className="flex gap-2">
                                        <Input value={cedulaToSearch} onChange={(e) => setCedulaToSearch(e.target.value)} onKeyDown={(e) => {if(e.key === 'Enter') {e.preventDefault(); handleSearchUser()}}} />
                                        <Button type="button" size="icon" onClick={handleSearchUser} disabled={isSearching}><Search className="h-4 w-4"/></Button>
                                    </div>
                                </div>
                                <div className="md:col-span-3">
                                    <Label>Nombre del Usuario</Label>
                                    <Input value={data.usuario?.nombre || ''} onChange={(e) => handleNestedChange('usuario.nombre', e.target.value)} />
                                </div>
                                <div>
                                    <Label>Responsable</Label>
                                    <Input value={data.equipo?.responsable || ''} onChange={e => patch({ equipo: { ...data.equipo, responsable: e.target.value } })} />
                                </div>
                                <div>
                                    <Label>ID Usuario en Red</Label>
                                    <Input value={data.usuario?.idRed||''} onChange={e=>handleNestedChange('usuario.idRed', e.target.value)} placeholder="usuario.red"/>
                                </div>
                                <div>
                                    <Label>Teléfono</Label>
                                    <Input value={data.usuario?.telefono||''} onChange={e=>handleNestedChange('usuario.telefono', e.target.value)} placeholder="Celular o fijo"/>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader><CardTitle className="text-base">Datos de Ubicación y Equipo</CardTitle></CardHeader>
                            <CardContent className="grid grid-cols-1 md:grid-cols-5 gap-4">
                                <div><Label>Nombre del Equipo</Label><Input value={data.equipo?.nombreEquipo||''} onChange={e=>patch({ equipo: { ...data.equipo, nombreEquipo: e.target.value } })}/></div>
                                <div><Label>Ubicación/Área</Label><Input value={data.ubicacion?.area||''} onChange={e=>handleNestedChange('ubicacion.area', e.target.value)} placeholder="Ej. Gestión y Soporte"/></div>
                                <div><Label>Sede</Label><Input value={data.ubicacion?.sede||''} onChange={e=>handleNestedChange('ubicacion.sede', e.target.value)}/></div>
                                <div><Label>Piso</Label><Input value={data.ubicacion?.piso||''} onChange={e=>handleNestedChange('ubicacion.piso', e.target.value)}/></div>
                                <div><Label>Puesto</Label><Input value={data.ubicacion?.puesto||''} onChange={e=>handleNestedChange('ubicacion.puesto', e.target.value)}/></div>
                            </CardContent>
                        </Card>
                    </div>
                </CardContent>
            </Card>

             <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{alertInfo.title}</AlertDialogTitle>
                        <AlertDialogDescription>{alertInfo.description}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogAction onClick={() => setIsAlertOpen(false)}>Cerrar</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
};
