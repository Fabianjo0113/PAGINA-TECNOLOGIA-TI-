
"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { useForm, Controller, useFieldArray, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { EntregaRetiroActaDataSchema, type EntregaRetiroActaData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Save, Trash, Check, Pencil, X, PlusCircle, Laptop, Monitor, Printer, Scan, Cpu as CpuIcon, ArrowLeft, ArrowRight, Search, Loader2 } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { SignatureField } from './signature-field';
import { findPersonalByCedula } from '@/lib/actions/planta-personal';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "./ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";


interface EntregaRetiroFormProps {
  initialData?: Partial<EntregaRetiroActaData>;
  readOnly?: boolean;
  onSubmit?: (data: EntregaRetiroActaData) => Promise<void>;
  isLoading?: boolean;
  isEditing?: boolean;
}

const defaultFormValues = EntregaRetiroActaDataSchema.parse({});

const DeviceDetails = ({ type, title, icon: Icon, form, readOnly }: { type: 'cpu' | 'monitor' | 'portatil' | 'impresora' | 'otroDispositivo', title: string, icon: React.ElementType, form: UseFormReturn<EntregaRetiroActaData>, readOnly?: boolean }) => (
    <TableRow>
        <TableCell className="font-semibold border-r p-1 text-xs">{title}</TableCell>
        <TableCell className="p-1"><FormField control={form.control} name={`${type}.placa`} render={({ field }) => ( readOnly ? <p className="text-xs">{field.value || ''}</p> : <FormControl><Input {...field} value={field.value || ''} className="h-8 text-xs"/></FormControl> )}/></TableCell>
        <TableCell className="p-1"><FormField control={form.control} name={`${type}.sn`} render={({ field }) => ( readOnly ? <p className="text-xs">{field.value || ''}</p> : <FormControl><Input {...field} value={field.value || ''} className="h-8 text-xs"/></FormControl> )}/></TableCell>
        <TableCell className="p-1"><FormField control={form.control} name={`${type}.marca`} render={({ field }) => ( readOnly ? <p className="text-xs">{field.value || ''}</p> : <FormControl><Input {...field} value={field.value || ''} className="h-8 text-xs"/></FormControl> )}/></TableCell>
        <TableCell className="p-1"><FormField control={form.control} name={`${type}.modelo`} render={({ field }) => ( readOnly ? <p className="text-xs">{field.value || ''}</p> : <FormControl><Input {...field} value={field.value || ''} className="h-8 text-xs"/></FormControl> )}/></TableCell>
    </TableRow>
);


export function EntregaRetiroForm({ initialData, readOnly = false, onSubmit, isLoading = false, isEditing = false }: EntregaRetiroFormProps) {
    const { toast } = useToast();
    const [isSearching, setIsSearching] = useState(false);
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [alertInfo, setAlertInfo] = useState({ title: '', description: '' });

    const form = useForm<EntregaRetiroActaData>({
        resolver: zodResolver(EntregaRetiroActaDataSchema),
        defaultValues: initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues,
    });

    const { control, handleSubmit: handleHookSubmit, getValues, setValue, reset } = form;
    const { fields, append, remove } = useFieldArray({ control, name: "softwareInstalado" });
  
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

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => { if (event.key === 'Enter') { event.preventDefault(); handleSearch(); } };
  
    useEffect(() => {
      reset(initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues);
    }, [initialData, reset]);
  
    const handleFormSubmit = (data: EntregaRetiroActaData) => {
      if (readOnly || !onSubmit) return;
      onSubmit(data);
    };
  
    return (
        <div className="h-full flex flex-col gap-6">
            <Form {...form}>
            <form onSubmit={handleHookSubmit(handleFormSubmit)} className="space-y-2">
                <Card className="max-w-4xl mx-auto shadow-lg">
                    <CardContent className="p-2 sm:p-4 text-[10px]">
                        <div className="flex justify-between items-start mb-1 border-b pb-2">
                            <div className="flex flex-col items-center">
                                <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutual SER" width={140} height={50} data-ai-hint="company logo"/>
                                <p className="text-xs font-semibold">Atención sin tanta vuelta</p>
                            </div>
                            <div className="text-center flex-grow">
                                <h1 className="font-bold text-base">FORMATO ACTA DE ENTREGA / RETIRO ACTIVOS TECNOLOGICOS</h1>
                                <p className="text-[9px] mt-1">{form.getValues('objetivo')}</p>
                            </div>
                            <div className="w-[80px] flex justify-center">
                                <Image src="https://i.ibb.co/LQrM2Th/image.png" alt="ISO 9001" width={50} height={50} data-ai-hint="certification logo"/>
                            </div>
                        </div>

                        {/* DATOS DE DISPOSITIVO */}
                        <div className="border border-black p-2 rounded-sm space-y-1">
                            <h3 className="font-bold text-center text-xs mb-1">DATOS DE DISPOSITIVO</h3>
                             <div className="grid grid-cols-6 gap-x-2 gap-y-1 items-end">
                                <FormField name="fecha" control={control} render={({ field }) => (<FormItem className="col-span-2"><FormLabel className="text-[9px]">Fecha</FormLabel><FormControl><Input type="date" {...field} disabled={readOnly} className="h-7 text-[9px]" /></FormControl></FormItem>)} />
                                <FormField name="ubicacion" control={control} render={({ field }) => (<FormItem className="col-span-4"><FormLabel className="text-[9px]">Ubicación</FormLabel><FormControl><Input {...field} disabled={readOnly} className="h-7 text-[9px]" /></FormControl></FormItem>)} />
                                <FormField name="nombreUsuario" control={control} render={({ field }) => (<FormItem className="col-span-3"><FormLabel className="text-[9px]">Nombre del usuario</FormLabel><FormControl><Input {...field} disabled={readOnly} className="h-7 text-[9px]" /></FormControl></FormItem>)} />
                                <FormField name="cedulaUsuario" control={control} render={({ field }) => (<FormItem className="col-span-3"><FormLabel className="text-[9px]">CC</FormLabel><div className="flex gap-1"><FormControl><Input {...field} onKeyDown={handleKeyDown} disabled={readOnly} className="h-7 text-[9px]"/></FormControl><Button type="button" size="icon" variant="ghost" onClick={handleSearch} disabled={isSearching || readOnly} className="h-7 w-7">{isSearching ? <Loader2 className="h-3 w-3 animate-spin"/> : <Search className="h-3 w-3"/>}</Button></div></FormItem>)} />
                                <FormField name="sede" control={control} render={({ field }) => (<FormItem className="col-span-1"><FormLabel className="text-[9px]">Sede</FormLabel><FormControl><Input {...field} disabled={readOnly} className="h-7 text-[9px]" /></FormControl></FormItem>)} />
                                <FormField name="piso" control={control} render={({ field }) => (<FormItem className="col-span-1"><FormLabel className="text-[9px]">Piso</FormLabel><FormControl><Input {...field} disabled={readOnly} className="h-7 text-[9px]" /></FormControl></FormItem>)} />
                                <FormField name="puesto" control={control} render={({ field }) => (<FormItem className="col-span-2"><FormLabel className="text-[9px]">Puesto</FormLabel><FormControl><Input {...field} disabled={readOnly} className="h-7 text-[9px]" /></FormControl></FormItem>)} />
                                <FormField name="tel" control={control} render={({ field }) => (<FormItem className="col-span-2"><FormLabel className="text-[9px]">Teléfono</FormLabel><FormControl><Input {...field} disabled={readOnly} className="h-7 text-[9px]" /></FormControl></FormItem>)} />
                                <FormField name="idUsuarioRed" control={control} render={({ field }) => (<FormItem className="col-span-3"><FormLabel className="text-[9px]">ID usuario en la red</FormLabel><FormControl><Input {...field} disabled={readOnly} className="h-7 text-[9px]" /></FormControl></FormItem>)} />
                                <FormField name="nombreEquipo" control={control} render={({ field }) => (<FormItem className="col-span-3"><FormLabel className="text-[9px]">Nombre de Equipo</FormLabel><FormControl><Input {...field} disabled={readOnly} className="h-7 text-[9px]" /></FormControl></FormItem>)} />
                                <FormField name="responsable" control={control} render={({ field }) => (<FormItem className="col-span-4"><FormLabel className="text-[9px]">Responsable</FormLabel><FormControl><Input {...field} disabled={readOnly} className="h-7 text-[9px]" /></FormControl></FormItem>)} />
                                <FormField name="tipoActa" control={control} render={({ field }) => (<FormItem className="col-span-2"><FormControl><RadioGroup onValueChange={field.onChange} value={field.value || ''} className="flex items-center space-x-2 pt-4"><FormItem className="flex items-center space-x-1"><FormControl><RadioGroupItem value="ENTREGA" disabled={readOnly} className="h-3 w-3"/></FormControl><FormLabel className="font-normal text-[9px]">ENTREGA</FormLabel></FormItem><FormItem className="flex items-center space-x-1"><FormControl><RadioGroupItem value="RETIRO" disabled={readOnly} className="h-3 w-3"/></FormControl><FormLabel className="font-normal text-[9px]">RETIRO</FormLabel></FormItem></RadioGroup></FormControl></FormItem>)} />
                            </div>
                        </div>

                        {/* Equipos y Accesorios Table */}
                        <div className="grid grid-cols-12 gap-0 border border-black">
                            <div className="col-span-8 border-r border-black">
                                <Table className="text-xs">
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-[100px] border-r p-1 text-xs h-auto">Equipo</TableHead>
                                            <TableHead className="border-r p-1 text-xs h-auto">Placa</TableHead>
                                            <TableHead className="border-r p-1 text-xs h-auto">S/N</TableHead>
                                            <TableHead className="border-r p-1 text-xs h-auto">Marca</TableHead>
                                            <TableHead className="p-1 text-xs h-auto">Modelo</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        <DeviceDetails type="cpu" title="Cpu" icon={CpuIcon} form={form} readOnly={readOnly} />
                                        <DeviceDetails type="monitor" title="Monitor" icon={Monitor} form={form} readOnly={readOnly} />
                                        <DeviceDetails type="portatil" title="Portátil" icon={Laptop} form={form} readOnly={readOnly} />
                                        <DeviceDetails type="impresora" title="Impresora" icon={Printer} form={form} readOnly={readOnly} />
                                        <DeviceDetails type="otroDispositivo" title="Otro Dispositivo" icon={Scan} form={form} readOnly={readOnly} />
                                    </TableBody>
                                </Table>
                            </div>
                             <div className="col-span-4 p-2">
                                <h3 className="font-bold text-center text-xs mb-1">Accesorios</h3>
                                <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-xxs">
                                    {(['ddExt', 'memoriaUsb', 'mouse', 'adaptador', 'diadema', 'guaya', 'teclado', 'baseDisipadora'] as const).map(acc => (
                                        <FormField key={acc} control={control} name={`accesorios.${acc}`} render={({ field }) => (
                                            <FormItem className="flex items-center space-x-1"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={readOnly} className="h-3 w-3"/></FormControl><FormLabel className="font-normal capitalize text-xxs">{acc.replace('ddExt', 'D.D EXT').replace('memoriaUsb', 'Memoria USB').replace('baseDisipadora', 'Base Disp.')}</FormLabel></FormItem>
                                        )} />
                                    ))}
                                </div>
                                <FormField name="accesorios.descripcionPartes" control={control} render={({field}) => (
                                    <FormItem className="mt-1"><FormLabel className="text-xxs font-bold">Desc. partes:</FormLabel><FormControl><Textarea {...field} rows={1} disabled={readOnly} className="text-xxs h-auto p-1" /></FormControl></FormItem>
                                )}/>
                            </div>
                        </div>

                         <div className="border border-black p-1 text-[9px]"><FormField name="observacionesActa" control={control} render={({field}) => (<FormItem><FormLabel className="font-bold">OBSERVACIONES:</FormLabel><FormControl><Textarea {...field} rows={2} disabled={readOnly} className="text-[9px] border-none p-0 focus-visible:ring-0" /></FormControl></FormItem>)}/></div>
                         <div className="border border-black p-1 text-[9px] flex items-center gap-2"><FormField name="formateoBajoNivel" control={control} render={({field}) => (<FormItem className="flex items-center gap-2"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={readOnly} className="h-3 w-3"/></FormControl><FormLabel className="font-bold">FORMATEO DISCO BAJO NIVEL:</FormLabel></FormItem>)}/> <span className="text-[8px]">Aplica para todos los equipos retirados según procedimiento de formateo</span></div>
                        
                         <div className="border border-black p-1 text-xs">
                            <h3 className="font-bold text-center mb-1">SOFTWARE INSTALADO</h3>
                            <Table><TableHeader><TableRow><TableHead className="p-1 h-auto border-r border-black">Software</TableHead><TableHead className="p-1 h-auto">Versión</TableHead>{!readOnly && <TableHead className="w-8 p-1 h-auto"></TableHead>}</TableRow></TableHeader>
                                <TableBody>
                                    {fields.map((field, index) => (
                                        <TableRow key={field.id}>
                                            <TableCell className="p-1 border-r"><FormField name={`softwareInstalado.${index}.software`} control={control} render={({field}) => (<FormControl><Input {...field} disabled={readOnly} className="h-7 text-xs"/></FormControl>)}/></TableCell>
                                            <TableCell className="p-1"><FormField name={`softwareInstalado.${index}.version`} control={control} render={({field}) => (<FormControl><Input {...field} disabled={readOnly} className="h-7 text-xs"/></FormControl>)}/></TableCell>
                                            {!readOnly && <TableCell className="p-1"><Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} className="h-7 w-7"><Trash2 className="h-4 w-4 text-destructive"/></Button></TableCell>}
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                            {!readOnly && <Button type="button" size="sm" variant="outline" onClick={() => append({ software: '', version: ''})} className="mt-2 h-7 px-2 text-xs"><PlusCircle className="mr-1 h-3 w-3"/>Añadir Fila</Button>}
                        </div>

                         <div className="text-[8px]/[10px] space-y-1 border border-black p-1"><p>El equipo de cómputo, accesorios y disco duro externo... se me entrega en condición de trabajo, el mismo estará bajo mi responsabilidad y cuidado...</p><p>Toda la información que éste equipo... pueda contener... es considerada CONFIDENCIAL...</p><p>En caso de tener el equipo... un daño o perjuicio por mal uso... serán bajo mi responsabilidad y costo...</p><p>En caso de robo o pérdida usted se compromete a presentar y notificar inmediatamente...</p></div>
                        
                        <div className="border border-black p-1 text-xs">
                            <h3 className="font-bold text-center mb-1">INDUCCION ESPECIFICA NORMAS DE BUEN USO Y POLITICAS DE SEGURIDAD...</h3>
                            <div className="flex justify-around text-xxs">
                                <FormField name="induccion.hardware" control={control} render={({field}) => (<FormItem className="flex items-center gap-1"><FormControl><Checkbox checked={field.value} disabled={readOnly} className="h-3 w-3"/></FormControl><FormLabel className="font-normal">Induccion buen uso de hardware y dispositivos</FormLabel></FormItem>)}/>
                                <FormField name="induccion.software" control={control} render={({field}) => (<FormItem className="flex items-center gap-1"><FormControl><Checkbox checked={field.value} disabled={readOnly} className="h-3 w-3"/></FormControl><FormLabel className="font-normal">Induccion buen uso de Software e internet</FormLabel></FormItem>)}/>
                                <FormField name="induccion.seguridad" control={control} render={({field}) => (<FormItem className="flex items-center gap-1"><FormControl><Checkbox checked={field.value} disabled={readOnly} className="h-3 w-3"/></FormControl><FormLabel className="font-normal">Induccion respaldo, seguridad...</FormLabel></FormItem>)}/>
                            </div>
                        </div>

                        <div className="border border-black p-1 text-xs">
                             <h3 className="font-bold text-center mb-1">MANIFIESTO DE RESPALDO DE INFORMACION (RETIRO)</h3>
                             <FormField name="manifiestoRespaldo" control={control} render={({field}) => (<FormItem className="flex items-center gap-2 text-xxs"><FormControl><Checkbox checked={field.value} disabled={readOnly} className="h-3 w-3"/></FormControl><FormLabel className="font-normal">Soy consciente de la importancia de la información que maneje en mis labores. Por tanto, manifiesto que tengo respaldo, en la herramienta de respaldo dispuesta por la organización.</FormLabel></FormItem>)}/>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-2 mt-2">
                            <SignatureField label="Entregado por:" nameFieldName="entregadoPorNombre" ccField={null} signatureFieldName="entregadoPorFirma" isReadOnly={readOnly} control={control} />
                            <SignatureField label="Recibido a conformidad por:" nameFieldName="recibidoPorNombre" ccField={null} signatureFieldName="recibidoPorFirma" isReadOnly={readOnly} control={control} />
                        </div>
                    </CardContent>
                </Card>
                {!readOnly && onSubmit && (
                    <div className="flex justify-end pt-4">
                        <Button size="lg" type="submit" disabled={isLoading}>
                            <Save className="mr-2 h-4 w-4" />
                            {isLoading ? (isEditing ? 'Actualizando...' : 'Guardando...') : (isEditing ? 'Actualizar Acta' : 'Guardar Acta')}
                        </Button>
                    </div>
                )}
            </form>
            </Form>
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
}
