
"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { useForm, Controller, useFieldArray, type UseFormReturn, FormProvider, useFormContext, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { EntregaRetiroActaDataSchema, type EntregaRetiroActaData } from "@/lib/schema";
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
import { Progress } from "./ui/progress";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

interface EntregaRetiroFormProps {
  initialData?: Partial<EntregaRetiroActaData>;
  readOnly?: boolean;
  onSubmit?: (data: EntregaRetiroActaData) => Promise<void>;
  isLoading?: boolean;
  isEditing?: boolean;
}

const defaultFormValues: Partial<EntregaRetiroActaData> = {
  fecha: new Date().toISOString().split('T')[0],
  objetivo: 'ENTREGA DE EQUIPO DE CÓMPUTO, HERRAMIENTAS Y ACCESORIOS DE TRABAJO',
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
  equiposEntregados: [{ tipo: '', marca: '', modelo: '', serial: '', placa: '', nombreRed: '', ubicacion: '' }],
  softwareInstalado: [],
  observacionesActa: '',
  formateoBajoNivel: false,
  valorTotalEquipo: '',
  induccion: { hardware: false, software: false, seguridad: false },
  manifiestoRespaldo: false,
  entregadoPorNombre: '',
  entregadoPorFirma: '',
  recibidoPorNombre: '',
  recibidoPorFirma: '',
};

// Define which fields belong to each step for validation
const stepsFields: (keyof EntregaRetiroActaData)[][] = [
    ['cedulaUsuario', 'nombreUsuario', 'responsable', 'ubicacion', 'sede', 'piso', 'puesto', 'tel', 'idUsuarioRed', 'nombreEquipo'], // Step 0
    ['tipoActa', 'noCasoZonatic', 'fecha', 'equiposEntregados'], // Step 1
    ['softwareInstalado', 'observacionesActa', 'formateoBajoNivel', 'valorTotalEquipo'], // Step 2
    ['induccion', 'manifiestoRespaldo', 'entregadoPorFirma', 'recibidoPorFirma'] // Step 3
];

export function EntregaRetiroForm({ initialData, readOnly = false, onSubmit, isLoading = false, isEditing = false }: EntregaRetiroFormProps) {
    const { toast } = useToast();
    const [isSearching, setIsSearching] = useState(false);
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [alertInfo, setAlertInfo] = useState({ title: '', description: '' });
    const [step, setStep] = useState(0);

    const form = useForm<EntregaRetiroActaData>({
        resolver: zodResolver(EntregaRetiroActaDataSchema),
        defaultValues: initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues,
        mode: 'onChange',
    });

    const { control, handleSubmit: handleHookSubmit, getValues, setValue, reset, trigger, watch } = form;
    const { fields: equiposFields, append: appendEquipo, remove: removeEquipo } = useFieldArray({ control, name: "equiposEntregados" });
    const { fields: softwareFields, append: appendSoftware, remove: removeSoftware } = useFieldArray({ control, name: "softwareInstalado" });
    
    // Step navigation
    const nextStep = async () => {
        const fieldsToValidate = stepsFields[step];
        const isValid = await trigger(fieldsToValidate as any[], { shouldFocus: true });
        if (isValid) {
            setStep(prev => Math.min(prev + 1, 3));
        } else {
            toast({
                title: "Campos Incompletos",
                description: "Por favor, completa todos los campos requeridos en este paso.",
                variant: "destructive"
            });
        }
    };
    const prevStep = () => setStep(prev => Math.max(prev - 1, 0));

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
      } else {
        setAlertInfo({ title: "No encontrado", description: "No se encontró ningún usuario con ese documento en la planta de personal." });
        setIsAlertOpen(true);
      }
    };
    
    useEffect(() => {
        const dataToReset = initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues;
        // Ensure there is at least one equipment item when the form is new and not from initialData
        if (!initialData && (!dataToReset.equiposEntregados || dataToReset.equiposEntregados.length === 0)) {
            dataToReset.equiposEntregados = [{ tipo: '', marca: '', modelo: '', serial: '', placa: '', nombreRed: '', ubicacion: '' }];
        }
        reset(dataToReset);
    }, [initialData, reset]);
  
    const handleFormSubmit = (data: EntregaRetiroActaData) => {
      if (readOnly || !onSubmit) return;
      onSubmit(data);
    };

    return (
        <FormProvider {...form}>
            <form onSubmit={handleHookSubmit(handleFormSubmit)} className="space-y-4">
                
                <Progress value={(step + 1) * 25} className="w-full h-2 mb-6" />

                <div className="min-h-[500px]">
                    {step === 0 && (
                        <Card>
                            <CardHeader><CardTitle>Paso 1: Datos del Usuario y Equipo</CardTitle><CardDescription>Identifica al usuario y el equipo principal.</CardDescription></CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <FormField name="cedulaUsuario" control={control} render={({field}) => (
                                        <FormItem><FormLabel>Cédula del Usuario</FormLabel><div className="flex gap-2"><FormControl><Input {...field} /></FormControl><Button type="button" size="icon" onClick={handleSearch} disabled={isSearching}>{isSearching ? <Loader2 className="h-4 w-4 animate-spin"/> : <Search className="h-4 w-4"/>}</Button></div><FormMessage /></FormItem>
                                    )}/>
                                    <FormField name="nombreUsuario" control={control} render={({field}) => (
                                        <FormItem><FormLabel>Nombre del Usuario</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                    )}/>
                                </div>
                                <FormField name="responsable" control={control} render={({field}) => (
                                    <FormItem><FormLabel>Responsable</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )}/>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <FormField name="ubicacion" control={control} render={({field}) => (<FormItem><FormLabel>Ubicación/Área</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)}/>
                                    <FormField name="sede" control={control} render={({field}) => (<FormItem><FormLabel>Sede</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)}/>
                                    <FormField name="puesto" control={control} render={({field}) => (<FormItem><FormLabel>Puesto</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)}/>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <FormField name="idUsuarioRed" control={control} render={({field}) => (<FormItem><FormLabel>ID Usuario en Red</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)}/>
                                    <FormField name="nombreEquipo" control={control} render={({field}) => (<FormItem><FormLabel>Nombre del Equipo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)}/>
                                    <FormField name="tel" control={control} render={({field}) => (<FormItem><FormLabel>Teléfono</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)}/>
                                </div>
                            </CardContent>
                        </Card>
                    )}
                    
                    {step === 1 && (
                        <Card>
                            <CardHeader><CardTitle>Paso 2: Detalles de la Operación</CardTitle><CardDescription>Especifica si es una entrega o retiro y lista los equipos involucrados.</CardDescription></CardHeader>
                            <CardContent className="space-y-4">
                               <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                                    <FormField name="tipoActa" control={control} render={({field}) => (
                                        <FormItem><FormLabel>Tipo de Acta</FormLabel><FormControl><RadioGroup onValueChange={field.onChange} value={field.value || ''} className="flex items-center space-x-4 pt-2"><FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="ENTREGA"/></FormControl><FormLabel className="font-normal">Entrega</FormLabel></FormItem><FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="RETIRO"/></FormControl><FormLabel className="font-normal">Retiro</FormLabel></FormItem></RadioGroup></FormControl><FormMessage /></FormItem>
                                    )}/>
                                    <FormField name="noCasoZonatic" control={control} render={({field}) => (<FormItem><FormLabel>Nº Caso Zonatic</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)}/>
                                    <FormField name="fecha" control={control} render={({field}) => (<FormItem className="flex flex-col"><FormLabel>Fecha</FormLabel><DatePicker date={field.value ? new Date(field.value) : undefined} setDate={field.onChange}/></FormItem>)}/>
                               </div>
                               <div>
                                    <Label className="font-semibold">Equipos y Accesorios</Label>
                                    <Accordion type="multiple" className="w-full space-y-2 mt-2">
                                        {equiposFields.map((field, index) => (
                                            <AccordionItem value={`item-${index}`} key={field.id} className="border rounded-lg bg-muted/50">
                                                <AccordionTrigger className="px-4 py-2 text-sm font-medium hover:no-underline flex justify-between">
                                                    <span>Equipo #{index + 1}: {watch(`equiposEntregados.${index}.tipo`) || 'Nuevo Equipo'}</span>
                                                    {!readOnly && (
                                                        <Button type="button" variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); removeEquipo(index); }} className="h-7 w-7">
                                                            <Trash2 className="h-4 w-4 text-destructive"/>
                                                        </Button>
                                                    )}
                                                </AccordionTrigger>
                                                <AccordionContent className="p-4 border-t">
                                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                                         <FormField name={`equiposEntregados.${index}.tipo`} control={control} render={({field}) => (
                                                            <FormItem>
                                                                <FormLabel className="text-xs">Tipo</FormLabel>
                                                                <Select onValueChange={field.onChange} value={field.value}>
                                                                    <FormControl><SelectTrigger disabled={readOnly}><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl>
                                                                    <SelectContent>
                                                                        <SelectItem value="Portátil">Portátil</SelectItem>
                                                                        <SelectItem value="CPU">CPU</SelectItem>
                                                                        <SelectItem value="Monitor">Monitor</SelectItem>
                                                                        <SelectItem value="Impresora">Impresora</SelectItem>
                                                                        <SelectItem value="Otro">Otro</SelectItem>
                                                                    </SelectContent>
                                                                </Select>
                                                            </FormItem>
                                                        )}/>
                                                        <FormField name={`equiposEntregados.${index}.placa`} control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Placa / Activo Fijo</FormLabel><FormControl><Input {...field} disabled={readOnly}/></FormControl></FormItem>)}/>
                                                        <FormField name={`equiposEntregados.${index}.serial`} control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Serial</FormLabel><FormControl><Input {...field} disabled={readOnly}/></FormControl></FormItem>)}/>
                                                        <FormField name={`equiposEntregados.${index}.marca`} control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Marca</FormLabel><FormControl><Input {...field} disabled={readOnly}/></FormControl></FormItem>)}/>
                                                        <FormField name={`equiposEntregados.${index}.modelo`} control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Modelo</FormLabel><FormControl><Input {...field} disabled={readOnly}/></FormControl></FormItem>)}/>
                                                        <FormField name={`equiposEntregados.${index}.nombreRed`} control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Nombre en Red</FormLabel><FormControl><Input {...field} disabled={readOnly}/></FormControl></FormItem>)}/>
                                                        <FormField name={`equiposEntregados.${index}.ubicacion`} control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Ubicación</FormLabel><FormControl><Input {...field} disabled={readOnly}/></FormControl></FormItem>)}/>
                                                    </div>
                                                    <div className="mt-4 text-xs text-muted-foreground">
                                                        🔍 Pendiente de validar en inventario
                                                    </div>
                                                </AccordionContent>
                                            </AccordionItem>
                                        ))}
                                    </Accordion>
                                    {!readOnly && (
                                        <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => appendEquipo({ tipo: '', marca: '', modelo: '', serial: '', placa: '', nombreRed: '', ubicacion: '' })}>
                                            <PlusCircle className="h-4 w-4 mr-2"/>Añadir Equipo
                                        </Button>
                                    )}
                               </div>
                            </CardContent>
                        </Card>
                    )}

                    {step === 2 && (
                         <Card>
                            <CardHeader><CardTitle>Paso 3: Software y Detalles Adicionales</CardTitle><CardDescription>Lista el software instalado y añade cualquier observación relevante.</CardDescription></CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                     <div>
                                        <Label className="font-semibold">Software Instalado</Label>
                                        <div className="border rounded-lg mt-2 overflow-hidden">
                                            <Table>
                                                <TableHeader><TableRow><TableHead>Software</TableHead><TableHead>Versión</TableHead><TableHead className="w-12"></TableHead></TableRow></TableHeader>
                                                <TableBody>
                                                     {softwareFields.map((field, index) => (
                                                        <TableRow key={field.id}>
                                                            <TableCell><FormField name={`softwareInstalado.${index}.software`} control={control} render={({field}) => <Input {...field} placeholder="Ej: Office 365" disabled={readOnly} className="h-8 text-xs"/>}/></TableCell>
                                                            <TableCell><FormField name={`softwareInstalado.${index}.version`} control={control} render={({field}) => <Input {...field} placeholder="Ej: 2024" disabled={readOnly} className="h-8 text-xs"/>}/></TableCell>
                                                            <TableCell>
                                                                {!readOnly && <Button type="button" size="icon" variant="ghost" onClick={() => removeSoftware(index)} className="h-8 w-8"><Trash2 className="h-4 w-4 text-destructive"/></Button>}
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                        {!readOnly && <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => appendSoftware({ software: '', version: ''})}><PlusCircle className="h-4 w-4 mr-2"/>Añadir Software</Button>}
                                    </div>
                                     <div className="space-y-4">
                                         <FormField name="observacionesActa" control={control} render={({field}) => (<FormItem><FormLabel>Observaciones</FormLabel><FormControl><Textarea {...field} rows={4} placeholder="Cualquier detalle adicional sobre el estado de los equipos..." disabled={readOnly}/></FormControl></FormItem>)}/>
                                         <FormField name="valorTotalEquipo" control={control} render={({field}) => (<FormItem><FormLabel>Valor Total del Equipo</FormLabel><FormControl><Textarea {...field} rows={2} disabled={readOnly}/></FormControl></FormItem>)}/>
                                         <FormField name="formateoBajoNivel" control={control} render={({field}) => (<FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={readOnly}/></FormControl><div className="space-y-1 leading-none"><FormLabel>Se realizó formateo a bajo nivel</FormLabel></div></FormItem>)}/>
                                     </div>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {step === 3 && (
                        <Card>
                            <CardHeader><CardTitle>Paso 4: Legalización y Firmas</CardTitle><CardDescription>Lee los manifiestos y procede con las firmas para formalizar el acta.</CardDescription></CardHeader>
                            <CardContent className="space-y-6">
                                <Accordion type="multiple" collapsible className="w-full">
                                  <AccordionItem value="item-1">
                                    <AccordionTrigger>Manifiesto de Responsabilidad</AccordionTrigger>
                                    <AccordionContent className="text-xs text-muted-foreground p-2">El equipo de cómputo, accesorios y disco duro externo (en caso que se asigne) relacionado anteriormente se me entrega en condición de trabajo, el mismo estará bajo mi responsabilidad y cuidado...</AccordionContent>
                                  </AccordionItem>
                                  <AccordionItem value="item-2">
                                    <AccordionTrigger>Inducción de Políticas</AccordionTrigger>
                                    <AccordionContent className="space-y-2 p-2">
                                         <FormField control={control} name="induccion.hardware" render={({field}) => (<FormItem className="flex items-center gap-2"><FormControl><Checkbox checked={!!field.value} onCheckedChange={field.onChange} disabled={readOnly}/></FormControl><FormLabel className="text-sm font-normal">Induccion buen uso de hardware y dispositivos</FormLabel></FormItem>)}/>
                                         <FormField control={control} name="induccion.software" render={({field}) => (<FormItem className="flex items-center gap-2"><FormControl><Checkbox checked={!!field.value} onCheckedChange={field.onChange} disabled={readOnly}/></FormControl><FormLabel className="text-sm font-normal">Induccion buen uso de Software e internet</FormLabel></FormItem>)}/>
                                         <FormField control={control} name="induccion.seguridad" render={({field}) => (<FormItem className="flex items-center gap-2"><FormControl><Checkbox checked={!!field.value} onCheckedChange={field.onChange} disabled={readOnly}/></FormControl><FormLabel className="text-sm font-normal">Induccion respaldo, seguridad...</FormLabel></FormItem>)}/>
                                    </AccordionContent>
                                  </AccordionItem>
                                   <AccordionItem value="item-3">
                                    <AccordionTrigger>Manifiesto de Respaldo (Retiro)</AccordionTrigger>
                                    <AccordionContent className="flex items-center gap-2 p-2">
                                         <FormField control={control} name="manifiestoRespaldo" render={({field}) => (<FormItem className="flex items-center gap-2"><FormControl><Checkbox checked={!!field.value} onCheckedChange={field.onChange} disabled={readOnly}/></FormControl><FormLabel className="text-sm font-normal">Manifiesto que tengo respaldo de mi información...</FormLabel></FormItem>)}/>
                                    </AccordionContent>
                                  </AccordionItem>
                                </Accordion>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                                     <SignatureField label="Entregado por:" nameFieldName="entregadoPorNombre" ccFieldName={null} signatureFieldName="entregadoPorFirma" isReadOnly={readOnly} control={control} />
                                     <SignatureField label="Recibido a conformidad por:" nameFieldName="recibidoPorNombre" ccFieldName={null} signatureFieldName="recibidoPorFirma" isReadOnly={readOnly} control={control} />
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </div>

                <div className="flex justify-between mt-8">
                    <Button type="button" variant="outline" onClick={prevStep} disabled={step === 0}>
                        <ArrowLeft className="mr-2 h-4 w-4"/>
                        Anterior
                    </Button>
                    {step < 3 ? (
                        <Button type="button" onClick={nextStep}>
                            Siguiente <ArrowRight className="ml-2 h-4 w-4"/>
                        </Button>
                    ) : (
                        !readOnly && <Button size="lg" type="submit" disabled={isLoading}>{isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}{isEditing ? 'Actualizar Acta' : 'Guardar y Finalizar Acta'}</Button>
                    )}
                </div>
            </form>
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
        </FormProvider>
    );
}

