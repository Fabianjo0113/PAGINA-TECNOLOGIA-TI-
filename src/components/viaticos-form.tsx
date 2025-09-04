
"use client";

import React, { useRef, useEffect, useCallback, useState } from 'react';
import { useForm, useFieldArray, Controller, useFormContext, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ViaticosDataSchema, type ViaticosData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Save, PlusCircle, Trash2, CalendarIcon, ChevronsUpDown, Check, Loader2, Search, ArrowRight, ArrowLeft, User, FileText, MapPin, Handshake } from 'lucide-react';
import SignatureCanvas, { type SignatureCanvasRef } from '@/components/signature-canvas';
import { cn } from '@/lib/utils';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format, differenceInCalendarDays, addDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { getViaticoRates, viaticosData } from '@/lib/viaticos-data';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { useToast } from "@/hooks/use-toast";
import { findInventarioByCedula, getUserProfile } from '@/lib/actions';
import { auth } from '@/lib/firebase';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableRow, TableHead, TableHeader } from '@/components/ui/table';


const Step1_Solicitante = () => {
    const { control, getValues, setValue, formState: { errors } } = useFormContext<ViaticosData>();
    const [isSearching, setIsSearching] = useState(false);
    const { toast } = useToast();
    
    const handleSearchByCedula = async () => {
        const cedula = getValues('documentoIdentidad');
        if (!cedula?.trim()) {
            toast({ title: "Documento Vacío", description: "Por favor, ingrese un número de documento.", variant: "destructive" });
            return;
        }
        setIsSearching(true);
        const result = await findInventarioByCedula(cedula);
        setIsSearching(false);
        if (result) {
            setValue("nombreTrabajador", result.responsable || '', { shouldValidate: true });
            setValue("cargoTrabajador", result.cargo || '', { shouldValidate: true });
            setValue("dependencia", result.dependencia || '', { shouldValidate: true });
            setValue("regional", result.regional || '', { shouldValidate: true });
            setValue("ciudadMunicipio", result.ubicacion || '', { shouldValidate: true });
            toast({ title: "Datos Encontrados", description: "La información del solicitante ha sido actualizada." });
        } else {
            toast({ title: "No Encontrado", description: "No se encontró un registro con ese documento en el inventario." });
        }
    };

    return (
        <CardContent className="space-y-4">
            <FormField control={control} name="documentoIdentidad" render={({ field }) => (
                <FormItem>
                    <FormLabel>Documento de Identidad del Solicitante</FormLabel>
                    <div className="flex gap-2">
                        <FormControl><Input placeholder="Buscar por documento..." {...field} onKeyDown={(e) => e.key === 'Enter' && handleSearchByCedula()} /></FormControl>
                        <Button type="button" onClick={handleSearchByCedula} disabled={isSearching}><Search className="h-4 w-4" /></Button>
                    </div>
                    <FormMessage />
                </FormItem>
            )} />
            <div className="grid md:grid-cols-2 gap-4">
                <FormField control={control} name="nombreTrabajador" render={({ field }) => (
                    <FormItem><FormLabel>Nombre Completo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={control} name="cargoTrabajador" render={({ field }) => (
                    <FormItem><FormLabel>Cargo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
                <FormField control={control} name="dependencia" render={({ field }) => (
                    <FormItem><FormLabel>Dependencia</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={control} name="nombreSuperior" render={({ field }) => (
                    <FormItem><FormLabel>Nombre del Superior Inmediato</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
            </div>
        </CardContent>
    );
};

const Step2_Descripcion = () => {
    const { control } = useFormContext<ViaticosData>();
    return (
        <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
                <FormField control={control} name="fecha" render={({ field }) => (
                    <FormItem><FormLabel>Fecha de Solicitud</FormLabel>
                    <Popover><PopoverTrigger asChild>
                        <FormControl><Button variant={"outline"} className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                            {field.value ? format(new Date(field.value), "PPP", { locale: es }) : <span>Selecciona una fecha</span>}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button></FormControl>
                    </PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value} onSelect={field.onChange} /></PopoverContent></Popover>
                    <FormMessage /></FormItem>
                )} />
                 <FormField control={control} name="ciudadMunicipio" render={({ field }) => (
                    <FormItem><FormLabel>Ciudad/Municipio Base</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
            </div>
            <FormField control={control} name="descripcion" render={({ field }) => (
                <FormItem><FormLabel>Descripción del Viaje</FormLabel><FormControl><Textarea placeholder="Describe el motivo y propósito del viaje..." rows={5} {...field} /></FormControl><FormMessage /></FormItem>
            )} />
        </CardContent>
    );
};

const Step3_Itinerario = () => {
    const form = useFormContext<ViaticosData>();
    const { control, getValues, setValue, watch, trigger } = form;
    const { fields, append, remove } = useFieldArray({ control, name: "items" });
    const allLocationsOptions = viaticosData.map(item => ({ label: item.municipio, value: item.municipio }));
    
    const calculateAndSetValues = useCallback(async (index: number) => {
        const allItems = getValues('items');
        if (!allItems || index >= allItems.length) return;

        const currentItem = allItems[index];
        const { origen, destino, fechaSalida, fechaRetorno } = currentItem;

        if (!origen || !destino || !fechaSalida || !fechaRetorno || new Date(fechaRetorno) < new Date(fechaSalida)) {
            return;
        }

        const rates = getViaticoRates(destino, origen);
        const days = differenceInCalendarDays(new Date(fechaRetorno), new Date(fechaSalida)) + 1;
        const nights = days > 0 ? days - 1 : 0;
        
        const [pernoctadoRate, sinPernoctarRate, transporteIntermunicipalRate] = rates || [0, 0, 0];
        
        const oficinasPrincipales = ['CARTAGENA', 'BARRANQUILLA', 'SANTA MARTA', 'MONTERIA', 'SINCELEJO', 'EL CARMEN', 'EL CARMEN DE BOLIVAR', 'MAGANGUE'];
        const esRegresoAOficinaPrincipal = oficinasPrincipales.includes(destino.toUpperCase());

        setValue(`items.${index}.transporteIntermunicipal`, (transporteIntermunicipalRate || 0) / 2, { shouldDirty: true });

        if (days === 1) {
             setValue(`items.${index}.viaticosSinPernoctar`, 30000, { shouldDirty: true });
             setValue(`items.${index}.transporteUrbano`, 0, { shouldDirty: true });
             setValue(`items.${index}.viaticoPernoctado`, 0, { shouldDirty: true });
             setValue(`items.${index}.alimentacion`, 0, { shouldDirty: true });
        } else if (days > 1) {
            setValue(`items.${index}.viaticoPernoctado`, (pernoctadoRate || 100000) * nights, { shouldDirty: true });
            setValue(`items.${index}.transporteUrbano`, 10000 * nights, { shouldDirty: true });
            setValue(`items.${index}.alimentacion`, 30000 * nights, { shouldDirty: true });
            setValue(`items.${index}.viaticosSinPernoctar`, 0, { shouldDirty: true });
        } else {
             setValue(`items.${index}.viaticosSinPernoctar`, sinPernoctarRate || 0, { shouldDirty: true });
             setValue(`items.${index}.transporteUrbano`, 0, { shouldDirty: true });
             setValue(`items.${index}.viaticoPernoctado`, 0, { shouldDirty: true });
             setValue(`items.${index}.alimentacion`, 0, { shouldDirty: true });
        }
        await trigger('items'); // Force re-validation and re-render which updates the totals
    }, [getValues, setValue, trigger]);

    const items = watch('items');
    
    // Effect to auto-calculate when dependencies change for a specific item
    const watchedItems = watch('items');
    const previousItemsRef = useRef(watchedItems);

    useEffect(() => {
        watchedItems.forEach((item, index) => {
            const prevItem = previousItemsRef.current?.[index];
            if (
                prevItem && (
                    item.origen !== prevItem.origen ||
                    item.destino !== prevItem.destino ||
                    item.fechaSalida?.getTime() !== prevItem.fechaSalida?.getTime() ||
                    item.fechaRetorno?.getTime() !== prevItem.fechaRetorno?.getTime()
                )
            ) {
                 if (item.origen && item.destino && item.fechaSalida && item.fechaRetorno) {
                    calculateAndSetValues(index);
                 }
            }
        });
        previousItemsRef.current = watchedItems;
    }, [watchedItems, calculateAndSetValues]);

    const totals = React.useMemo(() => {
        return (items || []).reduce((acc, item) => {
            acc.transporteIntermunicipal += Number(item.transporteIntermunicipal) || 0;
            acc.transporteUrbano += Number(item.transporteUrbano) || 0;
            acc.viaticoPernoctado += Number(item.viaticoPernoctado) || 0;
            acc.viaticosSinPernoctar += Number(item.viaticosSinPernoctar) || 0;
            acc.alimentacion += Number(item.alimentacion) || 0;
            acc.total += (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernoctar) || 0) + (Number(item.alimentacion) || 0);
            return acc;
        }, {
            transporteIntermunicipal: 0, transporteUrbano: 0, viaticoPernoctado: 0,
            viaticosSinPernoctar: 0, alimentacion: 0, total: 0
        });
    }, [items]);

    useEffect(() => {
      setValue('valorEnLetras', `SON: ${formatCurrency(totals.total)}`);
    }, [totals, setValue]);


    return (
        <CardContent className="space-y-4">
            {fields.map((field, index) => (
                <Card key={field.id} className="p-4 relative">
                    <Button type="button" variant="ghost" size="icon" className="absolute top-2 right-2 h-7 w-7" onClick={() => remove(index)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                    <div className="grid md:grid-cols-2 gap-4">
                        <FormField control={control} name={`items.${index}.origen`} render={({ field }) => (
                             <FormItem><FormLabel>Origen</FormLabel><ComboboxField name={field.name} options={allLocationsOptions} placeholder="Seleccionar origen" /><FormMessage /></FormItem>
                        )} />
                        <FormField control={control} name={`items.${index}.destino`} render={({ field }) => (
                            <FormItem><FormLabel>Destino</FormLabel><ComboboxField name={field.name} options={allLocationsOptions} placeholder="Seleccionar destino" /><FormMessage /></FormItem>
                        )} />
                        <FormField control={control} name={`items.${index}.fechaSalida`} render={({ field }) => (
                            <FormItem><FormLabel>Fecha Salida</FormLabel><DatePickerInPopover value={field.value} onChange={field.onChange} /><FormMessage /></FormItem>
                        )} />
                        <FormField control={control} name={`items.${index}.fechaRetorno`} render={({ field }) => (
                            <FormItem><FormLabel>Fecha Retorno</FormLabel><DatePickerInPopover value={field.value} onChange={field.onChange} /><FormMessage /></FormItem>
                        )} />
                    </div>
                    <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 text-xs">
                        {(['transporteIntermunicipal', 'transporteUrbano', 'viaticoPernoctado', 'viaticosSinPernoctar', 'alimentacion'] as const).map(costField => (
                            <FormField key={costField} control={control} name={`items.${index}.${costField}`} render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="capitalize">{costField.replace(/([A-Z])/g, ' $1').replace('Intermunicipal', 'Interm.')}</FormLabel>
                                    <FormControl><Input type="number" {...field} className="h-8 text-xs" /></FormControl>
                                </FormItem>
                            )} />
                        ))}
                    </div>
                </Card>
            ))}
            <Button type="button" variant="outline" onClick={() => append({ fechaSalida: addDays(getValues(`items.${fields.length - 1}.fechaRetorno`) || new Date(), 1), fechaRetorno: addDays(getValues(`items.${fields.length - 1}.fechaRetorno`) || new Date(), 2), origen: getValues(`items.${fields.length - 1}.destino`), destino: '', transporteIntermunicipal: 0, transporteUrbano: 0, viaticoPernoctado: 0, viaticosSinPernoctar: 0, alimentacion: 0 })}>
                <PlusCircle className="mr-2 h-4 w-4" /> Añadir Tramo
            </Button>
            <Card className="mt-4">
                <CardHeader>
                    <CardTitle className="text-lg">Resumen de Costos</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Concepto</TableHead>
                                <TableHead className="text-right">Total</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            <TableRow><TableCell>Transporte Intermunicipal</TableCell><TableCell className="text-right">{formatCurrency(totals.transporteIntermunicipal)}</TableCell></TableRow>
                            <TableRow><TableCell>Transporte Urbano</TableCell><TableCell className="text-right">{formatCurrency(totals.transporteUrbano)}</TableCell></TableRow>
                            <TableRow><TableCell>Viático Pernoctado</TableCell><TableCell className="text-right">{formatCurrency(totals.viaticoPernoctado)}</TableCell></TableRow>
                            <TableRow><TableCell>Viáticos sin Pernoctar</TableCell><TableCell className="text-right">{formatCurrency(totals.viaticosSinPernoctar)}</TableCell></TableRow>
                            <TableRow><TableCell>Alimentación</TableCell><TableCell className="text-right">{formatCurrency(totals.alimentacion)}</TableCell></TableRow>
                        </TableBody>
                    </Table>
                    <div className="mt-4 pt-4 border-t">
                        <div className="flex justify-between items-center">
                            <p className="font-bold text-lg">Gran Total</p>
                            <p className="font-bold text-2xl text-primary">{formatCurrency(totals.total)}</p>
                        </div>
                         <FormField control={control} name="valorEnLetras" render={({ field }) => (
                            <FormItem className="mt-2"><FormLabel>Valor en Letras</FormLabel><FormControl><Input {...field} readOnly className="bg-muted" /></FormControl></FormItem>
                        )} />
                    </div>
                </CardContent>
            </Card>
        </CardContent>
    );
};

const Step4_Firmas = ({ solicitanteSignatureRef, autorizaSignatureRef }: { solicitanteSignatureRef: React.RefObject<SignatureCanvasRef>, autorizaSignatureRef: React.RefObject<SignatureCanvasRef> }) => {
    const { control } = useFormContext<ViaticosData>();

    return (
        <CardContent className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
                <FormField control={control} name="firmaSolicitanteNombre" render={({ field }) => (
                    <FormItem><FormLabel>Nombre Solicitante</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <div>
                    <FormLabel>Firma Solicitante</FormLabel>
                    <SignatureCanvas ref={solicitanteSignatureRef} className="w-full h-[150px] bg-muted rounded-md" />
                    <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => solicitanteSignatureRef.current?.clear()}>Limpiar</Button>
                </div>
            </div>
            <div className="space-y-2">
                 <FormField control={control} name="firmaAutorizaNombre" render={({ field }) => (
                    <FormItem><FormLabel>Nombre Superior que Autoriza</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                 <div>
                    <FormLabel>Firma Superior que Autoriza</FormLabel>
                    <SignatureCanvas ref={autorizaSignatureRef} className="w-full h-[150px] bg-muted rounded-md" />
                    <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => autorizaSignatureRef.current?.clear()}>Limpiar</Button>
                </div>
            </div>
        </CardContent>
    );
};

const formatCurrency = (value: number | undefined | null) => {
    if (value === undefined || value === null) return '$ 0';
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(value);
};

const defaultFormValues: ViaticosData = {
    fecha: new Date(),
    nombreTrabajador: '',
    documentoIdentidad: '',
    cargoTrabajador: '',
    dependencia: '',
    nombreSuperior: '',
    regional: '',
    ciudadMunicipio: '',
    descripcion: '',
    items: [{ fechaSalida: new Date(), fechaRetorno: addDays(new Date(), 1), origen: '', destino: '', transporteIntermunicipal: 0, transporteUrbano: 0, viaticoPernoctado: 0, viaticosSinPernoctar: 0, alimentacion: 0 }],
    valorEnLetras: '',
    status: 'Pendiente',
    firmaSolicitanteNombre: '',
    firmaSolicitanteFirma: '',
    firmaAutorizaNombre: '',
    firmaAutorizaFirma: '',
};

export function ViaticosForm({ initialData, onSubmit, isLoading = false, isEditing = false }: {
    initialData?: Partial<ViaticosData>;
    onSubmit: (data: ViaticosData) => Promise<void>;
    isLoading?: boolean;
    isEditing?: boolean;
}) {
    const [currentStep, setCurrentStep] = useState(0);
    const [loadingProfile, setLoadingProfile] = useState(!isEditing && !initialData);
    
    const form = useForm<ViaticosData>({
        resolver: zodResolver(ViaticosDataSchema),
        defaultValues: { ...defaultFormValues, ...initialData },
        mode: 'onChange',
    });
    
    const solicitanteSignatureRef = useRef<SignatureCanvasRef>(null);
    const autorizaSignatureRef = useRef<SignatureCanvasRef>(null);

    useEffect(() => {
        if (isEditing || initialData) return;
        const unsubscribe = auth.onAuthStateChanged(async (user) => {
            if (user) {
                const userProfile = await getUserProfile(user.uid);
                if (userProfile) {
                    form.reset({
                        ...defaultFormValues,
                        regional: userProfile.regional || '',
                        ciudadMunicipio: userProfile.location || 'EL CARMEN DE BOLIVAR',
                        fecha: new Date(),
                        nombreTrabajador: userProfile.displayName || '',
                        documentoIdentidad: userProfile.documentoIdentidad || '',
                        cargoTrabajador: userProfile.cargo || '',
                        dependencia: userProfile.dependencia || '',
                        nombreSuperior: userProfile.nombreSuperior || '',
                        firmaSolicitanteNombre: userProfile.displayName || '',
                    });
                }
            }
            setLoadingProfile(false);
        });
        return () => unsubscribe();
    }, [form, initialData, isEditing]);

    const handleFormSubmit = async (data: ViaticosData) => {
        if (onSubmit) {
            const payload = {
              ...data,
              firmaSolicitanteFirma: solicitanteSignatureRef.current?.toDataURL() ?? '',
              firmaAutorizaFirma: autorizaSignatureRef.current?.toDataURL() ?? '',
            }
            await onSubmit(payload);
        }
    };
    
    const steps = [
        { title: "Solicitante", icon: User },
        { title: "Descripción del Viaje", icon: FileText },
        { title: "Itinerario y Costos", icon: MapPin },
        { title: "Firmas y Revisión", icon: Handshake },
    ];
    
    const nextStep = () => setCurrentStep(s => Math.min(s + 1, steps.length - 1));
    const prevStep = () => setCurrentStep(s => Math.max(s - 1, 0));
    
    if (loadingProfile) {
        return <Card><CardContent className="p-8 text-center"><Loader2 className="h-8 w-8 animate-spin mx-auto" /></CardContent></Card>;
    }
    
    return (
        <FormProvider {...form}>
            <form onSubmit={form.handleSubmit(handleFormSubmit)}>
                <Card>
                    <CardHeader>
                        <CardTitle>{steps[currentStep].title}</CardTitle>
                        <CardDescription>Paso {currentStep + 1} de {steps.length}</CardDescription>
                        <Progress value={((currentStep + 1) / steps.length) * 100} className="mt-2" />
                    </CardHeader>
                    
                    {currentStep === 0 && <Step1_Solicitante />}
                    {currentStep === 1 && <Step2_Descripcion />}
                    {currentStep === 2 && <Step3_Itinerario />}
                    {currentStep === 3 && <Step4_Firmas solicitanteSignatureRef={solicitanteSignatureRef} autorizaSignatureRef={autorizaSignatureRef} />}

                    <CardFooter className="justify-between">
                        <Button type="button" variant="outline" onClick={prevStep} disabled={currentStep === 0}>
                            <ArrowLeft className="mr-2 h-4 w-4" /> Anterior
                        </Button>
                        {currentStep < steps.length - 1 ? (
                            <Button type="button" onClick={nextStep}>
                                Siguiente <ArrowRight className="ml-2 h-4 w-4" />
                            </Button>
                        ) : (
                            <Button type="submit" disabled={isLoading}>
                                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                                Finalizar y Guardar
                            </Button>
                        )}
                    </CardFooter>
                </Card>
            </form>
        </FormProvider>
    );
}

const ComboboxField = ({ name, options, placeholder }: { name: string; options: { label: string; value: string }[], placeholder: string }) => {
    const { control, setValue } = useFormContext<ViaticosData>();
    const [open, setOpen] = useState(false);

    return (
        <FormField
            control={control}
            name={name as any}
            render={({ field }) => (
                <Popover open={open} onOpenChange={setOpen}>
                    <PopoverTrigger asChild>
                        <FormControl>
                            <Button variant="outline" role="combobox" className={cn("w-full justify-between font-normal", !field.value && "text-muted-foreground")}>
                                {field.value ? options.find(o => o.value === field.value)?.label : placeholder}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                        </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                        <Command>
                            <CommandInput placeholder="Buscar..." />
                            <CommandList>
                                <CommandEmpty>No se encontraron resultados.</CommandEmpty>
                                <CommandGroup>
                                    {options.map((option) => (
                                        <CommandItem value={option.value} key={option.value + option.label} onSelect={() => { setValue(name as any, option.value, { shouldValidate: true }); setOpen(false); }}>
                                            <Check className={cn("mr-2 h-4 w-4", option.value === field.value ? "opacity-100" : "opacity-0")} />
                                            {option.label}
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            </CommandList>
                        </Command>
                    </PopoverContent>
                </Popover>
            )}
        />
    );
};

const DatePickerInPopover = ({ value, onChange }: { value: Date | undefined, onChange: (date: Date | undefined) => void }) => {
    const [open, setOpen] = useState(false);
    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <FormControl>
                    <Button variant={"outline"} className={cn("w-full pl-3 text-left font-normal", !value && "text-muted-foreground")}>
                        {value ? format(new Date(value), "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                    </Button>
                </FormControl>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={value} onSelect={(date) => { onChange(date); setOpen(false); }} initialFocus />
            </PopoverContent>
        </Popover>
    );
};
