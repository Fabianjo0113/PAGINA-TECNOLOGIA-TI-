
"use client";

import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { useForm, useFieldArray, Controller, FormProvider, useFormContext, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ViaticosDataSchema, type ViaticosData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Save, PlusCircle, Trash2, CalendarIcon, Loader2, Search, X, Calculator } from 'lucide-react';
import { cn, numberToWords } from '@/lib/utils';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format, differenceInCalendarDays, addDays, isValid, isSameDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { getViaticoRates, lideresDeProceso, transporteUrbanoData, alimentacionData, viaticosData as allViaticosData, viaticoDescriptionOptions } from '@/lib/viaticos-data';
import { useToast } from "@/hooks/use-toast";
import { getUserProfile, findUserByCedula } from '@/lib/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { regions } from '@/lib/regional-data';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter as TableFoot } from "@/components/ui/table";
import { Separator } from './ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from './ui/scroll-area';
import { useRouter } from 'next/navigation';
import { SignatureField } from './signature-field';
import { Label } from './ui/label';
import { Switch } from './ui/switch';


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
    cargo: '',
    dependencia: '',
    nombreSuperior: '',
    cargoSuperior: '',
    ciudadMunicipio: '',
    regional: '',
    descripcion: '',
    items: [{ fechaSalida: new Date(), fechaRetorno: addDays(new Date(), 1), origen: '', destino: '', transporteIntermunicipal: 0, transporteUrbano: 0, viaticoPernoctado: 0, viaticosSinPernotar: 0, alimentacion: 0 }],
    valorEnLetras: '',
    firmaSolicitanteNombre: '',
    status: 'Pendiente',
};

const ItineraryItem = ({ index, remove, readOnly, allLocationsOptions }: { index: number; remove: (index: number) => void; readOnly: boolean; allLocationsOptions: { label: string, value: string }[] }) => {
    const { control } = useFormContext<ViaticosData>();
    
    const itemData = useWatch({
        control,
        name: `items.${index}`,
    });
    
    const rowTotal = (Number(itemData?.transporteIntermunicipal) || 0) + 
                     (Number(itemData?.transporteUrbano) || 0) + 
                     (Number(itemData?.viaticoPernoctado) || 0) + 
                     (Number(itemData?.viaticosSinPernotar) || 0) + 
                     (Number(itemData?.alimentacion) || 0);

    return (
      <div className="border rounded-lg p-4 space-y-4 relative">
        {!readOnly && (
            <Button type="button" variant="ghost" size="icon" className="absolute top-2 right-2 h-8 w-8 text-destructive hover:text-destructive" onClick={() => remove(index)}>
                <Trash2 className="h-4 w-4" />
            </Button>
        )}
        <h4 className="font-semibold text-primary">Tramo #{index + 1}</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
            <div className="space-y-4">
                 <FormField
                    control={control}
                    name={`items.${index}.fechaSalida`}
                    render={({ field }) => (
                         <FormItem className="w-full">
                            <FormLabel>Fecha de Salida</FormLabel>
                            <Popover><PopoverTrigger asChild><FormControl>
                                <Button disabled={readOnly} variant={"outline"} className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")}>
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {field.value ? format(new Date(field.value), "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                                </Button>
                            </FormControl></PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value ? new Date(field.value) : undefined} onSelect={field.onChange} initialFocus locale={es}/></PopoverContent></Popover>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                 <FormField
                    control={control}
                    name={`items.${index}.fechaRetorno`}
                    render={({ field }) => (
                         <FormItem className="w-full">
                            <FormLabel>Fecha de Retorno</FormLabel>
                            <Popover><PopoverTrigger asChild><FormControl>
                                <Button disabled={readOnly} variant={"outline"} className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")}>
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {field.value ? format(new Date(field.value), "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                                </Button>
                            </FormControl></PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value ? new Date(field.value) : undefined} onSelect={field.onChange} initialFocus locale={es}/></PopoverContent></Popover>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                 <FormField
                  control={control}
                  name={`items.${index}.origen`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Origen</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value} disabled={readOnly}>
                            <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Seleccionar origen..." />
                                </SelectTrigger>
                            </FormControl>
                            <SelectContent><ScrollArea className="h-[200px]">{allLocationsOptions.map(option => (
                                    <SelectItem key={`${option.value}-origen-${index}`} value={option.value}>{option.label}</SelectItem>
                                ))}</ScrollArea></SelectContent>
                        </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={control}
                  name={`items.${index}.destino`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Destino</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value} disabled={readOnly}>
                            <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Seleccionar destino..." />
                                </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                <ScrollArea className="h-[200px]">{allLocationsOptions.map(option => (
                                    <SelectItem key={`${option.value}-destino-${index}`} value={option.value}>{option.label}</SelectItem>
                                ))}
                                </ScrollArea>
                            </SelectContent>
                        </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
            </div>
            <div className="space-y-2">
                 <h5 className="font-medium text-sm">Costos del Tramo</h5>
                 <div className="p-3 rounded-md bg-muted/50 space-y-2 text-sm">
                    <div className="flex justify-between items-center"><span className="text-muted-foreground">Transporte Intermunicipal:</span> <span>{formatCurrency(itemData?.transporteIntermunicipal)}</span></div>
                    <div className="flex justify-between items-center"><span className="text-muted-foreground">Transporte Urbano:</span> <span>{formatCurrency(itemData?.transporteUrbano)}</span></div>
                    <div className="flex justify-between items-center"><span className="text-muted-foreground">Viático Pernoctado:</span> <span>{formatCurrency(itemData?.viaticoPernoctado)}</span></div>
                    <div className="flex justify-between items-center"><span className="text-muted-foreground">Viático sin Pernotar:</span> <span>{formatCurrency(itemData?.viaticosSinPernotar)}</span></div>
                    <div className="flex justify-between items-center"><span className="text-muted-foreground">Alimentación:</span> <span>{formatCurrency(itemData?.alimentacion)}</span></div>
                    <Separator className="my-2"/>
                    <div className="flex justify-between items-center font-bold"><span className="text-foreground">Subtotal Tramo:</span> <span className="text-foreground">{formatCurrency(rowTotal)}</span></div>
                 </div>
            </div>
        </div>
      </div>
    );
};

const TotalDisplay = () => {
  const { control, setValue } = useFormContext<ViaticosData>();
  const items = useWatch({ control, name: 'items' });
  
  const totalGeneral = React.useMemo(() => {
    if (!items || !Array.isArray(items)) return 0;
    return items.reduce((acc, item) => {
      const rowTotal = (Number(item.transporteIntermunicipal) || 0) + 
                       (Number(item.transporteUrbano) || 0) + 
                       (Number(item.viaticoPernoctado) || 0) + 
                       (Number(item.viaticosSinPernotar) || 0) + 
                       (Number(item.alimentacion) || 0);
      return acc + rowTotal;
    }, 0);
  }, [items]);

  useEffect(() => {
    const totalInWords = numberToWords(totalGeneral) + ' PESOS M/CTE';
    setValue('valorEnLetras', totalInWords.toUpperCase());
  }, [totalGeneral, setValue]);

  return (
    <>
      <div className="pt-4">
        <h4 className="font-bold text-lg text-right">Total General: {formatCurrency(totalGeneral)}</h4>
      </div>
      <FormField control={control} name="valorEnLetras" render={({ field }) => (
        <FormItem>
          <FormLabel>Valor en letras:</FormLabel>
          <FormControl>
            <Input {...field} readOnly className="bg-muted font-semibold" />
          </FormControl>
          <FormMessage />
        </FormItem>
      )} />
    </>
  );
};

interface ViaticosFormProps {
    initialData?: Partial<ViaticosData>;
    onSubmit?: (data: ViaticosData) => Promise<void>;
    isLoading?: boolean;
    readOnly?: boolean;
    ambito: string;
}

export function ViaticosForm({ initialData, onSubmit, isLoading = false, readOnly, ambito }: ViaticosFormProps) {
    const router = useRouter();
    const [activeAccordionItem, setActiveAccordionItem] = useState("item-1");

    const [aplicaAlimentacion, setAplicaAlimentacion] = useState(false);
    const [aplicaHotel, setAplicaHotel] = useState(false);
    const [aplicaTransporteUrbano, setAplicaTransporteUrbano] = useState(false);
    const [transporteUrbanoDestino, setTransporteUrbanoDestino] = useState('');
    
    const form = useForm<ViaticosData>({
        resolver: zodResolver(ViaticosDataSchema),
        defaultValues: initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues,
    });

    const { control, setValue, getValues, watch, handleSubmit } = form;
    const { fields, append, remove } = useFieldArray({ control, name: "items" });
    
    const { toast } = useToast();
    const [isSearching, setIsSearching] = useState(false);
    
    const ciudadesPrincipales = ['CARTAGENA', 'BARRANQUILLA', 'SANTA MARTA', 'MONTERIA', 'SINCELEJO', 'EL CARMEN DE BOLIVAR', 'MAGANGUE', 'BOGOTA'];
    
    const allLocationsOptions = useMemo(() => {
        if (ambito === 'ciudad_principal') {
            return ciudadesPrincipales.map(m => ({ label: m, value: m }));
        }
        
        const uniqueMunicipios = [...new Set(allViaticosData.map(item => item.municipio.toUpperCase()))].sort();
        return uniqueMunicipios.map((m) => ({ label: m, value: m }));
    }, [ambito]);
    
    const regionOptions = useMemo(() => 
        regions.filter(r => r.slug !== 'general').flatMap(region =>
            region.subRegions ? region.subRegions.map(sub => ({ value: sub.name.toUpperCase(), label: sub.name })) : [{ value: region.name.toUpperCase(), label: region.name }]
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
                setValue('dependencia', lider.area);
            }
        }
    }, [superiorSeleccionado, setValue]);

    const handleSearchByCedula = async () => {
        const cedula = getValues('documentoIdentidad');
        if (!cedula?.trim()) { toast({ title: "Documento Vacío", description: "Por favor, ingrese un número de documento.", variant: "destructive" }); return; }
        setIsSearching(true);
        const result = await findUserByCedula(cedula);
        setIsSearching(false);
        if (result) {
            setValue("nombreTrabajador", result.displayName || '', { shouldValidate: true });
            setValue("cargo", result.cargo || '', { shouldValidate: true });
            setValue("dependencia", result.dependencia || '', { shouldValidate: true });
            setValue("regional", result.regional || '', { shouldValidate: true });
            setValue("ciudadMunicipio", result.location || '', { shouldValidate: true });
            if (fields.length > 0) {
                setValue(`items.0.origen`, result.location || '');
            }
            toast({ title: "Datos Encontrados", description: "La información del solicitante ha sido actualizada." });
        } else { toast({ title: "No Encontrado", description: "No se encontró un registro con ese documento." }); }
    };
    
    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            handleSearchByCedula();
        }
    };
    
   const handleCalculateTotals = useCallback(() => {
    const currentItems = getValues('items');
    if (!currentItems || currentItems.length === 0) return;

    const updatedItems = currentItems.map(item => {
        let newItem = { ...item };
        let nights = 0;
        let stayDays = 0;

        const startDate = item.fechaSalida ? new Date(item.fechaSalida) : null;
        const endDate = item.fechaRetorno ? new Date(item.fechaRetorno) : null;

        if (startDate && endDate && isValid(startDate) && isValid(endDate) && endDate >= startDate) {
            nights = differenceInCalendarDays(endDate, startDate);
            stayDays = nights + (isSameDay(startDate, endDate) ? 1 : 1);
        } else if (startDate && isValid(startDate)) {
            stayDays = 1;
        }
        
        const paymentBlocks = Math.ceil(stayDays / 2);

        let urbanRate = 0;
        if (aplicaTransporteUrbano && transporteUrbanoDestino) {
            const rateData = transporteUrbanoData.find(d => d.ciudad.toUpperCase() === transporteUrbanoDestino.toUpperCase());
            urbanRate = rateData?.valorDiario || 10000;
        }
        newItem.transporteUrbano = urbanRate * paymentBlocks;
        
        let foodRate = 0;
        if (aplicaAlimentacion) {
            const foodRateData = alimentacionData.find(d => d.ciudad === 'MUNICIPIOS');
            foodRate = foodRateData?.valorDiario || 30000;
        }
        newItem.alimentacion = foodRate * paymentBlocks;
        
        let transportRate = 0;
        if (item.origen && item.destino) {
            const rates = getViaticoRates(item.origen, item.destino);
            if (rates) {
                transportRate = rates[2] || 0;
            }
        }
        newItem.transporteIntermunicipal = transportRate / 2;

        let pernoctadoRate = 0;
        let sinPernotarRate = 0;
        if (item.origen && item.destino) {
            const rates = getViaticoRates(item.origen, item.destino);
            if (rates) {
                [pernoctadoRate, sinPernotarRate] = [rates[0] || 0, rates[1] || 0];
            }
        }
        
        newItem.viaticoPernoctado = (nights > 0 && aplicaHotel) ? (pernoctadoRate * nights) : 0;
        newItem.viaticosSinPernotar = (nights === 0 && stayDays > 0) ? sinPernotarRate : 0;

        return newItem;
    });

    setValue('items', updatedItems, { shouldDirty: true });
    toast({ title: "Cálculo Completo", description: "Se han actualizado los totales de los viáticos." });
}, [getValues, setValue, toast, aplicaHotel, aplicaAlimentacion, transporteUrbanoDestino]);

    const handleAddTramo = () => {
        const lastItem = fields.length > 0 ? fields[fields.length - 1] : null;
        const newOrigen = lastItem?.destino || '';
        append({ fechaSalida: new Date(), fechaRetorno: addDays(new Date(), 1), origen: newOrigen, destino: '', transporteIntermunicipal: 0, transporteUrbano: 0, viaticoPernoctado: 0, viaticosSinPernotar: 0, alimentacion: 0 });
    };

    useEffect(() => {
        if (!initialData) {
          const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
              const profile = await getUserProfile(user.uid);
              if (profile) {
                setValue('nombreTrabajador', profile.displayName || '');
                setValue('documentoIdentidad', profile.documentoIdentidad || '');
                setValue('cargo', profile.cargo || '');
                setValue('dependencia', profile.dependencia || '');
                setValue('regional', profile.regional || '');
                setValue('ciudadMunicipio', profile.location || '');
                setValue('firmaSolicitanteNombre', profile.displayName || '');
                if (form.getValues('items').length > 0) {
                    setValue('items.0.origen', profile.location || '');
                }
                 if (profile.cargo === 'AUXILIAR DE SERVICIO TI') {
                    setValue('nombreSuperior', 'DIANA CAROLINA GIRALDO ROSERO');
                }
              }
            }
          });
          return () => unsubscribe();
        }
    }, [initialData, setValue, form]);
    
    const handleFinalSubmit = (data: ViaticosData) => {
        if (onSubmit) {
            onSubmit(data);
        }
    };

    useEffect(() => {
        if (transporteUrbanoDestino && fields.length > 0) {
            setValue('items.0.destino', transporteUrbanoDestino);
        }
    }, [transporteUrbanoDestino, fields, setValue]);


    return (
        <FormProvider {...form}>
            <form onSubmit={handleSubmit(handleFinalSubmit)} className="space-y-6">
                
                <Card>
                    <CardHeader>
                        <CardTitle>Información General y del Solicitante</CardTitle>
                        <CardDescription>Detalles de la solicitud y de la persona que viaja.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                       <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                            <FormField control={control} name="fecha" render={({ field }) => (
                                <FormItem className="flex flex-col"><FormLabel>Fecha Solicitud</FormLabel>
                                    <Popover><PopoverTrigger asChild><FormControl><Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")}>{field.value ? format(new Date(field.value), "PPP", { locale: es }) : <span>Seleccionar fecha</span>}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" /></Button></FormControl></PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value ? new Date(field.value) : undefined} onSelect={field.onChange} initialFocus locale={es}/></PopoverContent></Popover>
                                <FormMessage /></FormItem>
                            )} />
                            <FormField control={control} name="nombreTrabajador" render={({ field }) => (<FormItem><FormLabel>Nombre del trabajador</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)} />
                             <FormField control={control} name="documentoIdentidad" render={({ field }) => (
                                <FormItem><FormLabel>Documento</FormLabel><div className="flex gap-2"><FormControl><Input {...field} onKeyDown={handleKeyDown} disabled={readOnly} /></FormControl><Button type="button" onClick={handleSearchByCedula} disabled={isSearching || readOnly} size="icon"><Search className="h-4 w-4" /></Button></div><FormMessage /></FormItem>
                            )} />
                       </div>
                       <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                           <FormField control={control} name="cargo" render={({ field }) => (<FormItem><FormLabel>Cargo</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)} />
                           <FormField control={control} name="regional" render={({ field }) => (
                               <FormItem><FormLabel>Regional</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value} disabled={readOnly}>
                                    <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl>
                                    <SelectContent><ScrollArea className="h-[200px]">{regionOptions.map(option => (<SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>))}</ScrollArea></SelectContent>
                                </Select>
                               <FormMessage /></FormItem>
                            )} />
                           <FormField control={control} name="ciudadMunicipio" render={({ field }) => (<FormItem><FormLabel>Ciudad/Municipio Base</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)} />
                           <FormField control={control} name="dependencia" render={({ field }) => (<FormItem><FormLabel>Dependencia/área</FormLabel><FormControl><Input {...field} disabled={readOnly} readOnly className="bg-muted"/></FormControl><FormMessage /></FormItem>)} />
                       </div>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField control={control} name="nombreSuperior" render={({ field }) => (
                                <FormItem><FormLabel>Nombre superior inmediato</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value} disabled={readOnly}>
                                    <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar líder..." /></SelectTrigger></FormControl>
                                    <SelectContent><ScrollArea className="h-[200px]">{liderOptions.map(option => (<SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>))}</ScrollArea></SelectContent>
                                </Select>
                                <FormMessage /></FormItem>
                            )} />
                            <FormField control={control} name="cargoSuperior" render={({ field }) => (<FormItem><FormLabel>Cargo del Superior</FormLabel><FormControl><Input {...field} readOnly className="bg-muted"/></FormControl><FormMessage /></FormItem>)} />
                       </div>
                        <FormField control={control} name="descripcion" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Descripción de la Actividad</FormLabel>
                             <Select onValueChange={field.onChange} value={field.value} disabled={readOnly}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar una descripción..." /></SelectTrigger></FormControl>
                                <SelectContent><ScrollArea className="h-[200px]">{viaticoDescriptionOptions.map(option => (<SelectItem key={option.label} value={option.value}>{option.label}</SelectItem>))}</ScrollArea></SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )} />
                    </CardContent>
                </Card>

                 <Card>
                    <CardHeader>
                        <CardTitle>Conceptos Adicionales</CardTitle>
                        <CardDescription>Activa los conceptos de gastos que apliquen a tu viaje.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                         <div className="flex items-center space-x-4 p-3 border rounded-md">
                            <Switch id="aplica-alimentacion" checked={aplicaAlimentacion} onCheckedChange={setAplicaAlimentacion} disabled={readOnly}/>
                            <Label htmlFor="aplica-alimentacion" className="text-sm font-medium">¿Aplica Alimentación?</Label>
                         </div>
                         <div className="flex items-center space-x-4 p-3 border rounded-md">
                            <Switch id="aplica-hotel" checked={aplicaHotel} onCheckedChange={setAplicaHotel} disabled={readOnly}/>
                            <Label htmlFor="aplica-hotel" className="text-sm font-medium">¿Aplica Hotel/Pernoctado?</Label>
                         </div>
                         <div className="p-3 border rounded-md space-y-3">
                            <div className="flex items-center space-x-4">
                               <Switch id="aplica-transporte-urbano" checked={aplicaTransporteUrbano} onCheckedChange={setAplicaTransporteUrbano} disabled={readOnly}/>
                               <Label htmlFor="aplica-transporte-urbano" className="text-sm font-medium">¿Aplica Transporte Urbano?</Label>
                            </div>
                            {aplicaTransporteUrbano && (
                                <div className="pl-8 space-y-2">
                                    <Label>Ciudad de Destino para Transporte Urbano</Label>
                                    <Select value={transporteUrbanoDestino} onValueChange={setTransporteUrbanoDestino} disabled={readOnly}>
                                        <SelectTrigger><SelectValue placeholder="Seleccionar ciudad..." /></SelectTrigger>
                                        <SelectContent>
                                            {allLocationsOptions.map(opt => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                         </div>
                    </CardContent>
                </Card>
                
                 <Card>
                    <CardHeader>
                        <CardTitle>Itinerario y Costos</CardTitle>
                        <CardDescription>Detalla los tramos del viaje y luego presiona "Calcular Totales".</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {fields.map((field, index) => <ItineraryItem key={field.id} index={index} remove={remove} readOnly={!!readOnly} allLocationsOptions={allLocationsOptions}/>)}
                        {!readOnly && (
                            <div className="flex flex-wrap gap-2 pt-4">
                                <Button type="button" variant="outline" onClick={handleAddTramo} className="flex-1"><PlusCircle className="mr-2 h-4 w-4" /> Añadir Tramo</Button>
                                <Button type="button" onClick={handleCalculateTotals} className="flex-1"><Calculator className="mr-2 h-4 w-4" /> Calcular Totales</Button>
                            </div>
                        )}
                        <TotalDisplay />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader><CardTitle>Firmas</CardTitle></CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                       <SignatureField
                            label="Firma Solicitante:"
                            nameField={form.register('firmaSolicitanteNombre')}
                            ccField={null}
                            signatureFieldName="firmaSolicitanteFirma"
                            isReadOnly={readOnly}
                            initialSignature={initialData?.firmaSolicitanteFirma}
                        />
                         <SignatureField
                            label="Firma de quien Autoriza:"
                            nameField={form.register('firmaAutorizaNombre')}
                            ccField={null}
                            signatureFieldName="firmaAutorizaFirma"
                            isReadOnly={readOnly}
                            initialSignature={initialData?.firmaAutorizaFirma}
                        />
                    </CardContent>
                </Card>

                 {!readOnly && (
                   <CardFooter className="flex justify-end gap-2 mt-6">
                       <Button type="button" variant="outline" onClick={() => form.reset(defaultFormValues)}>
                           <X className="mr-2 h-4 w-4"/>
                           Cancelar
                       </Button>
                       <Button size="lg" type="submit" disabled={isLoading}>{isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}Guardar</Button>
                   </CardFooter>
                )}
            </form>
        </FormProvider>
    );
}
