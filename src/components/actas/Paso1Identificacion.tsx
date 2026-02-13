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
import { useToast } from '@/hooks/use-toast';
import { DatePicker } from '../ui/date-picker';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function Paso1Identificacion() {
    const { data, patch, setTipo } = useActa();
    const { toast } = useToast();
    const [isSearching, setIsSearching] = useState(false);
    const [cedulaToSearch, setCedulaToSearch] = useState(data.usuario?.cc || '');
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [alertInfo, setAlertInfo] = useState({ title: '', description: '' });

    const handleSearch = async () => {
        if (!cedulaToSearch) {
            setAlertInfo({ title: "Error", description: "Por favor ingrese un documento de identidad." });
            setIsAlertOpen(true);
            return;
        }
        setIsSearching(true);
        const result = await findPersonalByCedula(cedulaToSearch);
        setIsSearching(false);
        if (result) {
            patch({
                usuario: {
                    nombre: `${result.nombres || ''} ${result.apellidos || ''}`.trim(),
                    cc: result.identificacion || cedulaToSearch,
                    idRed: result.correo || '',
                    telefono: '', // This info is not in PlantaPersonalData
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
            setAlertInfo({ title: "No encontrado", description: "No se encontró ningún usuario con ese documento en la planta de personal." });
            setIsAlertOpen(true);
        }
    };
    
    const handleInputChange = (path: string, value: string) => {
        const keys = path.split('.');
        patch({
            [keys[0]]: {
                ...(data as any)[keys[0]],
                [keys[1]]: value,
            }
        });
    }

    return (
        <Card className="border-none shadow-none">
            <CardHeader>
                <CardTitle>Paso 1: Información General</CardTitle>
                <CardDescription>Diligencia los datos del usuario, el equipo y la operación.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
                    <div className="lg:col-span-1">
                        <Label>Cédula del Usuario</Label>
                        <div className="flex gap-2">
                            <Input value={cedulaToSearch} onChange={(e) => setCedulaToSearch(e.target.value)} />
                            <Button type="button" size="icon" onClick={handleSearch} disabled={isSearching}><Search className="h-4 w-4"/></Button>
                        </div>
                    </div>
                    <div className="lg:col-span-2">
                        <Label>Nombre del Usuario</Label>
                        <Input value={data.usuario?.nombre || ''} onChange={(e) => handleInputChange('usuario.nombre', e.target.value)} />
                    </div>
                    <div className="lg:col-span-3">
                        <Label>Responsable</Label>
                        <Input value={data.equipo?.responsable || ''} onChange={(e) => patch({ equipo: { ...data.equipo, responsable: e.target.value } })} />
                    </div>
                    <div><Label>Ubicación/Área</Label><Input value={data.ubicacion?.area||''} onChange={e=>handleInputChange('ubicacion.area', e.target.value)}/></div>
                    <div><Label>Sede</Label><Input value={data.ubicacion?.sede||''} onChange={e=>handleInputChange('ubicacion.sede', e.target.value)}/></div>
                    <div><Label>Piso</Label><Input value={data.ubicacion?.piso||''} onChange={e=>handleInputChange('ubicacion.piso', e.target.value)}/></div>
                    <div><Label>Puesto</Label><Input value={data.ubicacion?.puesto||''} onChange={e=>handleInputChange('ubicacion.puesto', e.target.value)}/></div>
                    <div><Label>ID Usuario en Red</Label><Input value={data.usuario?.idRed||''} onChange={e=>handleInputChange('usuario.idRed', e.target.value)}/></div>
                    <div><Label>Nombre del Equipo</Label><Input value={data.equipo?.nombreEquipo||''} onChange={e=>patch({ equipo: { ...data.equipo, nombreEquipo: e.target.value } })}/></div>
                    <div><Label>Teléfono</Label><Input value={data.usuario?.telefono||''} onChange={e=>handleInputChange('usuario.telefono', e.target.value)}/></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <Label>Tipo de Acta</Label>
                        <RadioGroup onValueChange={(v) => setTipo(v as any)} value={data.tipoActa || ''} className="flex items-center space-x-4 pt-2">
                            <div className="flex items-center space-x-2"><RadioGroupItem value="ENTREGA" /><Label className="font-normal">Entrega</Label></div>
                            <div className="flex items-center space-x-2"><RadioGroupItem value="RETIRO" /><Label className="font-normal">Retiro</Label></div>
                            <div className="flex items-center space-x-2"><RadioGroupItem value="REUBICACION" /><Label className="font-normal">Reubicación</Label></div>
                        </RadioGroup>
                    </div>
                    <div><Label>Nº Caso Zonatic</Label><Input value={data.noCasoZonatic||''} onChange={e=>patch({ noCasoZonatic:e.target.value })} /></div>
                    <div className="flex flex-col"><Label>Fecha</Label><DatePicker date={data.fecha ? new Date(data.fecha) : undefined} setDate={(d) => patch({ fecha: d?.toISOString().split('T')[0] })}/></div>
                </div>
            </CardContent>
             <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{alertInfo.title}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {alertInfo.description}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogAction onClick={() => setIsAlertOpen(false)}>Cerrar</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </Card>
    );
};
