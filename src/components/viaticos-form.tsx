
"use client";

import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { useForm, useFieldArray, Controller, FormProvider, useFormContext } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ViaticosDataSchema, type ViaticosData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Save, PlusCircle, Trash2, CalendarIcon, ChevronsUpDown, Check, Loader2, Search } from 'lucide-react';
import SignatureCanvas, { type SignatureCanvasRef } from '@/components/signature-canvas';
import { cn } from '@/lib/utils';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format, differenceInCalendarDays, addDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { getViaticoRates, viaticosData, lideresDeProceso } from '@/lib/viaticos-data';
import { useToast } from "@/hooks/use-toast";
import { findInventarioByCedula, getUserProfile } from '@/app/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Combobox, type ComboboxOption } from './ui/combobox';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { regions } from '@/lib/regional-data';

const formatCurrency = (value: number | undefined | null) => {
  if (value === undefined || value === null) return '$ 0';
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};


const ItineraryItem = ({ index, remove, allLocationsOptions }: { index: number; remove: (index: number) => void; allLocationsOptions: ComboboxOption[] }) => {
    const { control, getValues, setValue, watch } = useFormContext<ViaticosData>();
    
    const calculateValues = useCallback(() => {
        const origen = getValues(`items.${index}.origen`);
        const destino = getValues(`items.${index}.destino`);
        const fechaSalida = getValues(`items.${index}.fechaSalida`);
        const fechaRetorno = getValues(`items.${index}.fechaRetorno`);
        
        if (!origen || !destino || !fechaSalida || !fechaRetorno) return;
        
        const startDate = new Date(fechaSalida);
        const endDate = new Date(fechaRetorno);
        if (endDate < startDate) return;

        const rates = getViaticoRates(destino, origen);
        if (!rates) {
            setValue(`items.${index}.transporteIntermunicipal`, 0, { shouldDirty: true });
            setValue(`items.${index}.viaticosSinPernoctar`, 0, { shouldDirty: true });
            setValue(`items.${index}.transporteUrbano`, 0, { shouldDirty: true });
            setValue(`items.${index}.viaticoPernoctado`, 0, { shouldDirty: true });
            setValue(`items.${index}.alimentacion`, 0, { shouldDirty: true });
            return;
        }
        
        const days = differenceInCalendarDays(endDate, startDate) + 1;
        const nights = days > 0 ? days - 1 : 0;
        const [pernoctadoRate, sinPernoctarRate, transporteIntermunicipalRate] = rates;

        let newTransporteIntermunicipal = transporteIntermunicipalRate || 0;
        let newViaticosSinPernoctar = 0;
        let newTransporteUrbano = 0;
        let newViaticoPernoctado = 0;
        let newAlimentacion = 0;

        const isMagangueTiquisio = (origen.toUpperCase() === 'MAGANGUE' && destino.toUpperCase() === 'TIQUISIO') || (origen.toUpperCase() === 'TIQUISIO' && destino.toUpperCase() === 'MAGANGUE');

        if (isMagangueTiquisio) {
            newTransporteIntermunicipal = (transporteIntermunicipalRate || 0) / 2;
            if (days === 1) {
                newViaticosSinPernoctar = 30000;
            } else {
                newTransporteUrbano = 10000 * (days - 1);
                newViaticoPernoctado = (pernoctadoRate || 0) * nights;
                newAlimentacion = 30000 * (days - 1);
            }
        } else {
            if (days === 1) {
                newViaticosSinPernoctar = sinPernoctarRate || 0;
            } else if (days > 1) {
                newViaticoPernoctado = (pernoctadoRate || 0) * nights;
            }
        }

        setValue(`items.${index}.transporteIntermunicipal`, newTransporteIntermunicipal, { shouldDirty: true });
        setValue(`items.${index}.viaticosSinPernoctar`, newViaticosSinPernoctar, { shouldDirty: true });
        setValue(`items.${index}.transporteUrbano`, newTransporteUrbano, { shouldDirty: true });
        setValue(`items.${index}.viaticoPernoctado`, newViaticoPernoctado, { shouldDirty: true });
        setValue(`items.${index}.alimentacion`, newAlimentacion, { shouldDirty: true });
    }, [index, getValues, setValue]);

    useEffect(() => {
        const subscription = watch((value, { name }) => {
            const changedFieldName = name as string;
            if (
                changedFieldName === `items.${index}.origen` ||
                changedFieldName === `items.${index}.destino` ||
                changedFieldName === `items.${index}.fechaSalida` ||
                changedFieldName === `items.${index}.fechaRetorno`
            ) {
                calculateValues();
            }
        });
        return () => subscription.unsubscribe();
    }, [watch, index, calculateValues]);

    const DatePicker = ({ value, onChange }: { value: Date | undefined; onChange: (date: Date | undefined) => void; }) => {
      const [open, setOpen] = useState(false);
      return (
          <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger asChild>
                  <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !value && "text-muted-foreground")}>
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {value ? format(value, "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                  </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={value} onSelect={(d) => { onChange(d); setOpen(false); }} initialFocus locale={es}/>
              </PopoverContent>
          </Popover>
      );
    };

    return (
      <Card className="p-4 relative">
          <Button type="button" variant="ghost" size="icon" className="absolute top-2 right-2 h-7 w-7" onClick={() => remove(index)}>
              <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <FormField control={control} name={`items.${index}.origen`} render={({ field }) => (
                   <FormItem><FormLabel>Origen</FormLabel><Combobox options={allLocationsOptions} placeholder="Seleccionar origen" {...field}/><FormMessage /></FormItem>
              )} />
              <FormField control={control} name={`items.${index}.destino`} render={({ field }) => (
                  <FormItem><FormLabel>Destino</FormLabel><Combobox options={allLocationsOptions} placeholder="Seleccionar destino" {...field} /><FormMessage /></FormItem>
              )} />
              <FormField control={control} name={`items.${index}.fechaSalida`} render={({ field }) => (
                  <FormItem><FormLabel>Fecha Salida</FormLabel><DatePicker value={field.value} onChange={field.onChange} /><FormMessage /></FormItem>
              )} />
              <FormField control={control} name={`items.${index}.fechaRetorno`} render={({ field }) => (
                  <FormItem><FormLabel>Fecha Retorno</FormLabel><DatePicker value={field.value} onChange={field.onChange} /><FormMessage /></FormItem>
              )} />
          </div>
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 text-xs">
              {(['transporteIntermunicipal', 'transporteUrbano', 'viaticoPernoctado', 'viaticosSinPernoctar', 'alimentacion'] as const).map(costField => (
                  <FormField key={costField} control={control} name={`items.${index}.${costField}`} render={({ field }) => (
                      <FormItem>
                          <FormLabel className="capitalize text-xxs sm:text-xs">{costField.replace(/([A-Z])/g, ' $1').replace('Intermunicipal', 'Interm.')}</FormLabel>
                          <FormControl><Input type="number" {...field} className="h-8 text-xs bg-muted/50" readOnly /></FormControl>
                      </FormItem>
                  )} />
              ))}
          </div>
      </Card>
    );
};

export function ViaticosForm({ initialData, onSubmit, isLoading = false }: {
    initialData?: Partial<ViaticosData>;
    onSubmit?: (data: ViaticosData) => Promise<void>;
    isLoading?: boolean;
}) {
    const form = useForm<ViaticosData>({
        resolver: zodResolver(ViaticosDataSchema),
        defaultValues: initialData ? {
            ...initialData,
            fecha: initialData?.fecha ? new Date(initialData.fecha) : new Date(),
        } : {
            fecha: new Date(),
            items: [{ fechaSalida: new Date(), fechaRetorno: addDays(new Date(), 1), origen: '', destino: '', transporteIntermunicipal: 0, transporteUrbano: 0, viaticoPernoctado: 0, viaticosSinPernoctar: 0, alimentacion: 0 }],
        },
    });

    const { control, getValues, setValue, watch, handleSubmit } = form;
    const { fields, append, remove } = useFieldArray({ control, name: "items" });
    
    const { toast } = useToast();
    const [isSearching, setIsSearching] = useState(false);
    
    const solicitanteSignatureRef = useRef<SignatureCanvasRef>(null);
    
    const allLocationsOptions = useMemo(() => 
        [...new Map(viaticosData.map((item) => [item.municipio, { label: item.municipio, value: item.municipio }])).values()].sort((a,b) => a.label.localeCompare(b.label)),
        []
    );

    const dependenciaOptions = useMemo(() => 
        [
            "Gerencia Regional", "Gerencia Exp Fidelizacion Cliente", "Gerencia Financiera",
            "Gerencia General", "Gerencia Mercadeo", "Gerencia Gestion del Riesgo",
            "Gerencia de Redes Integrales", "Interoperabilidad", "Dirección de acceso a los servicios",
            "Gerencia TI",
        ].map(d => ({ value: d, label: d })),
        []
    );
    
    const regionOptions = useMemo(() => 
        regions
          .filter(r => r.slug !== 'general')
          .flatMap(region =>
            region.subRegions
              ? region.subRegions.map(sub => ({ value: sub.name.toUpperCase(), label: sub.name }))
              : [{ value: region.name.toUpperCase(), label: region.name }]
          ),
        []
    );

    const liderOptions = useMemo(() => lideresDeProceso.map(l => ({ value: l.nombre, label: l.nombre })), []);
    const superiorSeleccionado = watch('nombreSuperior');

    useEffect(() => {
        if (superiorSeleccionado) {
            const lider = lideresDeProceso.find(l => l.nombre === superiorSeleccionado);
            if (lider) {
                setValue('cargoSuperior', lider.cargo);
            }
        }
    }, [superiorSeleccionado, setValue]);

    useEffect(() => {
      const unsubscribe = onAuthStateChanged(auth, async (user) => {
        if (user && !initialData) {
          const profile = await getUserProfile(user.uid);
          if (profile) {
            setValue('nombreTrabajador', profile.displayName || user.displayName || '', { shouldValidate: true });
            setValue('documentoIdentidad', profile.documentoIdentidad || '', { shouldValidate: true });
            setValue('cargo', profile.cargo || '', { shouldValidate: true });
            setValue('dependencia', profile.dependencia || '', { shouldValidate: true });
            setValue('nombreSuperior', profile.nombreSuperior || '', { shouldValidate: true });
            setValue('firmaSolicitanteNombre', profile.displayName || user.displayName || '', { shouldValidate: true });
            setValue('ciudadMunicipio', profile.location || '', { shouldValidate: true });
          }
        }
      });
      return () => unsubscribe();
    }, [initialData, setValue]);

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
            setValue("cargo", result.cargo || '', { shouldValidate: true });
            setValue("dependencia", result.dependencia || '', { shouldValidate: true });
            setValue("regional", result.regional || '', { shouldValidate: true });
            setValue("ciudadMunicipio", result.ubicacion || '', { shouldValidate: true });
            toast({ title: "Datos Encontrados", description: "La información del solicitante ha sido actualizada." });
        } else {
            toast({ title: "No Encontrado", description: "No se encontró un registro con ese documento en el inventario." });
        }
    };
    
    const handleFormSubmit = (data: ViaticosData) => {
        if (!onSubmit) return;
        
        const finalData = {
            ...data,
            firmaSolicitanteFirma: solicitanteSignatureRef.current?.toDataURL() ?? initialData?.firmaSolicitanteFirma ?? '',
            // We don't handle autoriza signature here, it will be done in the status update action
        };
        onSubmit(finalData);
    };

    const items = watch('items');
    const totals = useMemo(() => {
        return (items || []).reduce((acc, item) => {
            acc.total += (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernoctar) || 0) + (Number(item.alimentacion) || 0);
            return acc;
        }, { total: 0 });
    }, [items]);

    const handleAddTramo = () => {
        const lastItem = fields.length > 0 ? getValues(`items.${fields.length - 1}`) : null;
        append({ 
            fechaSalida: lastItem ? addDays(lastItem.fechaRetorno || new Date(), 1) : new Date(), 
            fechaRetorno: lastItem ? addDays(lastItem.fechaRetorno || new Date(), 2) : addDays(new Date(), 1), 
            origen: lastItem ? lastItem.destino : '', 
            destino: '', 
            transporteIntermunicipal: 0, 
            transporteUrbano: 0, 
            viaticoPernoctado: 0, 
            viaticosSinPernoctar: 0, 
            alimentacion: 0 
        });
    };
    
    const DatePicker = ({ value, onChange }: { value: Date | undefined; onChange: (date: Date | undefined) => void; }) => {
        const [open, setOpen] = useState(false);
        return (
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !value && "text-muted-foreground")}>
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {value ? format(value, "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={value} onSelect={(d) => { onChange(d); setOpen(false); }} initialFocus locale={es}/>
                </PopoverContent>
            </Popover>
        );
    };
    
    return (
        <FormProvider {...form}>
            <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Información del Solicitante</CardTitle>
                        <CardDescription>Rellena los datos de la persona que realiza el viaje.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <FormField control={control} name="documentoIdentidad" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Documento de Identidad del Solicitante</FormLabel>
                                <div className="flex gap-2">
                                    <FormControl><Input placeholder="Buscar por documento..." {...field} /></FormControl>
                                    <Button type="button" onClick={handleSearchByCedula} disabled={isSearching}><Search className="h-4 w-4" /></Button>
                                </div>
                                <FormMessage />
                            </FormItem>
                        )} />
                         <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                            <FormField control={control} name="nombreTrabajador" render={({ field }) => (
                                <FormItem><FormLabel>Nombre Completo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                            <FormField control={control} name="cargo" render={({ field }) => (
                                <FormItem><FormLabel>Cargo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                             <FormField control={control} name="dependencia" render={({ field }) => (
                                <FormItem><FormLabel>Dependencia</FormLabel>
                                   <Combobox
                                      options={dependenciaOptions}
                                      placeholder="Seleccionar dependencia"
                                      {...field}
                                   />
                                  <FormMessage />
                                </FormItem>
                            )} />
                        </div>
                        <div className="grid md:grid-cols-2 gap-4">
                            <FormField control={control} name="nombreSuperior" render={({ field }) => (
                                <FormItem><FormLabel>Nombre Superior</FormLabel>
                                     <Combobox
                                        options={liderOptions}
                                        placeholder="Seleccionar líder de proceso"
                                        {...field}
                                     />
                                    <FormMessage />
                                </FormItem>
                            )} />
                             <FormField control={control} name="cargoSuperior" render={({ field }) => (
                                <FormItem><FormLabel>Cargo del Superior</FormLabel>
                                    <FormControl><Input {...field} readOnly className="bg-muted" /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader><CardTitle>Descripción del Viaje</CardTitle></CardHeader>
                     <CardContent className="space-y-4">
                        <div className="grid md:grid-cols-2 gap-4">
                            <FormField control={control} name="fecha" render={({ field }) => (
                                <FormItem><FormLabel>Fecha de Solicitud</FormLabel>
                                    <DatePicker value={field.value} onChange={field.onChange} />
                                    <FormMessage />
                                </FormItem>
                            )} />
                             <FormField control={control} name="ciudadMunicipio" render={({ field }) => (
                                <FormItem><FormLabel>Ciudad/Municipio Base</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                        </div>
                        <FormField control={control} name="descripcion" render={({ field }) => (
                            <FormItem><FormLabel>Descripción del Viaje</FormLabel><FormControl><Textarea placeholder="Describe el motivo y propósito del viaje..." rows={5} {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                    </CardContent>
                </Card>

                 <Card>
                    <CardHeader><CardTitle>Itinerario y Costos</CardTitle></CardHeader>
                    <CardContent className="space-y-4">
                        {fields.map((field, index) => (
                            <ItineraryItem key={field.id} index={index} remove={remove} allLocationsOptions={allLocationsOptions} />
                        ))}
                         <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mt-4">
                            <Button type="button" variant="outline" onClick={handleAddTramo}>
                                <PlusCircle className="mr-2 h-4 w-4" /> Añadir Tramo
                            </Button>
                            <div className="w-full sm:w-auto">
                                <FormField control={control} name="valorEnLetras" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="sr-only">Valor en Letras</FormLabel>
                                        <FormControl>
                                            <Input 
                                                {...field} 
                                                readOnly 
                                                className="bg-muted font-bold text-lg text-primary text-right h-12"
                                                value={`GRAN TOTAL: ${formatCurrency(totals.total)}`}
                                            />
                                        </FormControl>
                                    </FormItem>
                                )} />
                            </div>
                        </div>
                    </CardContent>
                </Card>
                
                 <Card>
                    <CardHeader><CardTitle>Firma del Solicitante</CardTitle></CardHeader>
                    <CardContent>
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
                    </CardContent>
                </Card>
                <CardFooter className="flex justify-end p-0">
                    <Button size="lg" type="submit" disabled={isLoading}>
                         {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                         Guardar Formato de Viáticos
                     </Button>
                </CardFooter>
            </form>
        </FormProvider>
    );
}

