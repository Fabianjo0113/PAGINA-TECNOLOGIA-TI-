
"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { useForm, Controller, useFieldArray, type UseFormReturn } from 'react-hook-form';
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

export function EntregaRetiroForm({ initialData, readOnly = false, onSubmit, isLoading = false, isEditing = false }: EntregaRetiroFormProps) {
    const { toast } = useToast();
    const [isSearching, setIsSearching] = useState(false);
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [alertInfo, setAlertInfo] = useState({ title: '', description: '' });

    const form = useForm<EntregaRetiroActaData>({
        resolver: zodResolver(EntregaRetiroActaDataSchema),
        defaultValues: initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues,
    });

    const { control, handleSubmit: handleHookSubmit, getValues, setValue, reset, watch } = form;
    const { fields: softwareFields, append: appendSoftware, remove: removeSoftware } = useFieldArray({ control, name: "softwareInstalado" });
  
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
    
    const DeviceInputRow = ({ deviceName, fieldNamePrefix }: { deviceName: string, fieldNamePrefix: 'cpu' | 'monitor' | 'portatil' | 'impresora' | 'otroDispositivo' }) => (
        <TableRow>
            <TableCell className="font-semibold p-1 border-r border-black">{deviceName}</TableCell>
            <TableCell className="p-1 border-r border-black"><FormField name={`${fieldNamePrefix}.placa`} control={control} render={({field}) => <FormControl><Input {...field} disabled={readOnly} className="h-7 text-xs" /></FormControl>}/></TableCell>
            <TableCell className="p-1 border-r border-black"><FormField name={`${fieldNamePrefix}.serial`} control={control} render={({field}) => <FormControl><Input {...field} disabled={readOnly} className="h-7 text-xs"/></FormControl>}/></TableCell>
            <TableCell className="p-1 border-r border-black"><FormField name={`${fieldNamePrefix}.marca`} control={control} render={({field}) => <FormControl><Input {...field} disabled={readOnly} className="h-7 text-xs"/></FormControl>}/></TableCell>
            <TableCell className="p-1"><FormField name={`${fieldNamePrefix}.modelo`} control={control} render={({field}) => <FormControl><Input {...field} disabled={readOnly} className="h-7 text-xs"/></FormControl>}/></TableCell>
        </TableRow>
    );

    return (
        <div className="h-full flex flex-col gap-6">
            <Form {...form}>
            <form onSubmit={handleHookSubmit(handleFormSubmit)} className="space-y-2">
                <Card className="max-w-4xl mx-auto shadow-lg">
                    <CardContent className="p-2 sm:p-4 text-[10px]">
                        <div className="flex justify-between items-start mb-1 border-b pb-2">
                            <div className="flex flex-col items-center">
                                <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutual SER" width={140} height={50} data-ai-hint="company logo"/>
                            </div>
                            <div className="text-center flex-grow">
                                <h1 className="font-bold text-base">FORMATO ACTA DE ENTREGA O RETIRO DE EQUIPOS DE CÓMPUTO</h1>
                                <p className="text-[9px] mt-1">{watch('objetivo')}</p>
                            </div>
                            <div className="w-[120px] flex flex-col items-center justify-center">
                                <Image src="https://i.ibb.co/LQrM2Th/image.png" alt="ISO 9001" width={50} height={50} data-ai-hint="certification logo"/>
                                <FormField name="noCasoZonatic" control={control} render={({ field }) => (
                                    <FormItem className="w-full mt-1">
                                        <FormLabel className="text-[9px]">No Caso:</FormLabel>
                                        <FormControl><Input {...field} disabled={readOnly} className="h-6 text-xs"/></FormControl>
                                    </FormItem>
                                )}/>
                            </div>
                        </div>

                        {/* DATOS EQUIPO */}
                         <div className="border border-black p-1 rounded-sm text-xs">
                             <h3 className="font-bold text-center text-xs mb-1 bg-gray-100 p-1">DATOS EQUIPO</h3>
                             <div className="grid grid-cols-12 gap-x-2 p-1">
                                <div className="col-span-3"><FormField name="fecha" control={control} render={({field}) => <FormItem><FormLabel className="text-[9px] font-bold">Fecha</FormLabel><FormControl><Input type="date" {...field} disabled={readOnly} className="h-7 text-[9px]"/></FormControl></FormItem>}/></div>
                                <div className="col-span-5"><FormField name="ubicacion" control={control} render={({field}) => <FormItem><FormLabel className="text-[9px] font-bold">Ubicación</FormLabel><FormControl><Input {...field} disabled={readOnly} className="h-7 text-[9px]"/></FormControl></FormItem>}/></div>
                                <div className="col-span-4"><FormField name="tipoActa" control={control} render={({field}) => <FormItem><FormControl><RadioGroup onValueChange={field.onChange} value={field.value || ''} className="flex items-center justify-end space-x-2 pt-4"><FormItem className="flex items-center space-x-1"><FormControl><RadioGroupItem value="ENTREGA" disabled={readOnly} className="h-3 w-3"/></FormControl><FormLabel className="font-normal text-[9px]">ENTREGA</FormLabel></FormItem><FormItem className="flex items-center space-x-1"><FormControl><RadioGroupItem value="RETIRO" disabled={readOnly} className="h-3 w-3"/></FormControl><FormLabel className="font-normal text-[9px]">RETIRO</FormLabel></FormItem></RadioGroup></FormControl></FormItem>}/></div>
                             </div>
                             <div className="grid grid-cols-12 gap-x-2 p-1">
                                <div className="col-span-8"><FormField name="nombreUsuario" control={control} render={({field}) => <FormItem><FormLabel className="text-[9px] font-bold">Nombre del usuario</FormLabel><FormControl><Input {...field} disabled={readOnly} className="h-7 text-[9px]"/></FormControl></FormItem>}/></div>
                                <div className="col-span-4"><FormField name="cedulaUsuario" control={control} render={({field}) => <FormItem><FormLabel className="text-[9px] font-bold">C.C:</FormLabel><FormControl><Input {...field} onKeyDown={handleKeyDown} disabled={readOnly} className="h-7 text-[9px]"/></FormControl></FormItem>}/></div>
                             </div>
                             <div className="grid grid-cols-12 gap-x-2 p-1">
                                <div className="col-span-4"><FormField name="sede" control={control} render={({field}) => <FormItem><FormLabel className="text-[9px] font-bold">Sede</FormLabel><FormControl><Input {...field} disabled={readOnly} className="h-7 text-[9px]"/></FormControl></FormItem>}/></div>
                                <div className="col-span-2"><FormField name="piso" control={control} render={({field}) => <FormItem><FormLabel className="text-[9px] font-bold">Piso</FormLabel><FormControl><Input {...field} disabled={readOnly} className="h-7 text-[9px]"/></FormControl></FormItem>}/></div>
                                <div className="col-span-2"><FormField name="puesto" control={control} render={({field}) => <FormItem><FormLabel className="text-[9px] font-bold">Puesto</FormLabel><FormControl><Input {...field} disabled={readOnly} className="h-7 text-[9px]"/></FormControl></FormItem>}/></div>
                                <div className="col-span-4"><FormField name="tel" control={control} render={({field}) => <FormItem><FormLabel className="text-[9px] font-bold">Teléfono</FormLabel><FormControl><Input {...field} disabled={readOnly} className="h-7 text-[9px]"/></FormControl></FormItem>}/></div>
                             </div>
                             <div className="grid grid-cols-12 gap-x-2 p-1">
                                <div className="col-span-6"><FormField name="idUsuarioRed" control={control} render={({field}) => <FormItem><FormLabel className="text-[9px] font-bold">ID usuario en la red</FormLabel><FormControl><Input {...field} disabled={readOnly} className="h-7 text-[9px]"/></FormControl></FormItem>}/></div>
                                <div className="col-span-6"><FormField name="nombreEquipo" control={control} render={({field}) => <FormItem><FormLabel className="text-[9px] font-bold">Nombre de Equipo</FormLabel><FormControl><Input {...field} disabled={readOnly} className="h-7 text-[9px]"/></FormControl></FormItem>}/></div>
                             </div>
                             <div className="p-1"><FormField name="responsable" control={control} render={({field}) => <FormItem><FormLabel className="text-[9px] font-bold">Responsable:</FormLabel><FormControl><Input {...field} disabled={readOnly} className="h-7 text-[9px]"/></FormControl></FormItem>}/></div>
                         </div>
                        
                        {/* Equipment Table */}
                        <Table className="mt-2 border border-black text-xs">
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="p-1 border-r border-black w-24">Equipo</TableHead>
                                    <TableHead className="p-1 border-r border-black w-24">Placa</TableHead>
                                    <TableHead className="p-1 border-r border-black w-36">S/N</TableHead>
                                    <TableHead className="p-1 border-r border-black w-32">Marca</TableHead>
                                    <TableHead className="p-1 border-r border-black w-32">Modelo</TableHead>
                                    <TableHead className="p-1">Accesorios</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                <DeviceInputRow deviceName="Cpu" fieldNamePrefix="cpu" />
                                <DeviceInputRow deviceName="Monitor" fieldNamePrefix="monitor" />
                                <DeviceInputRow deviceName="Portátil" fieldNamePrefix="portatil" />
                                <DeviceInputRow deviceName="Impresora" fieldNamePrefix="impresora" />
                                <DeviceInputRow deviceName="Otro Dispositivo" fieldNamePrefix="otroDispositivo" />
                            </TableBody>
                        </Table>


                         <div className="border border-black border-t-0 p-1 text-[9px]"><FormField name="observacionesActa" control={control} render={({field}) => (<FormItem><FormLabel className="font-bold">OBSERVACIONES:</FormLabel><FormControl><Textarea {...field} rows={1} disabled={readOnly} className="text-[9px] border-none p-0 focus-visible:ring-0 resize-none" /></FormControl></FormItem>)}/></div>
                         <div className="border border-black border-t-0 p-1 text-[9px] flex items-center gap-2"><FormField name="formateoBajoNivel" control={control} render={({field}) => (<FormItem className="flex items-center gap-2"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={readOnly} className="h-3 w-3"/></FormControl><FormLabel className="font-bold">FORMATEO DISCO BAJO NIVEL:</FormLabel></FormItem>)}/> <span className="text-[8px]">Aplica para todos los equipos retirados según procedimiento de formateo</span></div>
                        
                        <div className="grid grid-cols-2 gap-2 mt-2">
                             {/* Software Table */}
                             <div className="border border-black">
                                <h3 className="font-bold text-center text-xs p-1 bg-gray-100 border-b border-black">SOFTWARE INSTALADO</h3>
                                <Table className="text-xs">
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="p-1 h-auto border-r border-black">Software</TableHead>
                                            <TableHead className="p-1 h-auto">Versión</TableHead>
                                            {!readOnly && <TableHead className="w-8 p-1 h-auto"></TableHead>}
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {softwareFields.map((field, index) => (
                                            <TableRow key={field.id}>
                                                <TableCell className="p-1 border-r"><FormField name={`softwareInstalado.${index}.software`} control={control} render={({field}) => (<FormControl><Input {...field} disabled={readOnly} className="h-7 text-xs"/></FormControl>)}/></TableCell>
                                                <TableCell className="p-1"><FormField name={`softwareInstalado.${index}.version`} control={control} render={({field}) => (<FormControl><Input {...field} disabled={readOnly} className="h-7 text-xs"/></FormControl>)}/></TableCell>
                                                {!readOnly && <TableCell className="p-1"><Button type="button" variant="ghost" size="icon" onClick={() => removeSoftware(index)} className="h-7 w-7"><Trash2 className="h-4 w-4 text-destructive"/></Button></TableCell>}
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                                {!readOnly && <Button type="button" size="sm" variant="outline" onClick={() => appendSoftware({ software: '', version: ''})} className="m-2 h-7 px-2 text-xs"><PlusCircle className="mr-1 h-3 w-3"/>Añadir Fila</Button>}
                            </div>
                            
                            {/* Valor Total */}
                            <div className="border border-black flex flex-col">
                                <h3 className="font-bold text-center text-xs p-1 bg-gray-100 border-b border-black">Valor Total del equipo</h3>
                                <FormField name="valorTotalEquipo" control={control} render={({ field }) => (
                                    <FormItem className="flex-grow p-1">
                                        <FormControl><Textarea {...field} disabled={readOnly} className="text-[8px] h-full border-none resize-none" /></FormControl>
                                    </FormItem>
                                )}/>
                            </div>
                        </div>
                        <div className="text-[8px]/[9px] p-1 border border-black border-t-0">El equipo de cómputo, accesorios y disco duro externo (en caso que se asigne) relacionado anteriormente se me entrega en condición de trabajo, el mismo estará bajo mi responsabilidad y cuidado. Me comprometo no instalar ningún software que no esté autorizado por la Gerencia de Tecnología de la información de MUTUAL SER EPS-S.</div>
                        
                        <div className="grid grid-cols-2 gap-0 mt-2">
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
