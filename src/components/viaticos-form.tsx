
"use client";

import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { useForm, useFieldArray, Controller, FormProvider, useFormContext, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ViaticosDataSchema, type ViaticosData, type PlantaPersonalData, type ViaticoItem } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { PlusCircle, Save, Trash2, Loader2, Search, X, Calculator, ArrowRight, ArrowLeft, User, FileText, FileSignature, ClipboardCheck, AlertTriangle, Hotel, Utensils, Bus, CheckCircle, Pencil, Plane as PlaneIcon } from 'lucide-react';
import { format, differenceInCalendarDays, addDays, isValid, isSameDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { numberToWords, formatCurrency } from '@/lib/utils';
import { useToast } from "@/hooks/use-toast";
import { getUserProfile } from '@/lib/actions/users';
import { findPersonalByCedula } from '@/lib/actions/planta-personal';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { regions } from '@/lib/regional-data';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from "@/components/ui/scroll-area";
import { SignatureField } from './signature-field';
import { DatePicker } from './ui/date-picker';
import { viaticoDescriptionOptions, getViaticoRates, alimentacionData, transporteUrbanoData } from '@/lib/viaticos-data';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle, AlertDialogFooter as ShadcnAlertDialogFooter, AlertDialogTrigger } from "./ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, DialogClose } from './ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Label } from './ui/label';
import { useRouter } from 'next/navigation';
import { Checkbox } from './ui/checkbox';
import StepsTop from '@/components/ui/StepsTop';
import { z } from 'zod';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './ui/card';

const ItemCalculator = React.memo(({ index, calculateRates }: { index: number; calculateRates: (index: number) => void; }) => {
    const { watch } = useFormContext<ViaticosData>();

    const itemValues = watch(`items.${index}`);
    const tripBenefits = watch('items.0');
    
    // Stable dependencies for the effect
    const dependencies = useMemo(() => [
        itemValues?.origen,
        itemValues?.destino,
        itemValues?.fechaSalida,
        itemValues?.fechaRetorno,
        tripBenefits?.aplicaHotel,
        tripBenefits?.aplicaAlimentacion,
        tripBenefits?.aplicaTransporte,
        tripBenefits?.aplicaViaticoSinPernotar,
        tripBenefits?.aplicaTransporteAereo,
        index,
    ], [
        itemValues?.origen,
        itemValues?.destino,
        itemValues?.fechaSalida,
        itemValues?.fechaRetorno,
        tripBenefits?.aplicaHotel,
        tripBenefits?.aplicaAlimentacion,
        tripBenefits?.aplicaTransporte,
        tripBenefits?.aplicaViaticoSinPernotar,
        tripBenefits?.aplicaTransporteAereo,
        index
    ]);


    useEffect(() => {
        calculateRates(index);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, dependencies);

    return null;
});
ItemCalculator.displayName = 'ItemCalculator';


const ViaticosFormSchema = ViaticosDataSchema.refine(data => {
    if (data.items.some(item => item.aplicaHotel)) {
        const hasPernoctado = data.items.some(item => (item.viaticoPernoctado || 0) > 0);
        if (!hasPernoctado) {
            return false;
        }
    }
    return true;
}, {
    message: "Si se aplica hotel, al menos un item debe tener valor en 'Viático Pernoctado'.",
    path: ["items"],
});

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
    items: [{ fechaSalida: new Date(), fechaRetorno: new Date(), origen: '', destino: '', transporteIntermunicipal: 0, transporteUrbano: 0, viaticoPernoctado: 0, viaticosSinPernotar: 0, alimentacion: 0, aplicaHotel: false, aplicaAlimentacion: false, aplicaTransporte: false, aplicaViaticoSinPernotar: false, aplicaTransporteAereo: false }],
    valorEnLetras: '',
    firmaSolicitanteNombre: '',
    status: 'Pendiente',
    firmaSolicitanteFirma: '',
    firmaAutorizaFirma: '',
    firmaAutorizaNombre: '',
    equipoSerial: '',
};

interface ViaticosFormProps {
  initialData?: Partial<ViaticosData>;
  readOnly?: boolean;
  onSubmit?: (data: ViaticosData) => Promise<void>;
  isLoading?: boolean;
  ambito?: 'regional' | 'interregional';
  aplicaHotel?: boolean;
  aplicaAlimentacion?: boolean;
  aplicaTransporte?: boolean;
  aplicaViaticoSinPernotar?: boolean;
  municipioDestino?: string | null;
  descripcion?: string | null;
  fechaSalida?: string | null;
  fechaRetorno?: string | null;
  sourceTaskId?: string | null;
  plantaPersonal: (PlantaPersonalData & { id: string })[];
  allViaticosData: any[];
}


const Step1 = ({ nextStep, allViaticosData, ambito }: { nextStep: () => void; allViaticosData: any[], ambito?: 'regional' | 'interregional' }) => {
    const { getValues, setValue, watch, trigger, control } = useFormContext<ViaticosData>();
    
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [alertInfo, setAlertInfo] = useState({ title: '', description: '' });

    const toggleBenefit = (benefit: keyof ViaticoItem) => {
        const items = getValues('items');
        const firstItemValue = getValues(`items.0.${benefit}`);
        items.forEach((_, index) => {
            const key = `items.${index}.${benefit}` as const;
            setValue(key, !firstItemValue, { shouldDirty: true, shouldValidate: true });
        });
    };

    const municipioOptions = useMemo(() => {
        if (ambito === 'interregional') {
            return ['CARTAGENA', 'BARRANQUILLA', 'SANTA MARTA', 'MONTERIA', 'SINCELEJO', 'EL CARMEN DE BOLIVAR', 'MAGANGUE']
                .sort()
                .map(m => ({ label: m, value: m }));
        }
        const uniqueMunicipios = [...new Set(allViaticosData.map(item => item.municipio?.trim()).filter(Boolean))];
        return uniqueMunicipios.sort().map(m => ({ label: m, value: m }));
    }, [allViaticosData, ambito]);

    const validateStep = useCallback(async () => {
        const isValid = await trigger(['items.0.destino', 'items.0.fechaSalida', 'items.0.fechaRetorno', 'descripcion']);
        if (!isValid) {
            setAlertInfo({ title: 'Formulario Incompleto', description: 'Por favor, completa los campos requeridos en el Paso 1 antes de continuar.' });
            setIsAlertOpen(true);
            return false;
        }
        return true;
    }, [trigger]);

    const handleNext = async () => {
        const isValid = await validateStep();
        if (isValid) {
            nextStep();
        }
    }
    
    const isButtonDisabled = false;

    const benefitKeys: (keyof ViaticoItem)[] = ['aplicaHotel', 'aplicaAlimentacion', 'aplicaTransporte', 'aplicaTransporteAereo', 'aplicaViaticoSinPernotar'];
    const icons: Record<string, React.ElementType> = { aplicaHotel: Hotel, aplicaAlimentacion: Utensils, aplicaTransporte: Bus, aplicaTransporteAereo: PlaneIcon, aplicaViaticoSinPernotar: CheckCircle };
    const names: Record<string, string> = { aplicaHotel: 'Hospedaje', aplicaAlimentacion: 'Alimentación', aplicaTransporte: ambito === 'interregional' ? 'T. Interregional' : 'T. Intermunicipal', aplicaTransporteAereo: 'Aéreo', aplicaViaticoSinPernotar: 'Sin Pernotar' };


    return (
      <div className="main-wrapper">
        <h2 style={{marginTop:0, color:'var(--mutual-dark)'}}>Diligenciar Solicitud de Viático {ambito === 'interregional' && 'Interregional'}</h2>
    
        <div className="data-header">
            <div className="data-item"><label>Colaborador</label><span>{watch('nombreTrabajador') || 'N/A'}</span></div>
            <div className="data-item"><label>Cargo</label><span>{watch('cargo') || 'N/A'}</span></div>
            <div className="data-item"><label>Regional</label><span>{watch('regional') || 'N/A'}</span></div>
            <div className="data-item"><label>Aprobador</label><span>{watch('nombreSuperior') || 'N/A'}</span></div>
        </div>

        <div className="fila-configuracion">
             <div className="grupo-input">
                <label>Actividad a Realizar</label>
                 <div className="input-wrapper">
                    <FormField control={control} name="descripcion" render={({ field }) => (
                         <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Buscar actividad..." />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {viaticoDescriptionOptions.map(option => (
                                <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                    )} />
                </div>
            </div>
             <div className="grupo-input">
                <label>Municipio de Destino</label>
                <div className="input-wrapper">
                    <FormField control={control} name="items.0.destino" render={({ field }) => (
                         <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Seleccionar municipio..." />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                <ScrollArea className="h-[200px]">
                                {municipioOptions.map(option => (
                                    <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                ))}
                                </ScrollArea>
                            </SelectContent>
                          </Select>
                    )} />
                </div>
            </div>
            <div className="grupo-input">
                <label>Llegada al Destino</label>
                <FormField control={control} name="items.0.fechaSalida" render={({ field }) => ( <DatePicker date={field.value} setDate={field.onChange} disabled={{before: new Date()}} /> )} />
            </div>
            <div className="grupo-input">
                <label>Salida del Destino</label>
                <FormField control={control} name="items.0.fechaRetorno" render={({ field }) => ( <DatePicker date={field.value} setDate={field.onChange} disabled={{before: watch('items.0.fechaSalida') || new Date()}} /> )} />
            </div>
        </div>


        <div className="seccion-beneficios-pro">
            <label className="titulo-seccion">Seleccione los beneficios de la solicitud:</label>
            <div className="grid-beneficios">
                {benefitKeys.map(key => {
                    const Icon = icons[key];
                    const label = names[key];
                    if (key === 'aplicaTransporteAereo' && ambito !== 'interregional') return null;

                    return (
                        <label key={key} className="tarjeta-selector">
                            <input type="checkbox" checked={watch(`items.0.${key}`)} onChange={() => toggleBenefit(key)} />
                            <div className="contenido-tarjeta"><div className="icono-flotante"><Icon /></div><span className="titulo-tarjeta">{label}</span><div className="check-estado">✓</div></div>
                        </label>
                    )
                })}
            </div>
        </div>
        
         <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{alertInfo.title}</AlertDialogTitle>
                    <AlertDialogDescription>
                        {alertInfo.description}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <ShadcnAlertDialogFooter>
                    <AlertDialogAction onClick={() => setIsAlertOpen(false)}>Entendido</AlertDialogAction>
                </ShadcnAlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>

        <div className="footer-nav">
            <button type="button" className="btn-back" style={{visibility: 'hidden'}}> </button>
            <button type="button" className="btn-next" onClick={handleNext} disabled={isButtonDisabled}>
                Continuar al Itinerario ➔
            </button>
        </div>
      </div>
    );
};


const Step2 = ({ prevStep, nextStep, allViaticosData, ambito }: { prevStep: () => void; nextStep: () => void; allViaticosData: any[], ambito?: 'regional' | 'interregional' }) => {
    const { control, watch, setValue, getValues, trigger } = useFormContext<ViaticosData>();
    const { fields, append, remove } = useFieldArray({ control, name: "items" });
    const { toast } = useToast();

    const calculateAndSetRates = useCallback((index: number) => {
        const item = getValues(`items.${index}`);
        const tripBenefits = getValues('items.0');
        const homeBase = getValues('items.0.origen');
        const allItems = getValues('items');
        const isLastLeg = index === allItems.length - 1;
    
        if (!item || !item.origen || !item.destino || !item.fechaSalida || !item.fechaRetorno || !tripBenefits) {
            return;
        }
    
        const fSalida = new Date(item.fechaSalida);
        const fRetorno = new Date(item.fechaRetorno);
    
        if (!isValid(fSalida) || !isValid(fRetorno) || fRetorno < fSalida) {
            // Do not clear fields if dates are invalid during editing
            return;
        }
        
        const rates = getViaticoRates(item.origen, item.destino, allViaticosData);
        const noches = Math.max(0, differenceInCalendarDays(fRetorno, fSalida));
        const diasDeViaje = noches + 1;
        const esViajeDeUnDia = isSameDay(fSalida, fRetorno);
        const isReturnToHub = homeBase && item.destino && item.destino.trim().toUpperCase() === homeBase.trim().toUpperCase();
        
        // Transporte Intermunicipal: Dividido entre 2 por cada tramo.
        const transporteIntermunicipal = (tripBenefits.aplicaTransporte && rates?.transporte) ? rates.transporte / 2 : 0;
        
        // Viático Pernoctado: Basado en noches.
        const viaticoPernoctado = (tripBenefits.aplicaHotel && noches > 0) ? (rates?.pernoctado || 0) * noches : 0;
        
        // Viático Sin Pernotar: Solo para viajes de un día de regreso al hub.
        let viaticosSinPernotar = 0;
        if (tripBenefits.aplicaViaticoSinPernotar && esViajeDeUnDia && isReturnToHub) {
            viaticosSinPernotar = 30000;
        } else if (tripBenefits.aplicaViaticoSinPernotar && esViajeDeUnDia) {
             viaticosSinPernotar = rates?.sinPernotar || 0;
        }
        
        // Alimentación: No aplica en el tramo de regreso al origen.
        const shouldCalculateAlimentacion = !isReturnToHub;
        const alimentacion = (tripBenefits.aplicaAlimentacion && diasDeViaje > 0 && shouldCalculateAlimentacion)
            ? (alimentacionData.find(t => t.ciudad.toUpperCase() === item.destino?.toUpperCase())?.valorDiario || 30000) * diasDeViaje
            : 0;

        // Transporte Urbano: No aplica en el último tramo del viaje.
        const shouldCalculateUrbanTransport = !isLastLeg;
        const tarifaUrbano = transporteUrbanoData.find(t => t.ciudad.toUpperCase() === item.destino?.toUpperCase())?.valorDiario || 10000;
        const transporteUrbano = (tripBenefits.aplicaTransporte && diasDeViaje > 0 && shouldCalculateUrbanTransport) ? (tarifaUrbano * diasDeViaje) : 0;
        
        // Update form values
        setValue(`items.${index}.transporteIntermunicipal`, transporteIntermunicipal, { shouldDirty: true });
        setValue(`items.${index}.transporteUrbano`, transporteUrbano, { shouldDirty: true });
        setValue(`items.${index}.viaticoPernoctado`, viaticoPernoctado, { shouldDirty: true });
        setValue(`items.${index}.viaticosSinPernotar`, viaticosSinPernotar, { shouldDirty: true });
        setValue(`items.${index}.alimentacion`, alimentacion, { shouldDirty: true });
    
    }, [getValues, setValue, allViaticosData]);
    
    const handleDestinoChange = (newDestino: string, index: number) => {
        setValue(`items.${index}.destino`, newDestino, { shouldValidate: true });

        const firstLegOrigin = getValues('items.0.origen');
        
        if (firstLegOrigin && newDestino && newDestino.trim().toUpperCase() === firstLegOrigin.trim().toUpperCase()) {
            const currentDepartureDate = getValues(`items.${index}.fechaSalida`);
            if (currentDepartureDate) {
                const newReturnDate = new Date(currentDepartureDate);
                setValue(`items.${index}.fechaRetorno`, newReturnDate, { shouldValidate: true });
                
                toast({
                    title: "Viaje de regreso detectado",
                    description: "La fecha de retorno se ha ajustado para el mismo día.",
                });
            }
        }
    };


    const handleAddEscala = useCallback(() => {
        const currentItems = getValues('items');
        if (!currentItems || currentItems.length === 0) return;
        const lastItem = currentItems[currentItems.length - 1];
        
        append({ 
            origen: lastItem.destino, 
            destino: '',
            fechaSalida: lastItem.fechaRetorno ? new Date(lastItem.fechaRetorno) : new Date(), 
            fechaRetorno: lastItem.fechaRetorno ? addDays(new Date(lastItem.fechaRetorno), 1) : addDays(new Date(), 1),
            transporteIntermunicipal: 0,
            transporteUrbano: 0,
            viaticoPernoctado: 0,
            viaticosSinPernotar: 0,
            alimentacion: 0,
            aplicaHotel: lastItem.aplicaHotel,
            aplicaAlimentacion: lastItem.aplicaAlimentacion,
            aplicaTransporte: lastItem.aplicaTransporte,
            aplicaViaticoSinPernotar: lastItem.aplicaViaticoSinPernotar,
            aplicaTransporteAereo: lastItem.aplicaTransporteAereo,
        });
    }, [getValues, append]);

    const items = watch('items');

    const totalGeneral = React.useMemo(() => {
        if (!items) return 0;
        return items.reduce((acc, item) => acc + ((Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0)), 0);
    }, [items]);

    const municipioOptions = useMemo(() => {
        const uniqueMunicipios = [...new Set(allViaticosData.map(item => item.municipio?.trim()).filter(Boolean))];
        return uniqueMunicipios.sort().map(m => ({ label: m, value: m }));
    }, [allViaticosData]);
    
    return (
        <div className="main-wrapper">
            <h2 style={{marginTop:0, color:'var(--mutual-dark)'}}>Itinerario y Costos</h2>
            <div className="itinerary-container space-y-4">
                {fields.map((field, index) => {
                    const item = items[index];
                    const rowTotal = (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0);
                    return (
                        <Card key={field.id} className="bg-muted/30">
                            <ItemCalculator index={index} calculateRates={calculateAndSetRates} />
                            <CardHeader className="flex flex-row items-center justify-between py-3 px-4">
                                <CardTitle className="text-base">Tramo #{index + 1}</CardTitle>
                                {index > 0 && <Button type="button" variant="ghost" size="icon" className="text-destructive h-7 w-7" onClick={() => remove(index)}><Trash2 className="h-4 w-4" /></Button>}
                            </CardHeader>
                            <CardContent className="p-4 pt-0">
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                                    <FormField control={control} name={`items.${index}.origen`} render={({ field: formField }) => (<FormItem><FormLabel className="text-xs">Origen</FormLabel><FormControl><Input {...formField} /></FormControl></FormItem> )} />
                                    <FormField control={control} name={`items.${index}.destino`} render={({ field: formField }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs">Destino</FormLabel>
                                            <Select onValueChange={(value) => handleDestinoChange(value, index)} value={formField.value || ''}>
                                                <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar municipio..." /></SelectTrigger></FormControl>
                                                <SelectContent>
                                                    <ScrollArea className="h-[200px]">
                                                    {municipioOptions.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
                                                    </ScrollArea>
                                                </SelectContent>
                                            </Select>
                                        </FormItem>
                                    )} />
                                    <FormField control={control} name={`items.${index}.fechaSalida`} render={({ field: formField }) => ( <FormItem className="flex flex-col"><FormLabel className="text-xs">Fecha Salida</FormLabel><DatePicker date={formField.value} setDate={formField.onChange} /></FormItem> )} />
                                    <FormField control={control} name={`items.${index}.fechaRetorno`} render={({ field: formField }) => ( <FormItem className="flex flex-col"><FormLabel className="text-xs">Fecha Retorno</FormLabel><DatePicker date={formField.value} setDate={formField.onChange} disabled={{ before: watch(`items.${index}.fechaSalida`) || new Date() }} /></FormItem> )} />
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-3 border-t">
                                    <FormField control={control} name={`items.${index}.transporteIntermunicipal`} render={({ field: formField }) => ( <FormItem><FormLabel className="text-xs">T. Intermunicipal</FormLabel><FormControl><Input type="number" {...formField} onChange={e => formField.onChange(Number(e.target.value))} /></FormControl></FormItem> )} />
                                    <FormField control={control} name={`items.${index}.transporteUrbano`} render={({ field: formField }) => ( <FormItem><FormLabel className="text-xs">T. Urbano</FormLabel><FormControl><Input type="number" {...formField} onChange={e => formField.onChange(Number(e.target.value))} /></FormControl></FormItem> )} />
                                    <FormField control={control} name={`items.${index}.viaticoPernoctado`} render={({ field: formField }) => ( <FormItem><FormLabel className="text-xs">V. Pernoctado</FormLabel><FormControl><Input type="number" {...formField} onChange={e => formField.onChange(Number(e.target.value))} /></FormControl></FormItem> )} />
                                    <FormField control={control} name={`items.${index}.viaticosSinPernotar`} render={({ field: formField }) => ( <FormItem><FormLabel className="text-xs">V. sin Pernotar</FormLabel><FormControl><Input type="number" {...formField} onChange={e => formField.onChange(Number(e.target.value))} /></FormControl></FormItem> )} />
                                    <FormField control={control} name={`items.${index}.alimentacion`} render={({ field: formField }) => ( <FormItem><FormLabel className="text-xs">Alimentación</FormLabel><FormControl><Input type="number" {...formField} onChange={e => formField.onChange(Number(e.target.value))} /></FormControl></FormItem> )} />
                                </div>
                            </CardContent>
                             <CardFooter className="bg-muted/50 p-3 flex justify-end">
                                <div className="flex items-baseline gap-2">
                                    <span className="text-sm font-medium text-muted-foreground">Total Tramo:</span>
                                    <span className="text-lg font-bold">{formatCurrency(rowTotal)}</span>
                                </div>
                            </CardFooter>
                        </Card>
                    )
                })}
            </div>
            <div className="mt-4 flex justify-between items-center">
                <Button type="button" variant="outline" onClick={handleAddEscala}><PlusCircle className="mr-2 h-4 w-4" /> Agregar Tramo</Button>
                 <div className="text-right">
                    <p className="text-sm text-muted-foreground">Total Acumulado</p>
                    <p className="text-2xl font-bold">{formatCurrency(totalGeneral)}</p>
                </div>
            </div>
            <div className="footer-nav">
                <button type="button" className="btn-back" onClick={prevStep}>Volver</button>
                <button type="button" className="btn-next" onClick={nextStep}>Ir a Firmas</button>
            </div>
        </div>
    );
};

const Step3 = ({ prevStep, isLoading }: { prevStep: () => void, isLoading: boolean }) => {
    const { control, watch, setValue, formState } = useFormContext<ViaticosData>();
    const items = watch('items');

    const totalGeneral = useMemo(() => {
        if (!items) return 0;
        return items.reduce((acc, item) => acc + ((Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0)), 0);
    }, [items]);

    useEffect(() => {
        if (totalGeneral >= 0) {
            const totalEnLetras = numberToWords(totalGeneral) + ' PESOS M/CTE';
            setValue('valorEnLetras', totalEnLetras.toUpperCase(), { shouldValidate: true });
        }
    }, [totalGeneral, setValue]);
    
    return (
        <div className="main-wrapper">
            <h2 style={{ marginTop: 0, color: 'var(--mutual-dark)' }}>Resumen y Firmas</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                <div className="space-y-4">
                    <div className="total-section justify-start">
                        <div className="total-box">
                            <small>Total a Pagar</small>
                            <h2>{formatCurrency(totalGeneral)}</h2>
                        </div>
                    </div>
                    <FormField control={control} name="valorEnLetras" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Valor en Letras</FormLabel>
                            <FormControl>
                                <Textarea {...field} rows={2} readOnly className="bg-muted" />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )} />
                </div>
                <div className="space-y-4">
                    <SignatureField label="Firma del Solicitante" nameFieldName="firmaSolicitanteNombre" signatureFieldName="firmaSolicitanteFirma" control={control} isRequired />
                </div>
            </div>
            <div className="footer-nav">
                <button type="button" className="btn-back" onClick={prevStep}>Volver</button>
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button type="button" className="btn-submit" disabled={isLoading}>
                            <Save className="mr-2 h-4 w-4" /> Finalizar y Guardar
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>¿Confirmar y Guardar Solicitud?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Una vez guardada, la solicitud será enviada para su aprobación. ¿Deseas continuar?
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <ShadcnAlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction type="submit" form="viaticos-form" disabled={isLoading}>
                                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                                Confirmar y Enviar
                            </AlertDialogAction>
                        </ShadcnAlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </div>
    );
};

export function ViaticosForm({ initialData, onSubmit, readOnly = false, isLoading = false, plantaPersonal = [], allViaticosData = [], ambito, municipioDestino, descripcion, fechaSalida, fechaRetorno, sourceTaskId, aplicaHotel, aplicaAlimentacion, aplicaTransporte, aplicaViaticoSinPernotar }: ViaticosFormProps) {
    const [step, setStep] = useState(0);
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [alertInfo, setAlertInfo] = useState({ title: '', description: '' });
    
    const form = useForm<ViaticosData>({ resolver: zodResolver(ViaticosFormSchema), defaultValues: defaultFormValues, mode: 'onChange' });
    const { trigger, handleSubmit: handleHookSubmit, getValues, setValue, reset, control, watch } = form;
    
    const [currentUser, setCurrentUser] = useState<User | null>(null);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, user => setCurrentUser(user));
        return () => unsubscribe();
    }, []);

    useEffect(() => {
      const loadInitialData = async () => {
        let loadedProfileData: Partial<ViaticosData> = {};
        const isNewForm = !initialData || Object.keys(initialData).length === 0;
  
        if (isNewForm) {
            if (currentUser) {
                const profile = await getUserProfile(currentUser.uid);
                if (profile) {
                    const plantaInfo = plantaPersonal.find(p => p.correo?.toLowerCase() === profile.email?.toLowerCase());
                    const superiorInfo = plantaPersonal.find(p => `${p.nombres || ''} ${p.apellidos || ''}`.trim() === profile.nombreSuperior?.trim());
          
                    loadedProfileData = {
                      nombreTrabajador: profile.displayName || '',
                      documentoIdentidad: profile.documentoIdentidad || '',
                      cargo: plantaInfo?.descripcion_cargo || profile.cargo || '',
                      dependencia: plantaInfo?.nombre_centro_costo || profile.dependencia || '',
                      nombreSuperior: profile.nombreSuperior || '',
                      cargoSuperior: superiorInfo?.descripcion_cargo || profile.cargoSuperior || '',
                      ciudadMunicipio: profile.location || '',
                      regional: plantaInfo?.nombre_centro_costo || profile.regional || '',
                      firmaSolicitanteNombre: profile.displayName || '',
                      items: [{ ...(defaultFormValues.items![0]), origen: profile.location || '' }],
                    };
                }
            }
        } else {
            loadedProfileData = {
              ...initialData,
              fecha: initialData.fecha ? new Date(initialData.fecha) : new Date(),
              items: initialData.items?.map(item => ({
                  ...item,
                  fechaSalida: item.fechaSalida ? new Date(item.fechaSalida) : new Date(),
                  fechaRetorno: item.fechaRetorno ? new Date(item.fechaRetorno) : new Date(),
              }))
            };
        }
    
        const finalData = {
          ...defaultFormValues,
          ...loadedProfileData,
        };
  
        if (isNewForm) {
            if(municipioDestino && finalData.items) finalData.items[0].destino = municipioDestino;
            if(descripcion) finalData.descripcion = descripcion;
            if(fechaSalida && isValid(new Date(fechaSalida)) && finalData.items) finalData.items[0].fechaSalida = new Date(fechaSalida);
            if(fechaRetorno && isValid(new Date(fechaRetorno)) && finalData.items) finalData.items[0].fechaRetorno = new Date(fechaRetorno);
            if(finalData.items){
                finalData.items[0].aplicaHotel = aplicaHotel;
                finalData.items[0].aplicaAlimentacion = aplicaAlimentacion;
                finalData.items[0].aplicaTransporte = aplicaTransporte;
                finalData.items[0].aplicaViaticoSinPernotar = aplicaViaticoSinPernotar;
            }
            if (sourceTaskId) {
                finalData.sourceTaskId = sourceTaskId;
            }
        }
        
        reset(finalData as ViaticosData);
      };
    
      loadInitialData();
    }, [initialData, reset, plantaPersonal, currentUser, municipioDestino, descripcion, fechaSalida, fechaRetorno, sourceTaskId, aplicaHotel, aplicaAlimentacion, aplicaTransporte, aplicaViaticoSinPernotar]);

    const handleFinalSubmit = async (data: ViaticosData) => { 
        if (!readOnly && onSubmit) {
            const dataToSubmit = {
                ...data,
                fecha: data.fecha instanceof Date ? data.fecha.toISOString() : data.fecha,
                items: data.items.map(item => ({
                    ...item,
                    fechaSalida: item.fechaSalida instanceof Date ? item.fechaSalida.toISOString() : item.fechaSalida,
                    fechaRetorno: item.fechaRetorno instanceof Date ? item.fechaRetorno.toISOString() : item.fechaRetorno,
                }))
            };
            await onSubmit(dataToSubmit as unknown as ViaticosData);
        }
    };
    
    const stepsFields: (keyof ViaticosData | `items.0.${keyof ViaticoItem}`)[] = [
        'descripcion', 'items.0.destino', 'items.0.fechaSalida', 'items.0.fechaRetorno'
    ];
  
    const changeStep = async (newStep: number) => {
        if (newStep > step) {
            const isValid = await trigger(stepsFields);
            if (!isValid) {
                setAlertInfo({ title: 'Formulario Incompleto', description: 'Por favor, completa los campos requeridos en el Paso 1 antes de continuar.' });
                setIsAlertOpen(true);
                return;
            }
        }
        setStep(newStep);
    };
    
    return (
        <FormProvider {...form}>
            <form id="viaticos-form" onSubmit={handleHookSubmit(handleFinalSubmit)} className="flex-grow flex flex-col">
                <StepsTop paso={(step + 1) as 1 | 2 | 3} setPaso={(p) => setStep(p - 1)} />

                <div className="min-h-[500px] mt-6">
                    {step === 0 && <Step1 nextStep={() => changeStep(1)} allViaticosData={allViaticosData} ambito={ambito} />}
                    {step === 1 && <Step2 allViaticosData={allViaticosData} prevStep={() => changeStep(0)} nextStep={() => changeStep(2)} ambito={ambito} />}
                    {step === 2 && <Step3 prevStep={() => changeStep(1)} isLoading={isLoading || false} />}
                </div>
                 <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>{alertInfo.title}</AlertDialogTitle>
                            <AlertDialogDescription>
                                {alertInfo.description}
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <ShadcnAlertDialogFooter>
                            <AlertDialogAction onClick={() => setIsAlertOpen(false)}>Entendido</AlertDialogAction>
                        </ShadcnAlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </form>
        </FormProvider>
    );
}
