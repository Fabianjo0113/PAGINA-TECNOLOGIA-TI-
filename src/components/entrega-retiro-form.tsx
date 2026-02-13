
"use client";

import React, { useRef, useState, useEffect, useCallback, useMemo } from "react";
import { useForm, Controller, useFieldArray, type UseFormReturn, FormProvider, useFormContext, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { EntregaRetiroActaDataSchema, type EntregaRetiroActaData, equipoTipos as allEquipoTipos } from "@/lib/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Save, Check, Pencil, X, PlusCircle, ArrowLeft, ArrowRight, Search, Loader2, Trash2 } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { cn } from '@/lib/utils';
import { SignatureField } from './signature-field';
import { findPersonalByCedula } from '@/lib/actions/planta-personal';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "./ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { DatePicker } from "./ui/date-picker";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import { Progress } from "./ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { useInventory } from '@/contexts/inventory-context';
import { useActa } from "@/store/actaStore";
import StepsTop from "./ui/StepsTop";

interface EntregaRetiroFormProps {
  initialData?: Partial<EntregaRetiroActaData>;
  readOnly?: boolean;
  onSubmit?: (data: EntregaRetiroActaData) => Promise<void>;
  isLoading?: boolean;
  isEditing?: boolean;
}

const defaultFormValues: Partial<EntregaRetiroActaData> = {
  fecha: new Date().toISOString().split('T')[0],
  objetivo: 'Registrar informacion de equipos de computo, dispositivos y periféricos de carácter tecnológico suministrado/retirado por Mutual Ser Epss a los empleados de la organización.',
  cedulaUsuario: '',
  nombreUsuario: '',
  responsable: '',
  ubicacion: '',
  sede: '',
  piso: '',
  puesto: '',
  tel: '',
  idUsuarioRed: '',
  nombreEquipo: '',
  tipoActa: undefined,
  noCasoZonatic: '',
  equipo: { portatil: { placa: '', marca: '', sn: '', modelo: '' } },
  accesorios: {},
  softwareInstalado: [],
  observacionesActa: '',
  formateoBajoNivel: false,
  valorTotalEquipo: '',
  entregadoPorNombre: '',
  entregadoPorFirma: '',
  recibidoPorNombre: '',
  recibidoPorFirma: '',
};

const Paso1Identificacion = ({ isReadOnly }: { isReadOnly?: boolean }) => {
  const { control, getValues, setValue } = useFormContext<EntregaRetiroActaData>();
  const [isSearching, setIsSearching] = useState(false);
  const [isAlertOpen, setIsAlertOpen] = useState(false);
  const [alertInfo, setAlertInfo] = useState({ title: '', description: '' });
  const { toast } = useToast();

  const handleSearch = async () => {
    const cedula = getValues("cedulaUsuario");
    if (!cedula) {
      setAlertInfo({ title: "Error", description: "Por favor ingrese un documento de identidad." });
      setIsAlertOpen(true);
      return;
    }
    setIsSearching(true);
    const result = await findPersonalByCedula(cedula);
    setIsSearching(false);
    if (result) {
      setValue("nombreUsuario", `${result.nombres || ''} ${result.apellidos || ''}`.trim());
      setValue("responsable", `${result.nombres || ''} ${result.apellidos || ''}`.trim());
      setValue("ubicacion", result.nombre_centro_costo || "");
      toast({ title: 'Usuario Encontrado', description: `Se han precargado los datos de ${result.nombres}.`});
    } else {
        setAlertInfo({ title: "No encontrado", description: "No se encontró ningún usuario con ese documento en la planta de personal." });
        setIsAlertOpen(true);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Paso 1: Información General</CardTitle>
        <CardDescription>Diligencia los datos del usuario, el equipo y la operación.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
            <FormField name="cedulaUsuario" control={control} render={({field}) => (
                <FormItem className="lg:col-span-1"><FormLabel>Cédula del Usuario</FormLabel><div className="flex gap-2"><FormControl><Input {...field} disabled={isReadOnly} /></FormControl>{!isReadOnly && <Button type="button" size="icon" onClick={handleSearch} disabled={isSearching}><Search className="h-4 w-4"/></Button>}</div><FormMessage /></FormItem>
            )}/>
            <FormField name="nombreUsuario" control={control} render={({field}) => (
                <FormItem className="lg:col-span-2"><FormLabel>Nombre del Usuario</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl><FormMessage /></FormItem>
            )}/>
            <FormField name="responsable" control={control} render={({field}) => (
                <FormItem className="lg:col-span-3"><FormLabel>Responsable</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl><FormMessage /></FormItem>
            )}/>
            <FormField name="ubicacion" control={control} render={({field}) => (<FormItem><FormLabel>Ubicación/Área</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl></FormItem>)}/>
            <FormField name="sede" control={control} render={({field}) => (<FormItem><FormLabel>Sede</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl></FormItem>)}/>
            <FormField name="piso" control={control} render={({field}) => (<FormItem><FormLabel>Piso</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl></FormItem>)}/>
            <FormField name="puesto" control={control} render={({field}) => (<FormItem><FormLabel>Puesto</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl></FormItem>)}/>
            <FormField name="idUsuarioRed" control={control} render={({field}) => (<FormItem><FormLabel>ID Usuario en Red</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl></FormItem>)}/>
            <FormField name="nombreEquipo" control={control} render={({field}) => (<FormItem><FormLabel>Nombre del Equipo</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl></FormItem>)}/>
            <FormField name="tel" control={control} render={({field}) => (<FormItem><FormLabel>Teléfono</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl></FormItem>)}/>
        </div>
         <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField name="tipoActa" control={control} render={({field}) => (
                <FormItem><FormLabel>Tipo de Acta</FormLabel><FormControl><RadioGroup onValueChange={field.onChange} value={field.value || ''} className="flex items-center space-x-4 pt-2"><FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="ENTREGA" disabled={isReadOnly}/></FormControl><FormLabel className="font-normal">Entrega</FormLabel></FormItem><FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="RETIRO" disabled={isReadOnly}/></FormControl><FormLabel className="font-normal">Retiro</FormLabel></FormItem></RadioGroup></FormControl><FormMessage /></FormItem>
            )}/>
            <FormField name="noCasoZonatic" control={control} render={({field}) => (<FormItem><FormLabel>Nº Caso Zonatic</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl></FormItem>)}/>
            <FormField name="fecha" control={control} render={({field}) => (<FormItem className="flex flex-col"><FormLabel>Fecha</FormLabel><DatePicker date={field.value ? new Date(field.value) : undefined} setDate={(d) => field.onChange(d?.toISOString().split('T')[0])} disabled={isReadOnly}/></FormItem>)}/>
        </div>
      </CardContent>
    </Card>
  );
};

const Paso2Equipo = ({ isReadOnly }: { isReadOnly?: boolean }) => {
    const { control, watch, setValue, getValues } = useFormContext<EntregaRetiroActaData>();
    const tipoActa = watch('tipoActa');

    const setPortatil = (k: 'placa' | 'marca' | 'sn' | 'modelo', v: string) => {
        setValue(`equipo.portatil.${k}`, v, { shouldValidate: true, shouldDirty: true });
    };

    const toggle = (listKey: 'asignados' | 'trasladados', item: string) => {
        const currentPeripherals = getValues('equipo.perifericos') || {};
        const currentList = currentPeripherals[listKey] || [];
        const newSet = new Set(currentList);
        if (newSet.has(item)) {
            newSet.delete(item);
        } else {
            newSet.add(item);
        }
        setValue(`equipo.perifericos.${listKey}`, Array.from(newSet), { shouldValidate: true, shouldDirty: true });
    };
    
    return (
      <Card>
        <CardHeader>
            <CardTitle>Paso 2: Equipo y Periféricos</CardTitle>
            <CardDescription>Detalla el equipo principal y los accesorios involucrados en la operación.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
                <h3 className="font-semibold border-b pb-2">Equipo Principal</h3>
                <FormField name="equipo.portatil.placa" control={control} render={({ field }) => (
                    <FormItem><FormLabel>Placa</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl><FormMessage /></FormItem>
                )}/>
                <FormField name="equipo.portatil.marca" control={control} render={({ field }) => (
                    <FormItem><FormLabel>Marca</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl><FormMessage /></FormItem>
                )}/>
                <FormField name="equipo.portatil.sn" control={control} render={({ field }) => (
                    <FormItem><FormLabel>Serial (S/N)</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl><FormMessage /></FormItem>
                )}/>
                <FormField name="equipo.portatil.modelo" control={control} render={({ field }) => (
                    <FormItem><FormLabel>Modelo</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl><FormMessage /></FormItem>
                )}/>
            </div>

            {tipoActa === 'ENTREGA' && (
                <div className="space-y-4">
                    <h3 className="font-semibold border-b pb-2">Periféricos Asignados</h3>
                    <div className="p-3 grid grid-cols-2 gap-3 bg-muted rounded-md">
                        {['Mouse', 'Teclado', 'Monitor', 'Base', 'Guaya', 'Maletín'].map(x => (
                            <FormItem key={x} className="flex items-center gap-2 space-y-0">
                                <FormControl><Checkbox checked={(watch('equipo.perifericos.asignados') || []).includes(x)} onCheckedChange={() => toggle('asignados', x)} disabled={isReadOnly} /></FormControl>
                                <FormLabel className="font-normal">{x}</FormLabel>
                            </FormItem>
                        ))}
                    </div>
                </div>
            )}

            {tipoActa === 'RETIRO' && (
                <div className="space-y-6">
                    <div className="space-y-4">
                        <h3 className="font-semibold border-b pb-2">Checklist de Devolución</h3>
                        <div className="p-3 grid grid-cols-2 gap-3 bg-muted rounded-md">
                           {['mouse', 'teclado', 'cargador', 'maletin', 'base', 'guaya'].map(k => (
                             <FormField key={k} control={control} name={`retiro.devolucion.${k}` as any} render={({ field }) => (
                               <FormItem className="flex items-center gap-2 space-y-0">
                                   <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={isReadOnly} /></FormControl>
                                   <FormLabel className="font-normal capitalize">{k}</FormLabel>
                               </FormItem>
                            )} />
                           ))}
                        </div>
                    </div>
                    <div className="space-y-4">
                         <h3 className="font-semibold border-b pb-2">Estado del Equipo</h3>
                         <FormField control={control} name="retiro.condicion" render={({ field }) => (
                            <FormItem><FormLabel>Condición</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value} disabled={isReadOnly}>
                                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                                <SelectContent><option>Operativo</option><option>Con fallas</option><option>Irreparable</option></SelectContent>
                                </Select>
                            </FormItem>
                         )} />
                          <FormField control={control} name="retiro.backup" render={({ field }) => (
                            <FormItem><FormLabel>Backup Realizado</FormLabel>
                                <Select onValueChange={(val) => field.onChange(val === 'true')} value={String(field.value)} disabled={isReadOnly}>
                                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                                <SelectContent><SelectItem value="true">Sí</SelectItem><SelectItem value="false">No</SelectItem></SelectContent>
                                </Select>
                            </FormItem>
                         )} />
                         <FormField control={control} name="retiro.observacionesTecnico" render={({ field }) => (
                            <FormItem><FormLabel>Observaciones de Técnico</FormLabel><FormControl><Textarea {...field} disabled={isReadOnly} /></FormControl></FormItem>
                         )} />
                         <FormField control={control} name="retiro.formateoBajoNivel" render={({ field }) => (
                            <FormItem className="flex flex-row items-center gap-2 space-y-0 pt-2"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={isReadOnly} /></FormControl><FormLabel className="font-normal">Formateo de disco (bajo nivel)</FormLabel></FormItem>
                         )} />
                    </div>
                </div>
            )}
             {tipoActa === 'REUBICACION' && (
                <div className="space-y-4">
                    <h3 className="font-semibold border-b pb-2">Periféricos Trasladados</h3>
                    <div className="p-3 grid grid-cols-2 gap-3 bg-muted rounded-md">
                        {['Mouse', 'Teclado', 'Monitor', 'Base', 'Guaya', 'Maletín'].map(x => (
                             <FormItem key={x} className="flex items-center gap-2 space-y-0">
                                <FormControl><Checkbox checked={(watch('equipo.perifericos.trasladados') || []).includes(x)} onCheckedChange={() => toggle('trasladados', x)} disabled={isReadOnly} /></FormControl>
                                <FormLabel className="font-normal">{x}</FormLabel>
                            </FormItem>
                        ))}
                    </div>
                </div>
            )}
        </CardContent>
      </Card>
    );
};

const Paso3Firmas = ({ isReadOnly }: { isReadOnly?: boolean }) => {
    const { control } = useFormContext<EntregaRetiroActaData>();
    return (
        <Card>
            <CardHeader>
                <CardTitle>Paso 3: Firmas y Legalización</CardTitle>
                <CardDescription>Completa la información final y las firmas para validar el acta.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <FormField name="observacionesActa" control={control} render={({field}) => (<FormItem><FormLabel>Observaciones Generales</FormLabel><FormControl><Textarea {...field} rows={4} disabled={isReadOnly} /></FormControl></FormItem>)}/>
                <p className="text-xs text-muted-foreground italic p-4 text-center border rounded-lg bg-background">
                    El equipo de cómputo, accesorios y disco duro externo (en caso que se asigne) relacionado anteriormente se me entrega en condición de trabajo, el mismo estará bajo mi responsabilidad y cuidado. Me comprometo no instalar ningún software que no esté autorizado por la Gerencia de Tecnología de la información de MUTUAL SER EPS-S.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                     <SignatureField label="ENTREGA" nameFieldName="entregadoPorNombre" ccFieldName={null} signatureFieldName="entregadoPorFirma" isReadOnly={isReadOnly} control={control} />
                     <SignatureField label="RECIBE" nameFieldName="recibidoPorNombre" ccFieldName={null} signatureFieldName="recibidoPorFirma" isReadOnly={isReadOnly} control={control} />
                </div>
            </CardContent>
        </Card>
    );
};


export function EntregaRetiroForm({ initialData, readOnly = false, onSubmit, isLoading = false, isEditing = false }: EntregaRetiroFormProps) {
    const { paso, setPaso, resetStep } = useActa();
    const { toast } = useToast();
    
    useEffect(() => {
        return () => {
            resetStep();
        };
    }, [resetStep]);
    
    const form = useForm<EntregaRetiroActaData>({
        resolver: zodResolver(EntregaRetiroActaDataSchema),
        defaultValues: initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues,
        mode: 'onChange',
    });

    const { trigger, handleSubmit: handleHookSubmit } = form;

    const stepsFields: (keyof EntregaRetiroActaData)[][] = [
        ['cedulaUsuario', 'nombreUsuario', 'tipoActa', 'fecha'],
        ['equipo'],
        ['entregadoPorFirma', 'recibidoPorFirma']
    ];
    
    const changeStep = async (newStep: 1 | 2 | 3) => {
        if (newStep > paso) {
            const fieldsToValidate = stepsFields[paso - 1];
            const isValid = await trigger(fieldsToValidate as any, { shouldFocus: true });
            
            if (!isValid) {
                toast({
                    title: "Campos Incompletos",
                    description: "Por favor, completa todos los campos requeridos para continuar.",
                    variant: "destructive",
                });
                return;
            }
        }
        setPaso(newStep);
    };

    const nextStep = () => changeStep((paso + 1) as 2 | 3);
    const prevStep = () => changeStep((paso - 1) as 1 | 2);
    
    const handleFormSubmit = (data: EntregaRetiroActaData) => {
      if (readOnly || !onSubmit) return;
      onSubmit(data);
    };

    return (
        <FormProvider {...form}>
            <form onSubmit={handleHookSubmit(handleFormSubmit)} className="space-y-4">
                
                <StepsTop paso={paso} setPaso={changeStep}/>

                <div className="min-h-[400px]">
                    {paso === 1 && <Paso1Identificacion isReadOnly={readOnly} />}
                    {paso === 2 && <Paso2Equipo isReadOnly={readOnly} />}
                    {paso === 3 && <Paso3Firmas isReadOnly={readOnly} />}
                </div>

                <div className="flex justify-between items-center mt-8">
                    <Button type="button" variant="outline" onClick={prevStep} disabled={paso === 1}>
                       <ArrowLeft className="mr-2 h-4 w-4" /> Anterior
                    </Button>
                    
                    {paso < 3 ? (
                        <Button type="button" onClick={nextStep}>
                            Siguiente <ArrowRight className="mr-2 h-4 w-4" />
                        </Button>
                    ) : (
                         !readOnly && <Button size="lg" type="submit" disabled={isLoading}>{isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}{isEditing ? 'Actualizar Acta' : 'Guardar y Finalizar Acta'}</Button>
                    )}
                </div>
            </form>
        </FormProvider>
    );
}
