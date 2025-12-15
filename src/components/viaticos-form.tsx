
"use client";

import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { useForm, useFieldArray, Controller, FormProvider, useFormContext, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ViaticosDataSchema, type ViaticosData, type PlantaPersonalData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, PlusCircle, Save, Trash2, Loader2, Search, X, Calculator, ArrowRight, ArrowLeft, User, FileText, FileSignature, ClipboardCheck } from 'lucide-react';
import { format, differenceInCalendarDays, addDays, isValid, isSameDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn, numberToWords } from '@/lib/utils';
import { useToast } from "@/hooks/use-toast";
import { getUserProfile, findUserByCedula } from '@/lib/actions';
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
import { viaticoDescriptionOptions, getViaticoRates, alimentacionData, transporteUrbanoData } from '@/lib/viaticos-data';
import { DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui/dialog';
import { Progress } from './ui/progress';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter as ShadcnAlertDialogFooter } from "./ui/alert-dialog";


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
    firmaSolicitanteFirma: '',
    firmaAutorizaFirma: '',
    firmaAutorizaNombre: '',
    equipoSerial: '',
};

const ItineraryItem = ({ index, remove, readOnly, allLocationsOptions }: { index: number; remove: (index: number) => void; readOnly: boolean; allLocationsOptions: { label: string, value: string }[] }) => {
    const { control, setValue, getValues } = useFormContext<ViaticosData>();
    
    const itemData = useWatch({
        control,
        name: `items.${index}`,
    });

    const handleDestinationChange = (value: string) => {
        setValue(`items.${index}.destino`, value);
        const originCity = getValues('ciudadMunicipio');
        if (value && originCity && value.toUpperCase() === originCity.toUpperCase()) {
            const departureDate = getValues(`items.${index}.fechaSalida`);
            if (departureDate) {
                setValue(`items.${index}.fechaRetorno`, departureDate, { shouldValidate: true });
            }
        }
    };
    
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
        <Card className="relative bg-background">
           <CardHeader className="p-4 border-b flex flex-row justify-between items-center">
               <CardTitle className="text-sm">Tramo #{index + 1}: {itemData.origen || '...'} a {itemData.destino || '...'}</CardTitle>
               <div className="flex items-center gap-2">
                   <span className="font-semibold text-base">{formatCurrency(rowTotal)}</span>
                    {!readOnly && (
                       <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => remove(index)}>
                           <Trash2 className="h-4 w-4" />
                       </Button>
                   )}
               </div>
           </CardHeader>
           <CardContent className="p-4">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                   <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                               control={control}
                               name={`items.${index}.fechaSalida`}
                               render={({ field }) => (
                                    <FormItem className="w-full">
                                       <FormLabel className="text-xs">Fecha de Salida</FormLabel>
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
                                       <FormLabel className="text-xs">Fecha de Retorno</FormLabel>
                                       <DatePicker date={field.value ? new Date(field.value) : undefined} setDate={field.onChange} disabled={readOnly} />
                                       <FormMessage />
                                   </FormItem>
                               )}
                           />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                             control={control}
                             name={`items.${index}.origen`}
                             render={({ field }) => (
                               <FormItem>
                                 <FormLabel className="text-xs">Origen</FormLabel>
                                   <Select onValueChange={field.onChange} value={field.value} disabled={readOnly}>
                                       <FormControl><SelectTrigger className="text-xs h-9"><SelectValue placeholder="Seleccionar origen..." /></SelectTrigger></FormControl>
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
                                 <FormLabel className="text-xs">Destino</FormLabel>
                                 <Select onValueChange={handleDestinationChange} value={field.value} disabled={readOnly}>
                                       <FormControl><SelectTrigger className="text-xs h-9"><SelectValue placeholder="Seleccionar destino..." /></SelectTrigger></FormControl>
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
                   </div>
                   <div className="space-y-2">
                        <h5 className="font-medium text-xs">Costos del Tramo</h5>
                        <div className="p-3 rounded-md bg-muted/50 space-y-1 text-xs">
                           <div className="flex justify-between items-center"><span className="text-muted-foreground">Transporte Intermunicipal:</span> <span>{formatCurrency(itemData?.transporteIntermunicipal)}</span></div>
                           <div className="flex justify-between items-center"><span className="text-muted-foreground">Transporte Urbano:</span> <span>{formatCurrency(itemData?.transporteUrbano)}</span></div>
                           <div className="flex justify-between items-center"><span className="text-muted-foreground">Viático Pernoctado:</span> <span>{formatCurrency(itemData?.viaticoPernoctado)}</span></div>
                           <div className="flex justify-between items-center"><span className="text-muted-foreground">Viático sin Pernotar:</span> <span>{formatCurrency(itemData?.viaticosSinPernotar)}</span></div>
                           <div className="flex justify-between items-center"><span className="text-muted-foreground">Alimentación:</span> <span>{formatCurrency(itemData?.alimentacion)}</span></div>
                           <Separator className="my-2"/>
                           <div className="flex justify-between items-center font-bold text-sm"><span className="text-foreground">Subtotal Tramo:</span> <span className="text-foreground">{formatCurrency(rowTotal)}</span></div>
                        </div>
                   </div>
               </div>
           </CardContent>
       </Card>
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
        <h4 className="font-bold text-base text-right">Total General: {formatCurrency(totalGeneral)}</h4>
      </div>
      <FormField control={control} name="valorEnLetras" render={({ field }) => (
        <FormItem>
          <FormLabel className="text-xs">Valor en letras:</FormLabel>
          <FormControl>
            <Input {...field} readOnly className="bg-muted font-semibold text-xs h-9" />
          </FormControl>
          <FormMessage />
        </FormItem>
      )} />
    </>
  );
};

interface ViaticosFormProps {
  initialData?: Partial<ViaticosData>;
  readOnly?: boolean;
  onSubmit: (data: ViaticosData) => Promise<void>;
  isLoading?: boolean;
  ambito?: 'regional' | 'interregional';
  aplicaHotel?: boolean;
  aplicaAlimentacion?: boolean;
  municipioDestino?: string | null;
  plantaPersonal: (PlantaPersonalData & { id: string })[];
  allViaticosData: any[];
}


export function ViaticosForm({ initialData, onSubmit, readOnly = false, isLoading = false, ...props }: ViaticosFormProps) {
    const { toast } = useToast();

    const [step, setStep] = useState(0);
    const [isSearching, setIsSearching] = useState(false);
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [alertInfo, setAlertInfo] = useState({ title: '', description: '' });
    
    const { ambito, aplicaHotel, aplicaAlimentacion, municipioDestino, plantaPersonal = [], allViaticosData = [] } = props;
    
    const form = useForm<ViaticosData>({
        resolver: zodResolver(ViaticosDataSchema),
        defaultValues: defaultFormValues,
        mode: 'onChange',
    });

    const { control, handleSubmit: handleHookSubmit, setValue, getValues, watch, trigger, reset, register, formState } = form;
    const { fields, append, remove } = useFieldArray({ control, name: "items" });
    
    const allLocationsOptions = useMemo(() => {
        if (!allViaticosData || allViaticosData.length === 0) return [];
        const uniqueMunicipios = [...new Set(allViaticosData.filter(item => item && item.municipio).map(item => item.municipio.trim().toUpperCase()))].sort();
        return uniqueMunicipios.map((m) => ({ label: m, value: m }));
    }, [allViaticosData]);
    
     useEffect(() => {
        if (plantaPersonal.length === 0 || allViaticosData.length === 0) return;

        async function loadInitialData() {
            setStep(0);
            let initialValues = { ...defaultFormValues };
    
            const user = auth.currentUser;
            if (user && !initialData) {
                const profile = await getUserProfile(user.uid);
                if (profile) {
                    initialValues = {
                        ...initialValues,
                        nombreTrabajador: profile.displayName || '',
                        documentoIdentidad: profile.documentoIdentidad || '',
                        cargo: profile.cargo || '',
                        dependencia: profile.dependencia || '',
                        regional: profile.regional?.toUpperCase() || '',
                        nombreSuperior: profile.nombreSuperior || '',
                        cargoSuperior: profile.cargoSuperior || '',
                        ciudadMunicipio: profile.location?.toUpperCase() || '',
                        firmaSolicitanteNombre: profile.displayName || '',
                    };
                }
            }
            
            if (initialData) {
                 initialValues = { ...initialValues, ...initialData };
            }
    
            if (!initialValues.items || initialValues.items.length === 0) {
                 initialValues.items = [{
                    ...defaultFormValues.items[0],
                }];
            }
            
            initialValues.items[0].origen = initialValues.ciudadMunicipio || '';
            initialValues.items[0].destino = municipioDestino?.toUpperCase() || '';
    
            reset(initialValues);
        }
        loadInitialData();
    }, [initialData, reset, municipioDestino, plantaPersonal, allViaticosData]);

     useEffect(() => {
        const subscription = watch((value, { name }) => {
            if (name === 'ciudadMunicipio') {
                setValue('items.0.origen', value.ciudadMunicipio || '');
            }
        });
        return () => subscription.unsubscribe();
     }, [watch, setValue]);
  
  const nextStep = async () => {
    const fieldsToValidate = stepsFields[step];
    const isValid = fieldsToValidate.length > 0
      ? await trigger(fieldsToValidate as any, { shouldFocus: true })
      : true;
    if (isValid) {
      setStep(prev => Math.min(prev + 1, 2));
    }
  };
  const prevStep = () => setStep(prev => Math.max(prev - 1, 0));
  const goToStep = async (targetStep: number) => {
    if (targetStep > step) {
        const fieldsToValidate = stepsFields.slice(0, targetStep).flat();
        const isValid = await trigger(fieldsToValidate as any);
        if (isValid) setStep(targetStep);
    } else {
        setStep(targetStep);
    }
  };

  const stepsFields: (keyof ViaticosData)[][] = [
      ['nombreTrabajador', 'documentoIdentidad', 'cargo', 'dependencia', 'nombreSuperior', 'cargoSuperior', 'ciudadMunicipio', 'regional', 'descripcion'],
      ['items', 'valorEnLetras'],
      ['firmaSolicitanteNombre', 'firmaSolicitanteFirma'],
  ];

  const regionOptions = useMemo(() => regions.filter(r => r.slug !== 'general').flatMap(region => region.subRegions ? region.subRegions.map(sub => ({ label: sub.name, value: sub.name.toUpperCase() })) : { label: region.name, value: region.name.toUpperCase() }), []);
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
          toast({ title: "Datos Encontrados", description: "La información del solicitante ha sido actualizada." });
      } else { 
          setAlertInfo({ title: "No encontrado", description: "No se encontró un registro con ese documento." });
          setIsAlertOpen(true);
      }
  };
  
  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => { if (event.key === 'Enter') { event.preventDefault(); handleSearchByCedula(); } };
  
   const handleCalculateTotals = useCallback(() => {
    const items = getValues('items') || [];
    if (items.length === 0) return;

    const updatedItems = items.map((item, index) => {
        const newItem = { ...item };
        const rates = getViaticoRates(item.origen || '', item.destino || '');
        const originCity = getValues('ciudadMunicipio');

        let days = 0;
        if (item.fechaSalida && item.fechaRetorno) {
            const start = new Date(item.fechaSalida);
            const end = new Date(item.fechaRetorno);
            if (isValid(start) && isValid(end) && end >= start) {
                days = differenceInCalendarDays(end, start);
            }
        }
        
        const isReturnToOrigin = item.destino?.toUpperCase() === originCity?.toUpperCase();

        // Transporte Intermunicipal: Apply half for there, half for back if round trip
        newItem.transporteIntermunicipal = (rates?.[2] || 0) * (isReturnToOrigin ? 1 : 1);
        
        // Viáticos sin pernoctar: only on the way back.
        if (isReturnToOrigin && days === 0) {
             newItem.viaticosSinPernotar = rates?.[1] || 0;
        } else {
            newItem.viaticosSinPernotar = 0;
        }

        if (days === 0) { // Same-day trip
            newItem.alimentacion = 0;
            newItem.transporteUrbano = 0;
            newItem.viaticoPernoctado = 0;
        } else { // Multi-day trip
            const hubCity = item.destino?.toUpperCase() || '';
            const isHubDestination = ["CARTAGENA", "BARRANQUILLA", "SANTA MARTA", "MONTERIA", "SINCELEJO", "EL CARMEN DE BOLIVAR", "MAGANGUE"].includes(hubCity);
            const dailyFoodRate = (alimentacionData.find(d => d.ciudad === (isHubDestination ? hubCity : 'MUNICIPIOS'))?.valorDiario || 30000);
            const dailyUrbanTransportRate = (transporteUrbanoData.find(d => d.ciudad === (isHubDestination ? hubCity : 'MUNICIPIOS'))?.valorDiario || 10000);
            
            const stayDays = Math.max(1, days);
            newItem.alimentacion = aplicaAlimentacion ? dailyFoodRate * stayDays : 0;
            newItem.transporteUrbano = dailyUrbanTransportRate * stayDays;
            newItem.viaticoPernoctado = aplicaHotel ? (rates?.[0] || 0) * days : 0;
        }
        return newItem;
    });

    setValue('items', updatedItems, { shouldDirty: true });
    toast({ title: "Cálculo Completo", description: "Se han actualizado los totales de los viáticos." });
  }, [getValues, setValue, toast, aplicaAlimentacion, aplicaHotel]);

  const handleAddTramo = () => {
      const lastItem = fields.length > 0 ? getValues(`items.${fields.length - 1}`) : null;
      const newStartDate = lastItem?.fechaRetorno ? new Date(lastItem.fechaRetorno) : new Date();
      const newEndDate = addDays(newStartDate, 1);
      const newOrigen = lastItem?.destino || '';
      append({ fechaSalida: newStartDate, fechaRetorno: newEndDate, origen: newOrigen, destino: '', transporteIntermunicipal: 0, transporteUrbano: 0, viaticoPernoctado: 0, viaticosSinPernotar: 0, alimentacion: 0 });
  };

  const handleFinalSubmit = (data: ViaticosData) => {
    if (readOnly || !onSubmit) return;
    onSubmit(data);
  };
  
  const stepsItems = [
    { id: 0, label: "Información General", icon: User },
    { id: 1, label: "Itinerario y Costos", icon: ClipboardCheck },
    { id: 2, label: "Firma del Solicitante", icon: FileSignature },
  ];

  return (
        <FormProvider {...form}>
            <form onSubmit={handleHookSubmit(handleFinalSubmit)} className="flex flex-col h-full">
                <div className="flex-grow grid grid-cols-1 md:grid-cols-4 gap-6 px-6 overflow-hidden">
                    <aside className="md:col-span-1 border-r pr-6">
                        <nav className="flex flex-col gap-1">
                           {stepsItems.map((s, index) => (
                               <Button
                                   key={s.id}
                                   type="button"
                                   variant={step === index ? 'secondary' : 'ghost'}
                                   className="justify-start gap-2 h-10"
                                   onClick={() => goToStep(index)}
                               >
                                   <s.icon className={cn("h-4 w-4", step === index ? "text-primary" : "text-muted-foreground")} />
                                   <span className={cn("font-semibold text-sm", step !== index && "font-normal")}>{s.label}</span>
                               </Button>
                           ))}
                        </nav>
                    </aside>
                    <main className="md:col-span-3 overflow-y-auto h-[60vh] pr-4">
                        <div className="space-y-6">
                            {step === 0 && (
                                <Card>
                                    <CardHeader><CardTitle className="text-base">Información del Solicitante</CardTitle></CardHeader>
                                    <CardContent className="space-y-4">
                                         <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                                            <FormField control={control} name="fecha" render={({ field }) => ( <FormItem className="flex flex-col"><FormLabel className="text-xs">Fecha Solicitud</FormLabel><DatePicker date={field.value ? new Date(field.value) : undefined} setDate={field.onChange} disabled={readOnly} /></FormItem> )} />
                                            <FormField control={control} name="nombreTrabajador" render={({ field }) => (<FormItem><FormLabel className="text-xs">Nombre del trabajador</FormLabel><FormControl><Input {...field} disabled={readOnly} className="text-xs h-9" /></FormControl><FormMessage /></FormItem>)} />
                                            <FormField control={control} name="documentoIdentidad" render={({ field }) => (<FormItem><FormLabel className="text-xs">Documento</FormLabel><div className="flex gap-2"><FormControl><Input {...field} onKeyDown={handleKeyDown} disabled={readOnly} className="text-xs h-9"/></FormControl><Button type="button" onClick={handleSearchByCedula} disabled={isSearching || readOnly} size="icon" className="h-9 w-9"><Search className="h-4 w-4" /></Button></div><FormMessage /></FormItem> )}/>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                            <FormField control={control} name="cargo" render={({ field }) => (<FormItem><FormLabel className="text-xs">Cargo</FormLabel><FormControl><Input {...field} disabled={readOnly} className="text-xs h-9"/></FormControl><FormMessage /></FormItem>)} />
                                            <FormField control={control} name="regional" render={({ field }) => ( <FormItem><FormLabel className="text-xs">Regional</FormLabel><Input value={field.value || ''} readOnly disabled className="bg-muted text-xs h-9"/></FormItem> )} />
                                            <FormField control={control} name="ciudadMunicipio" render={({ field }) => (<FormItem><FormLabel className="text-xs">Ciudad/Municipio Base</FormLabel><FormControl><Input {...field} disabled={readOnly} className="text-xs h-9"/></FormControl><FormMessage /></FormItem>)} />
                                            <FormField control={control} name="dependencia" render={({ field }) => (<FormItem><FormLabel className="text-xs">Dependencia/área</FormLabel><FormControl><Input {...field} readOnly className="bg-muted text-xs h-9"/></FormControl><FormMessage /></FormItem>)} />
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <FormField control={control} name="nombreSuperior" render={({ field }) => ( <FormItem><FormLabel className="text-xs">Nombre superior inmediato</FormLabel><Combobox options={superiorOptions} value={field.value || ''} onChange={field.onChange} placeholder="Seleccionar líder..." disabled={readOnly} /><FormMessage /></FormItem> )} />
                                            <FormField control={control} name="cargoSuperior" render={({ field }) => (<FormItem><FormLabel className="text-xs">Cargo del Superior</FormLabel><FormControl><Input {...field} readOnly className="bg-muted text-xs h-9"/></FormControl><FormMessage /></FormItem>)} />
                                        </div>
                                        <FormField control={control} name="descripcion" render={({ field }) => ( <FormItem><FormLabel className="text-xs">Descripción de la Actividad</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger className="text-xs h-9"><SelectValue placeholder="Seleccionar una descripción..." /></SelectTrigger></FormControl><SelectContent><ScrollArea className="h-[200px]">{viaticoDescriptionOptions.map(option => (<SelectItem key={option.label} value={option.value}>{option.label}</SelectItem>))}</ScrollArea></SelectContent></Select><FormMessage /></FormItem> )} />
                                        <FormField control={control} name="equipoSerial" render={({ field }) => (<FormItem><FormLabel className="text-xs">Serial del Equipo Principal (Opcional)</FormLabel><FormControl><Input {...field} placeholder="Para vincular el viático a un equipo" disabled={readOnly} className="text-xs h-9"/></FormControl><FormMessage /></FormItem>)} />
                                    </CardContent>
                                </Card>
                            )}
                            {step === 1 && (
                                <Card>
                                    <CardHeader><CardTitle className="text-base">Itinerario y Costos</CardTitle></CardHeader>
                                    <CardContent>
                                        <div className="space-y-4">
                                            {fields.map((field, index) => <ItineraryItem key={field.id} index={index} remove={remove} readOnly={!!readOnly} allLocationsOptions={allLocationsOptions}/>)}
                                        </div>
                                        {!readOnly && (
                                            <div className="flex flex-wrap gap-2 pt-4">
                                                <Button type="button" variant="outline" onClick={handleAddTramo} className="flex-1 text-xs h-9"><PlusCircle className="mr-2 h-4 w-4" /> Añadir Tramo</Button>
                                                <Button type="button" onClick={handleCalculateTotals} className="flex-1 text-xs h-9"><Calculator className="mr-2 h-4 w-4" /> Calcular Totales</Button>
                                            </div>
                                        )}
                                        <TotalDisplay />
                                    </CardContent>
                                </Card>
                            )}
                             {step === 2 && (
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-base">Firma del Solicitante</CardTitle>
                                        <CardDescription className="text-xs">Confirma la información de la solicitud con tu firma.</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <SignatureField 
                                            label="Firma del Solicitante"
                                            nameField={register('firmaSolicitanteNombre')}
                                            signatureFieldName="firmaSolicitanteFirma"
                                            control={control}
                                            isReadOnly={readOnly}
                                            isRequired
                                            ccField={null}
                                        />
                                    </CardContent>
                                </Card>
                            )}
                        </div>
                    </main>
                </div>
                
                <DialogFooter className="p-6 border-t flex justify-between">
                    <Button type="button" variant="outline" onClick={prevStep} disabled={step === 0}>
                        <ArrowLeft className="mr-2 h-4 w-4"/>
                        Anterior
                    </Button>
                    {step < 2 ? (
                        <Button type="button" onClick={nextStep}>
                            Siguiente <ArrowRight className="ml-2 h-4 w-4"/>
                        </Button>
                    ) : (
                       <Button size="lg" type="submit" disabled={isLoading || readOnly || !formState.isValid}>{isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}Guardar Solicitud</Button>
                    )}
                </DialogFooter>
                 <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle>{alertInfo.title}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {alertInfo.description}
                        </AlertDialogDescription>
                        </AlertDialogHeader>
                        <ShadcnAlertDialogFooter>
                        <AlertDialogAction onClick={() => setIsAlertOpen(false)}>Cerrar</AlertDialogAction>
                        </ShadcnAlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </form>
        </FormProvider>
  );
}

```