
"use client";

import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { useForm, useFieldArray, Controller, FormProvider, useFormContext, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ViaticosDataSchema, type ViaticosData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, PlusCircle, Save, Trash2, Loader2, Search, X, Calculator, ArrowRight, ArrowLeft } from 'lucide-react';
import { format, differenceInCalendarDays, addDays, isValid, isSameDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn, numberToWords } from '@/lib/utils';
import { useToast } from "@/hooks/use-toast";
import { getUserProfile, findUserByCedula, getPlantaPersonal, type PlantaPersonalData, getViaticosData } from '@/lib/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { regions } from '@/lib/regional-data';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter as TableFoot } from "@/components/ui/table";
import { Separator } from './ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useRouter, useSearchParams } from 'next/navigation';
import { SignatureField } from './signature-field';
import { Label } from './ui/label';
import { Switch } from './ui/switch';
import { DatePicker } from './ui/date-picker';
import { Combobox } from './ui/combobox';
import { viaticoDescriptionOptions, getViaticoRates, alimentacionData } from '@/lib/viaticos-data';
import { DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui/dialog';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Progress } from './ui/progress';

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
    const { control, setValue } = useFormContext<ViaticosData>();
    
    const itemData = useWatch({
        control,
        name: `items.${index}`,
    });
    
    const rowTotal = (Number(itemData?.transporteIntermunicipal) || 0) + 
                     (Number(itemData?.transporteUrbano) || 0) + 
                     (Number(itemData?.viaticoPernoctado) || 0) + 
                     (Number(itemData?.viaticosSinPernotar) || 0) + 
                     (Number(itemData?.alimentacion) || 0);

    const handleSalidaChange = (date: Date | undefined) => {
        setValue(`items.${index}.fechaSalida`, date);
        if (date && (!itemData.fechaRetorno || new Date(itemData.fechaRetorno) <= date)) {
            setValue(`items.${index}.fechaRetorno`, addDays(date, 1));
        }
    };

    return (
      <AccordionItem value={`item-${index}`}>
        <AccordionTrigger>
          <div className="flex justify-between w-full pr-4">
              <span>Tramo #{index + 1}: {itemData.origen} a {itemData.destino}</span>
              <span className="font-semibold">{formatCurrency(rowTotal)}</span>
          </div>
        </AccordionTrigger>
        <AccordionContent>
            <div className="border rounded-lg p-4 space-y-4 relative bg-background">
                {!readOnly && (
                    <Button type="button" variant="ghost" size="icon" className="absolute top-2 right-2 h-8 w-8 text-destructive hover:text-destructive" onClick={() => remove(index)}>
                        <Trash2 className="h-4 w-4" />
                    </Button>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                    <div className="space-y-4">
                         <FormField
                            control={control}
                            name={`items.${index}.fechaSalida`}
                            render={({ field }) => (
                                 <FormItem className="w-full">
                                    <FormLabel>Fecha de Salida</FormLabel>
                                    <DatePicker date={field.value ? new Date(field.value) : undefined} setDate={handleSalidaChange} disabled={readOnly} />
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
                                    <DatePicker date={field.value ? new Date(field.value) : undefined} setDate={field.onChange} disabled={readOnly} />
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
                                    <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar origen..." /></SelectTrigger></FormControl>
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
                                    <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar destino..." /></SelectTrigger></FormControl>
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
        </AccordionContent>
      </AccordionItem>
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
    onSuccess?: () => void;
    readOnly?: boolean;
}

export function ViaticosForm({ 
  initialData, 
  onSuccess,
  readOnly = false,
}: ViaticosFormProps) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { toast } = useToast();

    const [step, setStep] = useState(0);
    const [plantaPersonal, setPlantaPersonal] = useState<(PlantaPersonalData & { id: string })[]>([]);
    const [allViaticosData, setAllViaticosData] = useState<any[]>([]);
    const [isDataLoading, setIsDataLoading] = useState(true);
    const [isSearching, setIsSearching] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    const propAmbito = searchParams.get('ambito');
    const propAplicaHotel = searchParams.get('aplicaHotel') === 'true';
    const propAplicaAlimentacion = searchParams.get('aplicaAlimentacion') === 'true';
    const propMunicipioDestino = searchParams.get('municipioDestino');

    const [ambito, setAmbito] = useState(propAmbito || 'interregional');
    const [aplicaHotel, setAplicaHotel] = useState(propAplicaHotel || false);
    const [aplicaAlimentacion, setAplicaAlimentacion] = useState(propAplicaAlimentacion || false);
    const [municipioDestino, setMunicipioDestino] = useState(propMunicipioDestino || null);
    
    const form = useForm<ViaticosData>({
        resolver: zodResolver(ViaticosDataSchema),
        defaultValues: initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues,
    });

    const { control, setValue, getValues, watch, handleSubmit, trigger } = form;
    const { fields, append, remove } = useFieldArray({ control, name: "items" });
    
    const stepsFields: (keyof ViaticosData)[][] = [
        ['nombreTrabajador', 'documentoIdentidad', 'cargo', 'dependencia', 'nombreSuperior', 'cargoSuperior', 'ciudadMunicipio', 'regional', 'descripcion'],
        ['items'],
        ['firmaSolicitanteNombre', 'firmaSolicitanteFirma', 'firmaAutorizaNombre', 'firmaAutorizaFirma']
    ];

    const nextStep = async () => {
        const fieldsToValidate = stepsFields[step];
        const isValid = await trigger(fieldsToValidate as any, { shouldFocus: true });
        if (isValid) {
            setStep((prev) => Math.min(prev + 1, 2));
        }
    };
    const prevStep = () => setStep((prev) => Math.max(prev - 1, 0));

    const allLocationsOptions = useMemo(() => {
        if (allViaticosData.length === 0) return [];
        const uniqueMunicipios = [...new Set(allViaticosData.filter(item => item && item.municipio).map(item => item.municipio.trim().toUpperCase()))].sort();
        return uniqueMunicipios.map((m) => ({ label: m, value: m }));
    }, [allViaticosData]);

    useEffect(() => {
        async function loadInitialData() {
            setIsDataLoading(true);
            const [viaticosRates, personalData] = await Promise.all([getViaticosData(), getPlantaPersonal()]);
            setAllViaticosData(viaticosRates);
            setPlantaPersonal(personalData);
            setIsDataLoading(false);
        }
        loadInitialData();
    }, []);
    
     useEffect(() => {
      if (isDataLoading) return;
    
      const setFormValuesFromProfile = async () => {
        if (initialData) {
          form.reset({ ...defaultFormValues, ...initialData });
          return;
        }
    
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
          if (user) {
            const profile = await getUserProfile(user.uid);
            if (profile) {
              const effectiveOrigin = profile.location?.toUpperCase() || '';
              
              form.reset({
                ...defaultFormValues,
                nombreTrabajador: profile.displayName || '',
                documentoIdentidad: profile.documentoIdentidad || '',
                cargo: profile.cargo || '',
                dependencia: profile.dependencia || '',
                regional: profile.regional?.toUpperCase() || '',
                nombreSuperior: profile.nombreSuperior || '',
                cargoSuperior: profile.cargoSuperior || '',
                ciudadMunicipio: profile.location?.toUpperCase() || '',
                firmaSolicitanteNombre: profile.displayName || '',
                items: [{
                    ...defaultFormValues.items[0],
                    origen: effectiveOrigin,
                    destino: municipioDestino?.toUpperCase() || ''
                }]
              });
            }
          }
        });
        return () => unsubscribe();
      };
    
      setFormValuesFromProfile();
    
    }, [isDataLoading, initialData, form, municipioDestino]);
    
    const regionOptions = useMemo(() => regions.filter(r => r.slug !== 'general').flatMap(region => region.subRegions ? region.subRegions.map(sub => ({ value: sub.name.toUpperCase(), label: sub.name })) : [{ value: region.name.toUpperCase(), label: region.name }]), []);
    const superiorOptions = useMemo(() => plantaPersonal.map(p => ({ value: `${p.nombres || ''} ${p.apellidos || ''}`.trim(), label: `${p.nombres || ''} ${p.apellidos || ''}`.trim() })), [plantaPersonal]);
    const superiorSeleccionado = watch('nombreSuperior');

    useEffect(() => {
        if (superiorSeleccionado) {
            const lider = plantaPersonal.find(l => `${l.nombres} ${l.apellidos}`.trim() === superiorSeleccionado);
            if (lider) {
                setValue('cargoSuperior', lider.descripcion_cargo || '');
                setValue('dependencia', lider.nombre_centro_costo || '');
            }
        }
    }, [superiorSeleccionado, setValue, plantaPersonal]);
    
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
            setValue("regional", result.regional?.toUpperCase() || '', { shouldValidate: true });
            setValue("ciudadMunicipio", result.location?.toUpperCase() || '', { shouldValidate: true });
            if (fields.length > 0) setValue(`items.0.origen`, result.location?.toUpperCase() || '');
            toast({ title: "Datos Encontrados", description: "La información del solicitante ha sido actualizada." });
        } else { toast({ title: "No Encontrado", description: "No se encontró un registro con ese documento." }); }
    };
    
    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => { if (event.key === 'Enter') { event.preventDefault(); handleSearchByCedula(); } };
    
    const handleCalculateTotals = useCallback(() => {
        const currentItems = getValues('items');
        if (!currentItems || currentItems.length === 0) return;
        const updatedItems = currentItems.map(item => {
            let newItem = { ...item };
            const startDate = item.fechaSalida ? new Date(item.fechaSalida) : null;
            const endDate = item.fechaRetorno ? new Date(item.fechaRetorno) : null;
            const nights = (startDate && endDate && isValid(startDate) && isValid(endDate)) ? differenceInCalendarDays(endDate, startDate) : 0;
            const days = nights >= 0 ? nights + 1 : 0;
            const rates = getViaticoRates(item.origen || '', item.destino || '');
            
            newItem.transporteIntermunicipal = rates ? rates[2] || 0 : 0;
            
            if (ambito === 'interregional') {
                newItem.viaticoPernoctado = (aplicaHotel && nights > 0) ? (rates ? (rates[0] || 0) * nights : 0) : 0;
                
                const foodRateData = alimentacionData.find(d => d.ciudad.toUpperCase() === (item.destino || '').toUpperCase()) || alimentacionData.find(d => d.ciudad === 'MUNICIPIOS');
                newItem.alimentacion = aplicaAlimentacion ? (foodRateData?.valorDiario || 30000) * days : 0;
                
                const urbanRateEntry = allViaticosData.find(d => d.municipio.toUpperCase() === (item.destino || '').toUpperCase());
                newItem.transporteUrbano = (urbanRateEntry as any)?.barranquilla?.[2] || 10000;
                
                newItem.viaticosSinPernotar = 0;
            } else { // 'regional'
                newItem.viaticoPernoctado = 0;
                newItem.alimentacion = 0;
                newItem.transporteUrbano = 0;
                newItem.viaticosSinPernotar = rates ? rates[1] || 0 : 0;
            }
            return newItem;
        });
        setValue('items', updatedItems, { shouldDirty: true });
        toast({ title: "Cálculo Completo", description: "Se han actualizado los totales de los viáticos." });
    }, [getValues, setValue, toast, aplicaHotel, aplicaAlimentacion, ambito, allViaticosData]);


    const handleAddTramo = () => {
        const lastItem = fields.length > 0 ? getValues(`items.${fields.length - 1}`) : null;
        const newStartDate = lastItem?.fechaRetorno ? new Date(lastItem.fechaRetorno) : new Date();
        const newEndDate = addDays(newStartDate, 1);
        const newOrigen = lastItem?.destino || '';
        append({ fechaSalida: newStartDate, fechaRetorno: newEndDate, origen: newOrigen, destino: '', transporteIntermunicipal: 0, transporteUrbano: 0, viaticoPernoctado: 0, viaticosSinPernotar: 0, alimentacion: 0 });
    };

    const handleFinalSubmit = async (data: ViaticosData) => { 
        if (readOnly) return;
        setIsSubmitting(true);
        const result = await saveViatico(data);
        setIsSubmitting(false);

        if (result.id) {
          toast({
            title: "Solicitud de Viático Creada",
            description: `Tu solicitud ha sido registrada con el consecutivo: ${result.consecutivoPlaceholder}.`,
          });
          router.push('/financiera/viaticos/historial');
          if(onSuccess) onSuccess();
        } else {
          toast({
            title: "Error al Guardar",
            description: result.error || "No se pudo guardar la solicitud.",
            variant: "destructive",
          });
        }
    };

    if (isDataLoading) {
      return <div className="flex items-center justify-center h-full"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    return (
        <FormProvider {...form}>
            <form onSubmit={handleSubmit(handleFinalSubmit)} className="flex flex-col h-full">
                 <DialogHeader className="bg-primary text-primary-foreground p-4 rounded-t-lg">
                    <DialogTitle>Nueva Solicitud de Viáticos</DialogTitle>
                    <DialogDescription className="text-primary-foreground/80">Sigue los pasos para completar tu solicitud.</DialogDescription>
                </DialogHeader>
                
                <div className="p-4"><Progress value={(step + 1) / 3 * 100} className="w-full h-2" /></div>

                <ScrollArea className="flex-grow">
                    <div className="p-6 space-y-6">
                        {step === 0 && (
                          <Card>
                              <CardHeader>
                                  <CardTitle>Paso 1: Información General y del Solicitante</CardTitle>
                              </CardHeader>
                              <CardContent className="pt-4">
                                <div className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                                        <FormField control={control} name="fecha" render={({ field }) => (
                                            <FormItem className="flex flex-col"><FormLabel>Fecha Solicitud</FormLabel>
                                                <DatePicker date={field.value ? new Date(field.value) : undefined} setDate={field.onChange} disabled={readOnly} />
                                            <FormMessage /></FormItem>
                                        )} />
                                        <FormField control={control} name="nombreTrabajador" render={({ field }) => (<FormItem><FormLabel>Nombre del trabajador</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)} />
                                        <FormField control={control} name="documentoIdentidad" render={({ field }) => (
                                            <FormItem><FormLabel>Documento</FormLabel><div className="flex gap-2"><FormControl><Input {...field} onKeyDown={handleKeyDown} disabled={readOnly} /></FormControl><Button type="button" onClick={handleSearchByCedula} disabled={isSearching || readOnly} size="icon"><Search className="h-4 w-4" /></Button></div><FormMessage /></FormItem>
                                        )}/>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                        <FormField control={control} name="cargo" render={({ field }) => (<FormItem><FormLabel>Cargo</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)} />
                                        <FormField control={control} name="regional" render={({ field }) => (
                                            <FormItem><FormLabel>Regional</FormLabel>
                                            <Select onValueChange={field.onChange} value={field.value?.toUpperCase()} disabled={readOnly}>
                                                <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl>
                                                <SelectContent><ScrollArea className="h-[200px]">{regionOptions.map(option => (<SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>))}</ScrollArea></SelectContent>
                                            </Select>
                                            <FormMessage /></FormItem>
                                        )} />
                                        <FormField control={control} name="ciudadMunicipio" render={({ field }) => (<FormItem><FormLabel>Ciudad/Municipio Base</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)} />
                                        <FormField control={control} name="dependencia" render={({ field }) => (<FormItem><FormLabel>Dependencia/área</FormLabel><FormControl><Input {...field} readOnly className="bg-muted"/></FormControl><FormMessage /></FormItem>)} />
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <FormField control={control} name="nombreSuperior" render={({ field }) => (
                                            <FormItem><FormLabel>Nombre superior inmediato</FormLabel>
                                            <Combobox options={superiorOptions} value={field.value || ''} onChange={field.onChange} placeholder="Seleccionar líder..." disabled={readOnly} />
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
                                </div>
                              </CardContent>
                          </Card>
                        )}
                        {step === 1 && (
                            <Card>
                                <CardHeader>
                                    <CardTitle>Paso 2: Itinerario y Costos</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <Accordion type="multiple" className="w-full space-y-4">
                                        {fields.map((field, index) => <ItineraryItem key={field.id} index={index} remove={remove} readOnly={!!readOnly} allLocationsOptions={allLocationsOptions}/>)}
                                    </Accordion>
                                    {!readOnly && (
                                        <div className="flex flex-wrap gap-2 pt-4">
                                            <Button type="button" variant="outline" onClick={handleAddTramo} className="flex-1"><PlusCircle className="mr-2 h-4 w-4" /> Añadir Tramo</Button>
                                            <Button type="button" onClick={handleCalculateTotals} className="flex-1"><Calculator className="mr-2 h-4 w-4" /> Calcular Totales</Button>
                                        </div>
                                    )}
                                    <TotalDisplay />
                                </CardContent>
                            </Card>
                        )}
                        {step === 2 && (
                            <Card>
                                <CardHeader><CardTitle>Paso 3: Firmas de Conformidad</CardTitle></CardHeader>
                                <CardContent className="pt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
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
                        )}
                    </div>
                </ScrollArea>
                 <DialogFooter className="p-6 border-t flex justify-between">
                    <Button type="button" variant="outline" onClick={prevStep} disabled={step === 0}>
                        <ArrowLeft className="mr-2 h-4 w-4"/>
                        Regresar
                    </Button>
                    {step < 2 ? (
                        <Button type="button" onClick={nextStep}>
                            Siguiente <ArrowRight className="ml-2 h-4 w-4"/>
                        </Button>
                    ) : (
                       <Button size="lg" type="submit" disabled={isSubmitting}>{isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}Guardar</Button>
                    )}
                </DialogFooter>
            </form>
        </FormProvider>
    );
}
