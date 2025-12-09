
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
import SignatureCanvas, { type SignatureCanvasRef } from '@/components/signature-canvas';
import { useToast } from "@/hooks/use-toast";
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import { SignatureField } from './signature-field';
import { Progress } from './ui/progress';
import { findPersonalByCedula } from '@/lib/actions';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "./ui/alert-dialog";


interface EntregaRetiroFormProps {
  initialData?: Partial<EntregaRetiroActaData>;
  readOnly?: boolean;
  onSubmit?: (data: EntregaRetiroActaData) => Promise<void>;
  isLoading?: boolean;
  isEditing?: boolean;
}

const defaultFormValues = EntregaRetiroActaDataSchema.parse({});

const DeviceDetails = ({ type, title, icon: Icon, form, readOnly }: { type: 'cpu' | 'monitor' | 'laptop' | 'impresora' | 'otroDispositivo', title: string, icon: React.ElementType, form: UseFormReturn<EntregaRetiroActaData>, readOnly?: boolean }) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 items-end">
        <FormField control={form.control} name={`${type}.placa`} render={({ field }) => ( <FormItem><FormLabel className="text-xs">Placa</FormLabel>{readOnly ? <p className="text-sm pt-1">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} className="h-9" /></FormControl>}</FormItem> )}/>
        <FormField control={form.control} name={`${type}.sn`} render={({ field }) => ( <FormItem><FormLabel className="text-xs">S/N</FormLabel>{readOnly ? <p className="text-sm pt-1">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} className="h-9" /></FormControl>}</FormItem> )}/>
        <FormField control={form.control} name={`${type}.marca`} render={({ field }) => ( <FormItem><FormLabel className="text-xs">Marca</FormLabel>{readOnly ? <p className="text-sm pt-1">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} className="h-9" /></FormControl>}</FormItem> )}/>
        <FormField control={form.control} name={`${type}.modelo`} render={({ field }) => ( <FormItem><FormLabel className="text-xs">Modelo</FormLabel>{readOnly ? <p className="text-sm pt-1">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} className="h-9" /></FormControl>}</FormItem> )}/>
    </div>
);

const Step1 = ({ form, readOnly, onSearch, isSearching }: { form: UseFormReturn<EntregaRetiroActaData>, readOnly?: boolean, onSearch: () => void, isSearching: boolean }) => {
    
    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          onSearch();
        }
    };
    
    return (
        <Card>
            <CardHeader>
                <CardTitle>Paso 1: Información General</CardTitle>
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
                 <FormField control={form.control} name="cedulaUsuario" render={({ field }) => (
                   <FormItem className="md:col-span-2">
                       <FormLabel>C.C del Usuario</FormLabel>
                       <div className="flex items-center gap-2">
                            {readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : (
                                <>
                                    <FormControl><Input {...field} value={field.value || ''} onKeyDown={handleKeyDown} /></FormControl>
                                    <Button type="button" variant="outline" size="icon" onClick={onSearch} disabled={isSearching}>
                                        {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                                    </Button>
                                </>
                            )}
                       </div>
                       <FormMessage />
                   </FormItem>
                )} />
                <FormField control={form.control} name="nombreUsuario" render={({ field }) => (
                    <FormItem className="md:col-span-2"><FormLabel>Nombre del usuario</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}<FormMessage /></FormItem>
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
    );
};

const Step2 = ({ form, readOnly }: { form: UseFormReturn<EntregaRetiroActaData>, readOnly?: boolean }) => (
    <Card>
        <CardHeader>
            <CardTitle>Paso 2: Detalles de Equipos y Accesorios</CardTitle>
        </CardHeader>
        <CardContent>
            <Accordion type="multiple" className="w-full" defaultValue={['cpu', 'laptop']}>
                <AccordionItem value="cpu"><AccordionTrigger className="font-semibold"><div className="flex items-center gap-2"><CpuIcon className="h-5 w-5 text-primary"/> CPU</div></AccordionTrigger><AccordionContent className="pt-4 space-y-4"><DeviceDetails type="cpu" title="CPU" icon={CpuIcon} form={form} readOnly={readOnly} /><h4 className="text-sm font-semibold pt-4 border-t">Accesorios CPU</h4><div className="grid grid-cols-2 md:grid-cols-4 gap-4"><FormField control={form.control} name="cpu.accesorios.dDuro" render={({ field }) => ( <FormItem><FormLabel className="text-xs">D. Duro</FormLabel>{readOnly ? <p className="text-sm pt-1">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}</FormItem> )}/><FormField control={form.control} name="cpu.accesorios.memoria" render={({ field }) => ( <FormItem><FormLabel className="text-xs">Memoria</FormLabel>{readOnly ? <p className="text-sm pt-1">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}</FormItem> )}/><FormField control={form.control} name="cpu.accesorios.ddExt" render={({ field }) => ( <FormItem><FormLabel className="text-xs">D.D EXT</FormLabel>{readOnly ? <p className="text-sm pt-1">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}</FormItem> )}/><FormField control={form.control} name="cpu.accesorios.memoriaUsb" render={({ field }) => ( <FormItem><FormLabel className="text-xs">Memoria USB</FormLabel>{readOnly ? <p className="text-sm pt-1">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}</FormItem> )}/></div></AccordionContent></AccordionItem>
                <AccordionItem value="laptop"><AccordionTrigger className="font-semibold"><div className="flex items-center gap-2"><Laptop className="h-5 w-5 text-primary"/> Laptop</div></AccordionTrigger><AccordionContent className="pt-4 space-y-4"><DeviceDetails type="laptop" title="Laptop" icon={Laptop} form={form} readOnly={readOnly} /><h4 className="text-sm font-semibold pt-4 border-t">Accesorios Laptop</h4><div className="flex flex-wrap gap-x-6 gap-y-2">{(['maletin', 'guaya', 'adaptador', 'docking', 'baseDisipadora'] as const).map(acc => (<FormField key={acc} control={form.control} name={`laptop.accesorios.${acc}`} render={({ field }) => (
                <FormItem className="flex flex-row items-center gap-2"><FormControl><Checkbox checked={!!field.value} onCheckedChange={field.onChange} disabled={readOnly} /></FormControl><FormLabel className="font-normal text-sm capitalize">{acc.replace('baseDisipadora', 'Base Disipadora')}</FormLabel></FormItem>
                )} />))}</div></AccordionContent></AccordionItem>
                <AccordionItem value="monitor"><AccordionTrigger className="font-semibold"><div className="flex items-center gap-2"><Monitor className="h-5 w-5 text-primary"/> Monitor</div></AccordionTrigger><AccordionContent className="pt-4"><DeviceDetails type="monitor" title="Monitor" icon={Monitor} form={form} readOnly={readOnly} /></AccordionContent></AccordionItem>
                <AccordionItem value="impresora"><AccordionTrigger className="font-semibold"><div className="flex items-center gap-2"><Printer className="h-5 w-5 text-primary"/> Impresora</div></AccordionTrigger><AccordionContent className="pt-4 space-y-4"><DeviceDetails type="impresora" title="Impresora" icon={Printer} form={form} readOnly={readOnly} /><h4 className="text-sm font-semibold pt-4 border-t">Accesorios Impresora</h4><div className="grid grid-cols-2 gap-4"><FormField control={form.control} name="impresora.accesorios.mouse" render={({ field }) => ( <FormItem><FormLabel className="text-xs">Mouse</FormLabel>{readOnly ? <p className="text-sm pt-1">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}</FormItem> )}/><FormField control={form.control} name="impresora.accesorios.teclado" render={({ field }) => ( <FormItem><FormLabel className="text-xs">Teclado</FormLabel>{readOnly ? <p className="text-sm pt-1">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}</FormItem> )}/></div></AccordionContent></AccordionItem>
                <AccordionItem value="otro"><AccordionTrigger className="font-semibold"><div className="flex items-center gap-2"><Scan className="h-5 w-5 text-primary"/> Otro Dispositivo</div></AccordionTrigger><AccordionContent className="pt-4"><DeviceDetails type="otroDispositivo" title="Otro Dispositivo" icon={Scan} form={form} readOnly={readOnly} /></AccordionContent></AccordionItem>
            </Accordion>
        </CardContent>
    </Card>
);

const Step3 = ({ form, readOnly }: { form: UseFormReturn<EntregaRetiroActaData>, readOnly?: boolean }) => {
    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "softwareInstalado",
    });
    return (
        <Card>
            <CardHeader>
                <CardTitle>Paso 3: Software y Observaciones</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <div>
                    <FormLabel className="text-base">Software Instalado</FormLabel>
                    <div className="mt-2 space-y-2">
                        {fields.map((item, index) => (
                            <div key={item.id} className="flex flex-col sm:flex-row items-start gap-4">
                                <FormField control={form.control} name={`softwareInstalado.${index}.software`} render={({ field }) => (
                                    <FormItem className="flex-grow w-full"><FormLabel className="text-xs sr-only">Software</FormLabel><FormControl>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <Input placeholder="Software" {...field} value={field.value || ''} />}</FormControl></FormItem>
                                )}/>
                                <FormField control={form.control} name={`softwareInstalado.${index}.version`} render={({ field }) => (
                                    <FormItem className="w-full sm:w-1/3"><FormLabel className="text-xs sr-only">Versión</FormLabel><div className="flex items-center gap-2"><FormControl>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <Input placeholder="Versión" {...field} value={field.value || ''} />}</FormControl>{!readOnly && (<Button type="button" size="icon" variant="ghost" onClick={() => remove(index)}><Trash className="h-4 w-4 text-destructive" /></Button>)}</div></FormItem>
                                )}/>
                            </div>
                        ))}
                        {!readOnly && (<Button type="button" variant="outline" size="sm" onClick={() => append({ software: '', version: '' })}><PlusCircle className="mr-2 h-4 w-4" /> Agregar Software</Button>)}
                    </div>
                </div>
                <FormField control={form.control} name="observacionesActa" render={({ field }) => (
                    <FormItem><FormLabel>Observaciones</FormLabel>{readOnly ? <p className="text-sm pt-2 whitespace-pre-wrap">{field.value || 'N/A'}</p> : <FormControl><Textarea {...field} value={field.value || ''} rows={3} /></FormControl>}<FormMessage /></FormItem>
                )} />
            </CardContent>
        </Card>
    );
};

const Step4 = ({ form, readOnly, initialData }: { form: UseFormReturn<EntregaRetiroActaData>, readOnly?: boolean, initialData?: Partial<EntregaRetiroActaData> }) => (
    <Card>
        <CardHeader>
            <CardTitle>Paso 4: Firmas de Conformidad</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <SignatureField label="Entregado por:" nameFieldName="entregadoPorNombre" ccField={null} signatureFieldName="entregadoPorFirma" isReadOnly={readOnly || !!initialData?.entregadoPorFirma} initialSignature={initialData?.entregadoPorFirma} control={form.control}/>
            <SignatureField label="Recibido a conformidad por:" nameFieldName="recibidoPorNombre" ccField={null} signatureFieldName="recibidoPorFirma" isReadOnly={readOnly || !!initialData?.recibidoPorFirma} initialSignature={initialData?.recibidoPorFirma} control={form.control}/>
        </CardContent>
    </Card>
);


export function EntregaRetiroForm({ initialData, readOnly = false, onSubmit, isLoading = false, isEditing = false }: EntregaRetiroFormProps) {
    const [step, setStep] = useState(0);
    const { toast } = useToast();
    const [isSearching, setIsSearching] = useState(false);
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [alertInfo, setAlertInfo] = useState({ title: '', description: '' });

    const form = useForm<EntregaRetiroActaData>({
        resolver: zodResolver(EntregaRetiroActaDataSchema),
        defaultValues: initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues,
    });

    const { trigger, handleSubmit: handleHookSubmit, getValues, setValue, reset } = form;
  
    const stepsFields: (keyof EntregaRetiroActaData)[][] = [
      ['noCasoZonatic', 'fecha', 'ubicacion', 'tipoActa', 'nombreUsuario', 'cedulaUsuario', 'idUsuarioRed', 'nombreEquipo', 'responsable'],
      [],
      [],
      ['entregadoPorNombre', 'recibidoPorNombre', 'entregadoPorFirma', 'recibidoPorFirma']
    ];
  
    const nextStep = async () => {
        const fieldsToValidate = stepsFields[step];
        const isValid = fieldsToValidate.length > 0
            ? await trigger(fieldsToValidate as any, { shouldFocus: true })
            : true;
        
        if (isValid) {
            setStep(prev => Math.min(prev + 1, 3));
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
        toast({ title: "Éxito", description: "Datos del usuario cargados desde la Planta de Personal." });
      } else {
        setAlertInfo({ title: "No encontrado", description: "No se encontró ningún usuario con ese documento en la planta de personal." });
        setIsAlertOpen(true);
      }
    };

    const handleClearUserFields = () => {
        setValue("cedulaUsuario", "");
        setValue("nombreUsuario", "");
        setValue("responsable", "");
        setValue("ubicacion", "");
        toast({ title: "Campos Limpiados", description: "Puedes realizar una nueva búsqueda." });
    };
  
    useEffect(() => {
      reset(initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues);
    }, [initialData, reset]);
  
    const handleFormSubmit = async (data: EntregaRetiroActaData) => {
      if (readOnly || !onSubmit) return;
      await onSubmit(data);
    };
  
    return (
        <div className="h-full flex flex-col">
            <Form {...form}>
            <form onSubmit={handleHookSubmit(handleFormSubmit)} className="space-y-4 flex-grow flex flex-col">
                
                <Progress value={(step + 1) / 4 * 100} className="w-full h-2" />
    
                <div className="flex-grow overflow-auto p-1">
                    {step === 0 && <Step1 form={form} readOnly={readOnly} onSearch={handleSearch} isSearching={isSearching} />}
                    {step === 1 && <Step2 form={form} readOnly={readOnly} />}
                    {step === 2 && <Step3 form={form} readOnly={readOnly} />}
                    {step === 3 && <Step4 form={form} readOnly={readOnly} initialData={initialData} />}
                </div>
    
                <div className="flex justify-between items-center mt-6">
                    <Button type="button" variant="outline" onClick={prevStep} disabled={step === 0}>
                        <ArrowLeft className="mr-2 h-4 w-4"/> Anterior
                    </Button>
                    
                    {step === 0 && (
                        <Button type="button" variant="ghost" onClick={handleClearUserFields} className="text-muted-foreground">
                            <Trash className="mr-2 h-4 w-4" /> Limpiar Campos de Usuario
                        </Button>
                    )}
                    
                    {step < 3 ? (
                        <Button type="button" onClick={nextStep}>
                            Siguiente <ArrowRight className="ml-2 h-4 w-4"/>
                        </Button>
                    ) : (
                        !readOnly && onSubmit && (
                            <Button size="lg" type="submit" disabled={isLoading || !form.formState.isValid}>
                                <Save className="mr-2 h-4 w-4" />
                                {isLoading ? (isEditing ? 'Actualizando...' : 'Guardando...') : (isEditing ? 'Actualizar Acta' : 'Guardar Acta')}
                            </Button>
                        )
                    )}
                </div>
            </form>
            </Form>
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
        </div>
    );
}

    