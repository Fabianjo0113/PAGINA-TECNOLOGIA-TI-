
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
        <TableCell className="font-semibold border-r">{title}</TableCell>
        <TableCell className="p-1"><FormField control={form.control} name={`${type}.placa`} render={({ field }) => ( readOnly ? <p>{field.value || ''}</p> : <FormControl><Input {...field} value={field.value || ''} className="h-8"/></FormControl> )}/></TableCell>
        <TableCell className="p-1"><FormField control={form.control} name={`${type}.sn`} render={({ field }) => ( readOnly ? <p>{field.value || ''}</p> : <FormControl><Input {...field} value={field.value || ''} className="h-8"/></FormControl> )}/></TableCell>
        <TableCell className="p-1"><FormField control={form.control} name={`${type}.marca`} render={({ field }) => ( readOnly ? <p>{field.value || ''}</p> : <FormControl><Input {...field} value={field.value || ''} className="h-8"/></FormControl> )}/></TableCell>
        <TableCell className="p-1"><FormField control={form.control} name={`${type}.modelo`} render={({ field }) => ( readOnly ? <p>{field.value || ''}</p> : <FormControl><Input {...field} value={field.value || ''} className="h-8"/></FormControl> )}/></TableCell>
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
            <form onSubmit={handleHookSubmit(handleFormSubmit)} className="space-y-4">
                {/* All content in a single card */}
                <Card>
                    <CardHeader>
                        <div className="flex justify-between items-center">
                            <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutual SER" width={140} height={50} data-ai-hint="company logo"/>
                            <div className="text-right">
                                <h1 className="font-bold">FORMATO ACTA DE ENTREGA / RETIRO ACTIVOS TECNOLOGICOS</h1>
                                <p className="text-xs text-muted-foreground">Objetivo: {form.getValues('objetivo')}</p>
                            </div>
                            <Image src="https://i.ibb.co/LQrM2Th/image.png" alt="ISO 9001" width={50} height={50} data-ai-hint="certification logo"/>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {/* Datos de Dispositivo */}
                        <div className="border p-2 rounded-md">
                            <h3 className="font-bold text-center mb-2">DATOS DE DISPOSITIVO</h3>
                            <div className="grid grid-cols-6 gap-2">
                                <FormField name="fecha" control={control} render={({ field }) => (<FormItem className="col-span-2"><FormLabel className="text-xs">Fecha</FormLabel><FormControl><Input type="date" {...field} disabled={readOnly} /></FormControl></FormItem>)} />
                                <FormField name="ubicacion" control={control} render={({ field }) => (<FormItem className="col-span-4"><FormLabel className="text-xs">Ubicación</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl></FormItem>)} />
                                <FormField name="nombreUsuario" control={control} render={({ field }) => (<FormItem className="col-span-3"><FormLabel className="text-xs">Nombre del usuario</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl></FormItem>)} />
                                <FormField name="cedulaUsuario" control={control} render={({ field }) => (<FormItem className="col-span-3"><FormLabel className="text-xs">CC</FormLabel><div className="flex gap-2"><FormControl><Input {...field} onKeyDown={handleKeyDown} disabled={readOnly}/></FormControl><Button type="button" size="icon" variant="ghost" onClick={handleSearch} disabled={isSearching || readOnly}>{isSearching ? <Loader2 className="h-4 w-4 animate-spin"/> : <Search className="h-4 w-4"/>}</Button></div></FormItem>)} />
                                <FormField name="sede" control={control} render={({ field }) => (<FormItem className="col-span-2"><FormLabel className="text-xs">Sede</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl></FormItem>)} />
                                <FormField name="piso" control={control} render={({ field }) => (<FormItem className="col-span-1"><FormLabel className="text-xs">Piso</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl></FormItem>)} />
                                <FormField name="puesto" control={control} render={({ field }) => (<FormItem className="col-span-1"><FormLabel className="text-xs">Puesto</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl></FormItem>)} />
                                <FormField name="tel" control={control} render={({ field }) => (<FormItem className="col-span-2"><FormLabel className="text-xs">Teléfono</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl></FormItem>)} />
                                <FormField name="idUsuarioRed" control={control} render={({ field }) => (<FormItem className="col-span-3"><FormLabel className="text-xs">ID usuario en la red</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl></FormItem>)} />
                                <FormField name="nombreEquipo" control={control} render={({ field }) => (<FormItem className="col-span-3"><FormLabel className="text-xs">Nombre de Equipo</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl></FormItem>)} />
                                <FormField name="responsable" control={control} render={({ field }) => (<FormItem className="col-span-6"><FormLabel className="text-xs">Responsable</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl></FormItem>)} />
                                <FormField name="noCasoZtic" control={control} render={({ field }) => (<FormItem className="col-span-3"><FormLabel className="text-xs">No Caso ZTIC-</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl></FormItem>)} />
                                <FormField name="tipoActa" control={control} render={({ field }) => (<FormItem className="col-span-3"><FormLabel className="text-xs invisible">Tipo</FormLabel><FormControl><RadioGroup onValueChange={field.onChange} value={field.value || ''} className="flex items-center space-x-4 pt-2"><FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="ENTREGA" disabled={readOnly}/></FormControl><FormLabel className="font-normal">ENTREGA</FormLabel></FormItem><FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="RETIRO" disabled={readOnly}/></FormControl><FormLabel className="font-normal">RETIRO</FormLabel></FormItem></RadioGroup></FormControl></FormItem>)} />
                            </div>
                        </div>

                        {/* Equipos y Accesorios */}
                        <div className="grid grid-cols-3 gap-2">
                            <div className="col-span-2">
                                <Table className="border text-xs">
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-[100px] border-r"></TableHead>
                                            <TableHead className="border-r">Placa</TableHead>
                                            <TableHead className="border-r">S/N</TableHead>
                                            <TableHead className="border-r">Marca</TableHead>
                                            <TableHead>Modelo</TableHead>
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
                            <div className="col-span-1 border p-2 rounded-md space-y-2">
                                <h3 className="font-bold text-center text-sm">Accesorios</h3>
                                <div className="grid grid-cols-2 gap-2 text-xs">
                                    {(['ddExt', 'diadema', 'memoriaUsb', 'guaya', 'mouse', 'teclado', 'adaptador', 'baseDisipadora'] as const).map(acc => (
                                        <FormField key={acc} control={control} name={`accesorios.${acc}`} render={({ field }) => (
                                            <FormItem className="flex items-center space-x-2"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={readOnly} /></FormControl><FormLabel className="font-normal capitalize text-xs">{acc.replace('ddExt', 'D.D EXT').replace('memoriaUsb', 'Memoria USB').replace('baseDisipadora', 'Base Disipadora')}</FormLabel></FormItem>
                                        )} />
                                    ))}
                                </div>
                                <FormField name="accesorios.descripcionPartes" control={control} render={({field}) => (
                                    <FormItem><FormLabel className="text-xs">Descripción partes entregadas</FormLabel><FormControl><Textarea {...field} rows={3} disabled={readOnly} /></FormControl></FormItem>
                                )}/>
                            </div>
                        </div>

                        {/* ... Resto de las secciones ... */}

                        <div className="border p-2 rounded-md">
                           <FormField name="observacionesActa" control={control} render={({field}) => (
                                <FormItem><FormLabel className="font-bold">OBSERVACIONES:</FormLabel><FormControl><Textarea {...field} rows={2} disabled={readOnly} /></FormControl></FormItem>
                           )}/>
                        </div>
                        <div className="border p-2 rounded-md">
                           <FormField name="formateoBajoNivel" control={control} render={({field}) => (
                                <FormItem className="flex items-center gap-4"><FormLabel className="font-bold">FORMATEO DISCO BAJO NIVEL:</FormLabel><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={readOnly} /></FormControl><FormLabel className="font-normal">Aplica para todos los equipos retirados según procedimiento de formateo</FormLabel></FormItem>
                           )}/>
                        </div>

                        <div className="border p-2 rounded-md">
                            <h3 className="font-bold text-center mb-2">SOFTWARE INSTALADO</h3>
                            <Table>
                                <TableHeader><TableRow><TableHead>Software</TableHead><TableHead className="w-1/3">Versión</TableHead>{!readOnly && <TableHead className="w-8"></TableHead>}</TableRow></TableHeader>
                                <TableBody>
                                    {fields.map((field, index) => (
                                        <TableRow key={field.id}>
                                            <TableCell className="p-1"><FormField name={`softwareInstalado.${index}.software`} control={control} render={({field}) => (<FormControl><Input {...field} disabled={readOnly}/></FormControl>)}/></TableCell>
                                            <TableCell className="p-1"><FormField name={`softwareInstalado.${index}.version`} control={control} render={({field}) => (<FormControl><Input {...field} disabled={readOnly}/></FormControl>)}/></TableCell>
                                            {!readOnly && <TableCell className="p-1"><Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}><Trash className="h-4 w-4 text-destructive"/></Button></TableCell>}
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                            {!readOnly && <Button type="button" size="sm" variant="outline" onClick={() => append({ software: '', version: ''})} className="mt-2"><PlusCircle className="mr-2 h-4 w-4"/>Añadir Fila</Button>}
                        </div>

                        <div className="text-xs space-y-2 border p-2 rounded-md">
                            <p className="text-center font-bold">Valor Total del equipo</p>
                            <p>Todos los equipos de cómputo tienen una vida útil de 5 años, por lo anterior se describe la siguiente regla para el descuento al empleado responsable:</p>
                            <ul className="list-disc list-inside">
                                <li>Menos de 1 año de uso: Valor a descontar será 100%</li>
                                <li>Más de un año de uso:</li>
                            </ul>
                            <p className="pl-4">Valor de tiempo de uso = (Tiempo de uso / Vida útil) x Valor del equipo</p>
                            <p className="pl-4">Valor que descontar = Valor del equipo - Valor depreciación</p>
                        </div>

                        <div className="text-xs space-y-1 border p-2 rounded-md">
                          <p>El equipo de cómputo, accesorios y disco duro externo (en caso que se asigne) relacionado anteriormente se me entrega en condición de trabajo, el mismo estará bajo mi responsabilidad y cuidado. Me comprometo no instalar ningún software que no esté autorizado por la Gerencia de Tecnología de la información de MUTUAL SER EPS-S.</p>
                          <p>Toda la información que éste equipo y disco duro extemo (en caso que se asigne) pueda contener, almacenar o procesar es considerada CONFIDENCIAL. Me comprometo a mantener activo el bloqueo del equipo mediante contraseña para evitar el acceso no autorizado y mantener en ubicación segura el disco duro extemo en caso que sea asignado.</p>
                          <p>En caso de tener el equipo y sus accesorios (incluyendo disco duro extemo si aplica) un daño o perjuicio por mal uso o manipulación del equipo efectuada por parte del usuario o de terceros no autorizados, modificaciones o ampliaciones posteriores no incluidas en la configuración original; daños como oxidación o sulfatación de partes intemas del equipo ocasionados por condiciones climáticas inadecuadas fuera del lugar de trabajo que no garanticen la preservación y cuidado de los mismos; daños ocasionados por causas externas como accidentes (golpes), bebidas o alimentos sobre el equipo, problemas con el suministro de energia(uso de cargadores no adecuados, conexiones a toma corrientes en mal estado o con voltaje diferente al requerido por el equipo), maltrato y situaciones similares, serán bajo mi responsabilidad y costo, para lo cual autorizo a mi empleador MUTUAL SER EPS-S, realizar el descuento respectivo de mi SALARIO y/o de mi LIQUIDACIÓN</p>
                          <p>En caso de robo o pérdida usted se compromete a presentar y notificar inmediatamente a Asistencia Administrativa y al Auxiliar de Servicios de Tecnología de su Regional, interponer el denuncio en la instancia policial correspondiente y presentar este documento a Asistencia Administrativa</p>
                        </div>
                        
                        <div className="border p-2 rounded-md space-y-2">
                            <h3 className="font-bold text-center">INDUCCION ESPECIFICA NORMAS DE BUEN USO Y POLITICAS DE SEGURIDAD DEL SISTEMA DE INFORMACIÓN (INGRESO)</h3>
                            <div className="flex justify-around text-xs">
                                <FormField name="induccion.hardware" control={control} render={({field}) => (<FormItem className="flex items-center gap-2"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={readOnly}/></FormControl><FormLabel>Induccion buen uso de hardware y dispositivos</FormLabel></FormItem>)}/>
                                <FormField name="induccion.software" control={control} render={({field}) => (<FormItem className="flex items-center gap-2"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={readOnly}/></FormControl><FormLabel>Induccion buen uso de Software e internet</FormLabel></FormItem>)}/>
                                <FormField name="induccion.seguridad" control={control} render={({field}) => (<FormItem className="flex items-center gap-2"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={readOnly}/></FormControl><FormLabel>Induccion respaldo, seguridad de la información, uso y acceso ofimatico</FormLabel></FormItem>)}/>
                            </div>
                            <p className="text-xs">Manifiesto que con la firma de la presente acta acepto haber recibido la Induccion de NORMAS DE BUEN USO Y POLITICAS DE SEGURIDAD DEL SISTEMA DE INFORMACIÓN DE MUTUAL SER EPS, así como los términos y condiciones que la organizacion dispone para la seguridad de la información.</p>
                        </div>

                        <div className="border p-2 rounded-md space-y-2">
                             <h3 className="font-bold text-center">MANIFIESTO DE RESPALDO DE INFORMACION (RETIRO)</h3>
                             <FormField name="manifiestoRespaldo" control={control} render={({field}) => (<FormItem className="flex items-center gap-2 text-xs"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={readOnly}/></FormControl><FormLabel>Soy consciente de la importancia de la información que maneje en mis labores. Por tanto, manifiesto que tengo respaldo, en la herramienta de respaldo dispuesta por la organización.</FormLabel></FormItem>)}/>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                            <SignatureField label="Entregado por:" nameFieldName="entregadoPorNombre" ccField={null} signatureFieldName="entregadoPorFirma" isReadOnly={readOnly} control={control} />
                            <SignatureField label="Recibido a conformidad por:" nameFieldName="recibidoPorNombre" ccField={null} signatureFieldName="recibidoPorFirma" isReadOnly={readOnly} control={control} />
                        </div>
                    </CardContent>
                    <CardFooter className="flex flex-col items-center justify-center text-xs text-muted-foreground p-4 border-t">
                        <p>FOR-TIC-07 Versión 03 Aprobado 2021-12-17</p>
                        <p>Aprobó: Junta Directiva</p>
                    </CardFooter>
                </Card>
                {!readOnly && onSubmit && (
                    <div className="flex justify-end pt-4">
                        <Button size="lg" type="submit" disabled={isLoading || !form.formState.isValid}>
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
