
"use client";

import React, { useRef, useState, useEffect, useCallback } from 'react';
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
import { Save, Trash, Check, Pencil, X, PlusCircle, Laptop, Monitor, Printer, Scan, Cpu as CpuIcon } from 'lucide-react';
import SignatureCanvas, { type SignatureCanvasRef } from '@/components/signature-canvas';
import { useToast } from "@/hooks/use-toast";
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import { SignatureField } from './signature-field';

interface EntregaRetiroFormProps {
  initialData?: Partial<EntregaRetiroActaData>;
  readOnly?: boolean;
  onSubmit?: (data: EntregaRetiroActaData) => Promise<void>;
  isLoading?: boolean;
  isEditing?: boolean;
}

const defaultFormValues = EntregaRetiroActaDataSchema.parse({});

const DeviceDetails = ({ type, title, icon: Icon, form, readOnly }: { type: 'cpu' | 'monitor' | 'portatil' | 'impresora' | 'otroDispositivo', title: string, icon: React.ElementType, form: UseFormReturn<EntregaRetiroActaData>, readOnly?: boolean }) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 items-end">
        <FormField control={form.control} name={`${type}.placa`} render={({ field }) => ( <FormItem><FormLabel className="text-xs">Placa</FormLabel>{readOnly ? <p className="text-sm pt-1">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} className="h-9" /></FormControl>}</FormItem> )}/>
        <FormField control={form.control} name={`${type}.sn`} render={({ field }) => ( <FormItem><FormLabel className="text-xs">S/N</FormLabel>{readOnly ? <p className="text-sm pt-1">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} className="h-9" /></FormControl>}</FormItem> )}/>
        <FormField control={form.control} name={`${type}.marca`} render={({ field }) => ( <FormItem><FormLabel className="text-xs">Marca</FormLabel>{readOnly ? <p className="text-sm pt-1">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} className="h-9" /></FormControl>}</FormItem> )}/>
        <FormField control={form.control} name={`${type}.modelo`} render={({ field }) => ( <FormItem><FormLabel className="text-xs">Modelo</FormLabel>{readOnly ? <p className="text-sm pt-1">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} className="h-9" /></FormControl>}</FormItem> )}/>
    </div>
);

export function EntregaRetiroForm({ initialData, readOnly = false, onSubmit, isLoading = false, isEditing = false }: EntregaRetiroFormProps) {
  const form = useForm<EntregaRetiroActaData>({
    resolver: zodResolver(EntregaRetiroActaDataSchema),
    defaultValues: initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues,
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "softwareInstalado",
  });

  useEffect(() => {
    form.reset(initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues);
  }, [initialData, form]);

  const handleFormSubmit = async (formDataFromHook: EntregaRetiroActaData) => {
    if (readOnly || !onSubmit) return;
    await onSubmit(formDataFromHook);
  };
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Información General</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <FormField control={form.control} name="noCasoZonatic" render={({ field }) => (
                    <FormItem><FormLabel>No. Caso Zonatic</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}<FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="fecha" render={({ field }) => (
                    <FormItem><FormLabel>Fecha</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input type="date" {...field} value={field.value || ''} /></FormControl>}<FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="ubicacion" render={({ field }) => (
                    <FormItem><FormLabel>Ubicación</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}<FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="tipoActa" render={({ field }) => (
                    <FormItem><FormLabel>Tipo de Acta</FormLabel>
                        {readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> :
                        <FormControl><RadioGroup onValueChange={field.onChange} value={field.value || ''} className="flex items-center space-x-2 pt-2">
                            <FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="ENTREGA" /></FormControl><FormLabel className="font-normal">Entrega</FormLabel></FormItem>
                            <FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="RETIRO" /></FormControl><FormLabel className="font-normal">Retiro</FormLabel></FormItem>
                        </RadioGroup></FormControl>}
                    <FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="nombreUsuario" render={({ field }) => (
                    <FormItem className="md:col-span-2"><FormLabel>Nombre del usuario</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}<FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="cedulaUsuario" render={({ field }) => (
                    <FormItem className="md:col-span-2"><FormLabel>C.C del Usuario</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}<FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="idUsuarioRed" render={({ field }) => (
                    <FormItem className="md:col-span-2"><FormLabel>ID Usuario en Red</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}<FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="nombreEquipo" render={({ field }) => (
                    <FormItem className="md:col-span-2"><FormLabel>Nombre del Equipo</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}<FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="responsable" render={({ field }) => (
                    <FormItem className="md:col-span-4"><FormLabel>Responsable del Equipo</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}<FormMessage /></FormItem>
                )} />
            </CardContent>
          </Card>
        
        <Card>
            <CardHeader>
                <CardTitle>Detalles de Equipos y Accesorios</CardTitle>
                <CardDescription>Información detallada de los dispositivos implicados.</CardDescription>
            </CardHeader>
            <CardContent>
                <Accordion type="multiple" className="w-full" defaultValue={['cpu', 'portatil']}>
                    <AccordionItem value="cpu">
                        <AccordionTrigger className="font-semibold"><div className="flex items-center gap-2"><CpuIcon className="h-5 w-5 text-primary"/> CPU</div></AccordionTrigger>
                        <AccordionContent className="pt-4 space-y-4">
                            <DeviceDetails type="cpu" title="CPU" icon={CpuIcon} form={form} readOnly={readOnly} />
                            <h4 className="text-sm font-semibold pt-4 border-t">Accesorios CPU</h4>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <FormField control={form.control} name="cpu.accesorios.dDuro" render={({ field }) => ( <FormItem><FormLabel className="text-xs">D. Duro</FormLabel>{readOnly ? <p className="text-sm pt-1">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}</FormItem> )}/>
                                <FormField control={form.control} name="cpu.accesorios.memoria" render={({ field }) => ( <FormItem><FormLabel className="text-xs">Memoria</FormLabel>{readOnly ? <p className="text-sm pt-1">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}</FormItem> )}/>
                                <FormField control={form.control} name="cpu.accesorios.ddExt" render={({ field }) => ( <FormItem><FormLabel className="text-xs">D.D EXT</FormLabel>{readOnly ? <p className="text-sm pt-1">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}</FormItem> )}/>
                                <FormField control={form.control} name="cpu.accesorios.memoriaUsb" render={({ field }) => ( <FormItem><FormLabel className="text-xs">Memoria USB</FormLabel>{readOnly ? <p className="text-sm pt-1">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}</FormItem> )}/>
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                    <AccordionItem value="portatil">
                        <AccordionTrigger className="font-semibold"><div className="flex items-center gap-2"><Laptop className="h-5 w-5 text-primary"/> Portátil</div></AccordionTrigger>
                        <AccordionContent className="pt-4 space-y-4">
                            <DeviceDetails type="portatil" title="Portátil" icon={Laptop} form={form} readOnly={readOnly} />
                            <h4 className="text-sm font-semibold pt-4 border-t">Accesorios Portátil</h4>
                             <div className="flex flex-wrap gap-x-6 gap-y-2">
                                {(['maletin', 'guaya', 'adaptador', 'docking', 'baseDisipadora'] as const).map(acc => (
                                    <FormField key={acc} control={form.control} name={`portatil.accesorios.${acc}`} render={({ field }) => (
                                    <FormItem className="flex flex-row items-center gap-2"><FormControl><Checkbox checked={!!field.value} onCheckedChange={field.onChange} disabled={readOnly} /></FormControl><FormLabel className="font-normal text-sm capitalize">{acc.replace('baseDisipadora', 'Base Disipadora')}</FormLabel></FormItem>
                                    )} />
                                ))}
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                    <AccordionItem value="monitor">
                        <AccordionTrigger className="font-semibold"><div className="flex items-center gap-2"><Monitor className="h-5 w-5 text-primary"/> Monitor</div></AccordionTrigger>
                        <AccordionContent className="pt-4"><DeviceDetails type="monitor" title="Monitor" icon={Monitor} form={form} readOnly={readOnly} /></AccordionContent>
                    </AccordionItem>
                    <AccordionItem value="impresora">
                        <AccordionTrigger className="font-semibold"><div className="flex items-center gap-2"><Printer className="h-5 w-5 text-primary"/> Impresora</div></AccordionTrigger>
                         <AccordionContent className="pt-4 space-y-4">
                            <DeviceDetails type="impresora" title="Impresora" icon={Printer} form={form} readOnly={readOnly} />
                            <h4 className="text-sm font-semibold pt-4 border-t">Accesorios Impresora</h4>
                            <div className="grid grid-cols-2 gap-4">
                                <FormField control={form.control} name="impresora.accesorios.mouse" render={({ field }) => ( <FormItem><FormLabel className="text-xs">Mouse</FormLabel>{readOnly ? <p className="text-sm pt-1">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}</FormItem> )}/>
                                <FormField control={form.control} name="impresora.accesorios.teclado" render={({ field }) => ( <FormItem><FormLabel className="text-xs">Teclado</FormLabel>{readOnly ? <p className="text-sm pt-1">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}</FormItem> )}/>
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                     <AccordionItem value="otro">
                        <AccordionTrigger className="font-semibold"><div className="flex items-center gap-2"><Scan className="h-5 w-5 text-primary"/> Otro Dispositivo</div></AccordionTrigger>
                        <AccordionContent className="pt-4">
                            <DeviceDetails type="otroDispositivo" title="Otro Dispositivo" icon={Scan} form={form} readOnly={readOnly} />
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
            </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle>Software y Observaciones</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <div>
                    <FormLabel className="text-base">Software Instalado</FormLabel>
                    <div className="mt-2 space-y-2">
                        {fields.map((item, index) => (
                            <div key={item.id} className="flex flex-col sm:flex-row items-start gap-4">
                                <FormField
                                    control={form.control}
                                    name={`softwareInstalado.${index}.software`}
                                    render={({ field }) => (
                                        <FormItem className="flex-grow w-full">
                                            <FormLabel className="text-xs sr-only">Software</FormLabel>
                                            <FormControl>
                                                {readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <Input placeholder="Software" {...field} value={field.value || ''} />}
                                            </FormControl>
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name={`softwareInstalado.${index}.version`}
                                    render={({ field }) => (
                                        <FormItem className="w-full sm:w-1/3">
                                            <FormLabel className="text-xs sr-only">Versión</FormLabel>
                                            <div className="flex items-center gap-2">
                                                <FormControl>
                                                    {readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <Input placeholder="Versión" {...field} value={field.value || ''} />}
                                                </FormControl>
                                                {!readOnly && (
                                                    <Button type="button" size="icon" variant="ghost" onClick={() => remove(index)}>
                                                        <Trash className="h-4 w-4 text-destructive" />
                                                    </Button>
                                                )}
                                            </div>
                                        </FormItem>
                                    )}
                                />
                            </div>
                        ))}
                        {!readOnly && (
                            <Button type="button" variant="outline" size="sm" onClick={() => append({ software: '', version: '' })}>
                                <PlusCircle className="mr-2 h-4 w-4" /> Agregar Software
                            </Button>
                        )}
                    </div>
                </div>
                 <FormField control={form.control} name="observacionesActa" render={({ field }) => (
                    <FormItem><FormLabel>Observaciones</FormLabel>{readOnly ? <p className="text-sm pt-2 whitespace-pre-wrap">{field.value || 'N/A'}</p> : <FormControl><Textarea {...field} value={field.value || ''} rows={3} /></FormControl>}<FormMessage /></FormItem>
                )} />
            </CardContent>
        </Card>

        <Card>
            <CardHeader><CardTitle>Firmas de Conformidad</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <SignatureField
                    label="Entregado por:"
                    nameFieldName="entregadoPorNombre"
                    ccFieldName="entregadoPorFirma"
                    signatureFieldName="entregadoPorFirma"
                    isReadOnly={readOnly}
                    initialSignature={initialData?.entregadoPorFirma}
                />
                <SignatureField
                    label="Recibido a conformidad por:"
                    nameFieldName="recibidoPorNombre"
                    ccFieldName="recibidoPorFirma"
                    signatureFieldName="recibidoPorFirma"
                    isReadOnly={readOnly}
                    initialSignature={initialData?.recibidoPorFirma}
                />
            </CardContent>
        </Card>

        {!readOnly && onSubmit && (
            <div className="flex justify-end mt-6">
                <Button size="lg" type="submit" disabled={isLoading} className="bg-blue-600 hover:bg-blue-700">
                    <Save className="mr-2 h-4 w-4" />
                    {isLoading ? (isEditing ? 'Actualizando...' : 'Guardando...') : (isEditing ? 'Actualizar Acta' : 'Guardar Acta')}
                </Button>
            </div>
        )}
      </form>
    </Form>
  );
}
