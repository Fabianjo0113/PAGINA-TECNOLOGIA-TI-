
"use client";

import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { useForm, useFieldArray, Controller, FormProvider, useFormContext, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ViaticosDataSchema, type ViaticosData, type PlantaPersonalData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { PlusCircle, Save, Trash2, Loader2, Search, X, Calculator, ArrowRight, ArrowLeft, User, FileText, FileSignature, ClipboardCheck, AlertTriangle, Hotel, Utensils, Bus, CheckCircle } from 'lucide-react';
import { format, differenceInCalendarDays, addDays, isValid } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn, numberToWords, formatCurrency } from '@/lib/utils';
import { useToast } from "@/hooks/use-toast";
import { getUserProfile, findPersonalByCedula } from '@/lib/actions';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { regions } from '@/lib/regional-data';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from "@/components/ui/scroll-area";
import { SignatureField } from './signature-field';
import { DatePicker } from './ui/date-picker';
import { Combobox } from './ui/combobox';
import { viaticoDescriptionOptions, getViaticoRates, alimentacionData, transporteUrbanoData } from '@/lib/viaticos-data';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle, AlertDialogFooter as ShadcnAlertDialogFooter } from "./ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { Switch } from './ui/switch';
import { Label } from './ui/label';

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

interface ViaticosFormProps {
  initialData?: Partial<ViaticosData>;
  readOnly?: boolean;
  onSubmit?: (data: ViaticosData) => Promise<void>;
  isLoading?: boolean;
  ambito?: 'regional' | 'interregional';
  aplicaHotel?: boolean;
  aplicaAlimentacion?: boolean;
  municipioDestino?: string | null;
  plantaPersonal: (PlantaPersonalData & { id: string })[];
  allViaticosData: any[];
}

const Step1 = ({ onSearch, isSearching, plantaPersonal }: { onSearch: () => void; isSearching: boolean; plantaPersonal: (PlantaPersonalData & { id: string })[] }) => {
    const { control, getValues, setValue, watch } = useFormContext<ViaticosData>();
    
    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          onSearch();
        }
    };
    
    const ambitoViaje = watch('ambitoViaje');
    const aplicaHotel = watch('aplicaHotel');
    const aplicaAlimentacion = watch('aplicaAlimentacion');
    const aplicaTransporte = watch('aplicaTransporte');
    const [dateValidationMessage, setDateValidationMessage] = useState<React.ReactNode>('');
    const [isDateError, setIsDateError] = useState(false);
    const [isCalendarPanelOpen, setIsCalendarPanelOpen] = useState(false);


    const superiorOptions = plantaPersonal.map(p => ({
        value: `${p.nombres || ''} ${p.apellidos || ''}`.trim(),
        label: `${p.nombres || ''} ${p.apellidos || ''}`.trim(),
    }));

    useEffect(() => {
        const superiorSeleccionado = plantaPersonal.find(p => `${p.nombres} ${p.apellidos}`.trim() === getValues('nombreSuperior'));
        if(superiorSeleccionado) {
            setValue('cargoSuperior', superiorSeleccionado.descripcion_cargo || '');
        }
    }, [watch('nombreSuperior'), plantaPersonal, setValue, getValues]);
    
     const toggleBenefit = (benefit: 'aplicaHotel' | 'aplicaAlimentacion' | 'aplicaTransporte') => {
        const currentValue = getValues(benefit);
        const newValue = !currentValue;
        setValue(benefit, newValue, { shouldValidate: true, shouldDirty: true });

        // Show panel if 'alimentacion' or 'hospedaje' is activated
        if ((benefit === 'aplicaAlimentacion' || benefit === 'aplicaHotel') && newValue) {
            setIsCalendarPanelOpen(true);
        } else if (!getValues('aplicaAlimentacion') && !getValues('aplicaHotel')) {
            setIsCalendarPanelOpen(false);
        }
    };

    const validateDates = () => {
        const fInicio = getValues('items.0.fechaSalida');
        const fRegreso = getValues('items.0.fechaRetorno');
        const destino = getValues('oficinaDestino');
        const rates = getViaticoRates('CIUDAD_ORIGEN', destino, []); // Assuming a placeholder for viaticosData
        const limiteDias = rates?.diasMaximos || 3; // Default limit

        if (fInicio && fRegreso && isValid(new Date(fInicio)) && isValid(new Date(fRegreso))) {
            const diasTotales = differenceInCalendarDays(new Date(fRegreso), new Date(fInicio)) + 1;
            const diasLiquidar = diasTotales - 1;

            if (diasTotales > limiteDias) {
                setIsDateError(true);
                setDateValidationMessage(<>⚠️ <strong>ADVERTENCIA:</strong> Has seleccionado {diasTotales} días. El límite para esta zona es de {limiteDias} días.</>);
            } else {
                setIsDateError(false);
                setDateValidationMessage(<>✅ Días Totales: {diasTotales} | <strong>A Liquidar (N-1): {diasLiquidar}</strong></>);
            }
        }
    };

    return (
        <div className="section">
            <div className="profile-banner">
                <div className="profile-item"><label>Colaborador</label><p>{watch('nombreTrabajador') || 'N/A'}</p></div>
                <div className="profile-item"><label>Documento</label><p>{watch('documentoIdentidad') || 'N/A'}</p></div>
                <div className="profile-item"><label>Cargo</label><p>{watch('cargo') || 'N/A'}</p></div>
                <div className="profile-item"><label>Regional</label><p>{watch('regional') || 'N/A'}</p></div>
                <div className="profile-item"><label>Aprobador</label><p>{watch('nombreSuperior') || 'N/A'}</p></div>
            </div>

            <div className="section-title" style={{ marginTop: '20px' }}>SELECCIONE LOS BENEFICIOS DE LA SOLICITUD</div>
             <div className="beneficios-grid">
                <div className={cn("beneficio-card", aplicaHotel && "active")} onClick={() => toggleBenefit('aplicaHotel')}>
                    <span className="icon">🏨</span>
                    <span className="title">Hospedaje</span>
                    <span className="desc">Aplica según pernocta</span>
                    <div className="budget-bar"></div>
                </div>
                <div className={cn("beneficio-card", aplicaAlimentacion && "active", isDateError && "exceeded")} onClick={() => toggleBenefit('aplicaAlimentacion')}>
                    <span className="icon">🍽️</span>
                    <span className="title">Alimentación</span>
                    <span className="desc">Regla N-1 días</span>
                    <div className={cn("budget-bar", isDateError && "warning")}></div>
                </div>
                <div className={cn("beneficio-card", aplicaTransporte && "active")} onClick={() => toggleBenefit('aplicaTransporte')}>
                    <span className="icon">🚌</span>
                    <span className="title">T. Intermunicipal</span>
                    <span className="desc">Ruta 50% / Regreso 100%</span>
                    <div className="budget-bar"></div>
                </div>
            </div>

             {isCalendarPanelOpen && (
                <div id="panel-calendario" className="calendar-panel">
                    <div className="date-grid">
                        <FormField
                            control={control}
                            name="oficinaDestino"
                            render={({ field }) => (
                                <div>
                                    <label className="text-xs font-bold">Oficina Destino</label>
                                    <Combobox
                                        options={viaticoDescriptionOptions}
                                        value={field.value}
                                        onChange={(value) => {
                                            field.onChange(value);
                                            const selectedOption = viaticoDescriptionOptions.find(o => o.value === value);
                                            if (selectedOption) setValue('descripcion', selectedOption.value);
                                            validateDates();
                                        }}
                                        placeholder="Seleccionar destino..."
                                    />
                                </div>
                            )}
                        />
                         <FormField control={control} name="items.0.fechaSalida" render={({ field }) => (<FormItem><label className="text-xs font-bold">Fecha Salida</label><DatePicker date={field.value} setDate={(d) => { field.onChange(d); validateDates(); }} /></FormItem>)} />
                         <FormField control={control} name="items.0.fechaRetorno" render={({ field }) => (<FormItem><label className="text-xs font-bold">Fecha Regreso</label><DatePicker date={field.value} setDate={(d) => { field.onChange(d); validateDates(); }} /></FormItem>)} />
                    </div>
                     {dateValidationMessage && (
                        <div className={cn("alert-box", isDateError ? 'alert-error' : 'bg-blue-100 text-blue-800')}>
                            {dateValidationMessage}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};


const Step2 = ({ allViaticosData }: { allViaticosData: any[] }) => {
    const { control, getValues, setValue, watch } = useFormContext<ViaticosData>();
    const { fields, append, remove } = useFieldArray({ control, name: "items" });
    const { toast } = useToast();
    const [dateValidationMessage, setDateValidationMessage] = useState<React.ReactNode>('');

    const calculateTotals = useCallback(() => {
        const items = getValues().items;
        const total = items.reduce((acc, item) => {
            return acc + (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0);
        }, 0);
        setValue('valorEnLetras', `${numberToWords(total)} PESOS M/CTE`.toUpperCase());
    }, [getValues, setValue]);

    const watchedItems = watch('items');

     const summaryData = useMemo(() => {
        const items = watchedItems || [];
        const totals = items.reduce((acc, item) => {
            acc.intermunicipal += Number(item.transporteIntermunicipal) || 0;
            acc.urbano += Number(item.transporteUrbano) || 0;
            acc.alimentacion += Number(item.alimentacion) || 0;
            acc.pernoctado += Number(item.viaticoPernoctado) || 0;
            acc.sinPernotar += Number(item.viaticosSinPernotar) || 0;
            return acc;
        }, { intermunicipal: 0, urbano: 0, alimentacion: 0, pernoctado: 0, sinPernotar: 0 });

        const totalGeneral = Object.values(totals).reduce((sum, val) => sum + val, 0);

        return {
            ...totals,
            totalGeneral,
        };
    }, [watchedItems]);

    useEffect(() => {
        calculateTotals();
    }, [watchedItems, calculateTotals]);

    const validateAndRecalculate = (index: number) => {
        const item = getValues(`items.${index}`);
        const rates = getViaticoRates(item.origen, item.destino, allViaticosData);
        const diasMaximos = rates?.diasMaximos || 99;

        if (item.fechaSalida && item.fechaRetorno && item.destino) {
            const fInicio = new Date(item.fechaSalida);
            const fRegreso = new Date(item.fechaRetorno);
            if(isValid(fInicio) && isValid(fRegreso)) {
                const diasCalendario = differenceInCalendarDays(fRegreso, fInicio) + 1;
                
                if (diasCalendario > diasMaximos) {
                    setDateValidationMessage(<><AlertTriangle className="h-4 w-4" /> <strong>ADVERTENCIA:</strong> Has seleccionado {diasCalendario} días. El límite para esta ruta es de {diasMaximos} días.</>);
                } else {
                     const diasLiquidar = diasCalendario - 1;
                     setDateValidationMessage(<><CheckCircle className="h-4 w-4" /> Días Totales: {diasCalendario} | <strong>A Liquidar (N-1): {diasLiquidar} días.</strong></>);
                }
                recalculateCosts(index, rates);
            }
        }
    };
    
    const handleDateChange = (index: number, dateType: 'fechaSalida' | 'fechaRetorno', date: Date | undefined) => {
        if (!date) return;
        setValue(`items.${index}.${dateType}`, date);
        validateAndRecalculate(index);
    };

    const handleDestinationChange = (index: number, newDestination: string) => {
        setValue(`items.${index}.destino`, newDestination);
        validateAndRecalculate(index);
    };
    
    const recalculateCosts = (index: number, rates: ReturnType<typeof getViaticoRates>) => {
        const item = getValues(`items.${index}`);
        const esRegreso = item.destino.toUpperCase().trim() === (getValues('ciudadMunicipio') || '').toUpperCase().trim();
        const aplicaHotel = getValues('aplicaHotel') || false;
        
        if (rates && item.fechaSalida && item.fechaRetorno) {
            const diasCalendario = differenceInCalendarDays(new Date(item.fechaRetorno), new Date(item.fechaSalida)) + 1;
            const diasLiquidados = Math.max(0, diasCalendario - 1);

            const vInter = esRegreso ? (rates.transporte || 0) : (rates.transporte || 0) * 0.5;
            const vUrbano = esRegreso ? 0 : (transporteUrbanoData.find(t => t.ciudad.toUpperCase() === item.destino.toUpperCase())?.valorDiario || 10000) * diasLiquidados;
            const vAlim = esRegreso ? 0 : (alimentacionData.find(a => a.ciudad.toUpperCase() === item.destino.toUpperCase())?.valorDiario || 30000) * diasLiquidados;
            const vPernoctado = aplicaHotel ? (rates.pernoctado || 0) * diasLiquidados : 0;
            const vSinPernotar = !aplicaHotel ? (rates.sinPernotar || 0) * diasCalendario : 0;
            
            setValue(`items.${index}.transporteIntermunicipal`, vInter);
            setValue(`items.${index}.transporteUrbano`, vUrbano);
            setValue(`items.${index}.alimentacion`, vAlim);
            setValue(`items.${index}.viaticoPernoctado`, vPernoctado);
            setValue(`items.${index}.viaticosSinPernotar`, vSinPernotar);
        }
        calculateTotals();
    };

    const handleAddItem = () => {
        const items = getValues().items;
        const lastDestination = items.length > 0 ? items[items.length - 1].destino : '';
        append({
            fechaSalida: new Date(),
            fechaRetorno: addDays(new Date(), 1),
            origen: lastDestination,
            destino: '',
            transporteIntermunicipal: 0,
            transporteUrbano: 0,
            viaticoPernoctado: 0,
            viaticosSinPernotar: 0,
            alimentacion: 0
        });
    };
    
    return (
        <div className="section">
            <div className="section-header">
                <h3>Liquidación de Itinerario: <span id="lblDestino">{getValues('oficinaDestino')}</span></h3>
            </div>
             <div className="itinerary-container">
                {dateValidationMessage && <div className={String(dateValidationMessage).includes('ADVERTENCIA') ? 'alert-error' : 'alert-info'}>{dateValidationMessage}</div>}
                
                <table className="itinerary-table">
                    <thead>
                        <tr>
                            <th>Fecha Salida / Regreso</th>
                            <th>Trayecto</th>
                            <th>Transp. Interm.</th>
                            <th>Urbano (N-1)</th>
                            <th>Alimentación (N-1)</th>
                            <th>Viático s/Pernoctar</th>
                            <th>Subtotal</th>
                        </tr>
                    </thead>
                    <tbody id="tablaCalculo">
                        {fields.map((field, index) => {
                            const item = watch(`items.${index}`);
                            const subtotal = (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0);
                            const diasLiquidados = (item.fechaSalida && item.fechaRetorno) ? Math.max(0, differenceInCalendarDays(new Date(item.fechaRetorno), new Date(item.fechaSalida))) : 0;
                             return (
                                <tr key={field.id}>
                                    <td>
                                        <DatePicker date={item.fechaSalida ? new Date(item.fechaSalida) : undefined} setDate={(date) => handleDateChange(index, 'fechaSalida', date)} />
                                        <DatePicker date={item.fechaRetorno ? new Date(item.fechaRetorno) : undefined} setDate={(date) => handleDateChange(index, 'fechaRetorno', date)} />
                                    </td>
                                    <td>{item.origen} ➜ <Input className="inline w-32" value={item.destino} onChange={(e) => handleDestinationChange(index, e.target.value)} placeholder="Destino"/></td>
                                    <td>{formatCurrency(item.transporteIntermunicipal)} <span className="badge">50% RUTA</span></td>
                                    <td>{formatCurrency(item.transporteUrbano)} <small>({diasLiquidados} días)</small></td>
                                    <td>{formatCurrency(item.alimentacion)} <small>({diasLiquidados} días)</small></td>
                                    <td>{formatCurrency(item.viaticosSinPernotar)}</td>
                                    <td className="total-col">{formatCurrency(subtotal)}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
             <div className="summary-footer">
                <div className="total-box">
                    <small>TOTAL A LIQUIDAR</small>
                    <h2 id="totalGral">{formatCurrency(summaryData.totalGeneral)}</h2>
                    <p id="totalLetras" className="letras">{getValues('valorEnLetras')}</p>
                </div>
            </div>
        </div>
    )
};

const Step3 = () => {
    const { control } = useFormContext<ViaticosData>();
    return (
        <div className="section">
             <div className="section-header">FIRMA Y FINALIZACIÓN</div>
             <p className="text-muted-foreground mb-4">Revisa que la información sea correcta antes de firmar y enviar.</p>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 <SignatureField
                    label="Firma del Solicitante"
                    nameFieldName="firmaSolicitanteNombre"
                    signatureFieldName="firmaSolicitanteFirma"
                    control={control}
                    isRequired
                 />
                 <SignatureField
                    label="Firma de Autorización"
                    nameFieldName="firmaAutorizaNombre"
                    signatureFieldName="firmaAutorizaFirma"
                    control={control}
                    isRequired
                 />
            </div>
        </div>
    )
};

export function ViaticosForm({ initialData, onSubmit, readOnly = false, isLoading = false, plantaPersonal = [], allViaticosData = [] }: ViaticosFormProps) {
    const [step, setStep] = useState(0);
    const { toast } = useToast();
    const [isSearching, setIsSearching] = useState(false);
    const [isSummaryModalOpen, setIsSummaryModalOpen] = useState(false);
    
    const form = useForm<ViaticosData>({ resolver: zodResolver(ViaticosDataSchema), defaultValues: defaultFormValues, mode: 'onChange' });
    const { trigger, handleSubmit: handleHookSubmit, getValues, setValue, reset, control, watch } = form;

    const watchedItems = watch('items');

    const summaryData = useMemo(() => {
        const items = getValues().items || [];
        const totals = items.reduce((acc, item) => {
            acc.intermunicipal += Number(item.transporteIntermunicipal) || 0;
            acc.urbano += Number(item.transporteUrbano) || 0;
            acc.alimentacion += Number(item.alimentacion) || 0;
            acc.pernoctado += Number(item.viaticoPernoctado) || 0;
            acc.sinPernotar += Number(item.viaticosSinPernotar) || 0;
            return acc;
        }, { intermunicipal: 0, urbano: 0, alimentacion: 0, pernoctado: 0, sinPernotar: 0 });

        const totalGeneral = Object.values(totals).reduce((sum, val) => sum + val, 0);

        return {
            ...totals,
            totalGeneral,
        };
    }, [watchedItems, getValues]);
    
    useEffect(() => {
      const loadInitialData = async () => {
        if (initialData && Object.keys(initialData).length > 0) {
          form.reset({
            ...defaultFormValues,
            ...initialData,
            fecha: initialData.fecha ? new Date(initialData.fecha) : new Date(),
          });
        } else {
          onAuthStateChanged(auth, async (user) => {
            if (user) {
              const profile = await getUserProfile(user.uid);
              if (profile) {
                const plantaInfo = plantaPersonal.find(p => p.identificacion === profile.documentoIdentidad);
                const superiorInfo = plantaPersonal.find(p => `${p.nombres} ${p.apellidos}`.trim() === profile.nombreSuperior?.trim());
                
                const newDefaultValues = {
                  ...defaultFormValues,
                  nombreTrabajador: profile.displayName || '',
                  documentoIdentidad: profile.documentoIdentidad || '',
                  cargo: profile.cargo || '',
                  dependencia: plantaInfo?.nombre_centro_costo || profile.dependencia || '',
                  nombreSuperior: profile.nombreSuperior || '',
                  cargoSuperior: superiorInfo?.descripcion_cargo || profile.cargoSuperior || '',
                  ciudadMunicipio: profile.location || '',
                  regional: profile.regional || '',
                  firmaSolicitanteNombre: profile.displayName || '',
                  items: [{ ...defaultFormValues.items[0], origen: profile.location || '' }],
                };
                form.reset(newDefaultValues);
              }
            }
          });
        }
      };
      loadInitialData();
    }, [initialData, form, plantaPersonal]);
    
    const handleSearchByCedula = async () => {
        const cedula = getValues("documentoIdentidad");
        if (!cedula) {
            toast({ title: "Error", description: "Por favor ingrese un documento de identidad.", variant: 'destructive' });
            return;
        }
        setIsSearching(true);
        const result = await findPersonalByCedula(cedula);
        setIsSearching(false);
        if (result) {
            setValue("nombreTrabajador", `${result.nombres || ''} ${result.apellidos || ''}`.trim());
            setValue("cargo", result.descripcion_cargo || "");
            setValue("dependencia", result.nombre_centro_costo || "");
        } else {
            toast({ title: "No encontrado", description: "No se encontró ningún usuario con ese documento.", variant: 'default' });
        }
    };

    const handleFinalSubmit = async (data: ViaticosData) => { if (!readOnly && onSubmit) await onSubmit(data); };
    
    const stepsFields: (keyof ViaticosData)[][] = [
        ['nombreTrabajador', 'documentoIdentidad', 'cargo', 'dependencia', 'nombreSuperior', 'cargoSuperior', 'descripcion'],
        ['items', 'valorEnLetras'],
        ['firmaSolicitanteNombre', 'firmaSolicitanteFirma', 'firmaAutorizaNombre', 'firmaAutorizaFirma']
    ];
  
    const changeStep = async (newStep: number) => {
        if (newStep > step) {
            const fieldsToValidate = stepsFields[step];
            const isValid = await trigger(fieldsToValidate as any, { shouldFocus: true });
            if (!isValid) {
                toast({ title: "Formulario Incompleto", description: "Completa todos los campos requeridos antes de continuar.", variant: "destructive" });
                return;
            }
            if (step === 1) {
                 setIsSummaryModalOpen(true);
                 return;
            }
        }
        setStep(newStep);
    };
    
    const proceedToSignature = () => {
        setIsSummaryModalOpen(false);
        setStep(2);
    };

    return (
        <FormProvider {...form}>
            <div className="form-container">
                 <div className="stepper">
                    <div className={cn("step", step >= 0 && "active")} onClick={() => setStep(0)}>1. Información General</div>
                    <div className={cn("step", step >= 1 && "active")} onClick={() => changeStep(1)}>2. Itinerario y Costos</div>
                    <div className={cn("step", step >= 2 && "active")} onClick={() => changeStep(2)}>3. Firma Digital</div>
                </div>

                <form onSubmit={handleHookSubmit(handleFinalSubmit)} className="flex-grow flex flex-col">
                    <div className="viaticos-main-content">
                        {step === 0 && <Step1 onSearch={handleSearchByCedula} isSearching={isSearching} plantaPersonal={plantaPersonal} />}
                        {step === 1 && <Step2 allViaticosData={allViaticosData} />}
                        {step === 2 && <Step3 />}
                    </div>
                
                    <div className="footer-nav">
                        <Button type="button" className="btn btn-back" onClick={() => changeStep(step - 1)} disabled={step === 0}>
                            Regresar
                        </Button>
                        {step < 2 ? (
                            <Button type="button" onClick={() => changeStep(step + 1)} className="btn btn-next ml-auto">
                                {step === 1 ? 'Confirmar e Ir a Firma' : 'Siguiente'} ➜
                            </Button>
                        ) : (
                             <Button type="submit" className="btn btn-next" disabled={isLoading}>
                               {isLoading ? 'Guardando...' : 'Finalizar Solicitud'}
                            </Button>
                        )}
                    </div>
                </form>
            </div>
             <Dialog open={isSummaryModalOpen} onOpenChange={setIsSummaryModalOpen}>
                <DialogContent className="max-w-xl">
                    <div className="modal-header">
                        <h3>Resumen de Liquidación de Viáticos</h3>
                        <DialogClose asChild><button className="close">&times;</button></DialogClose>
                    </div>
                    <div className="modal-body">
                        <div className="summary-grid">
                            <div className="sum-item"><strong>Solicitante:</strong> <span>{getValues('nombreTrabajador')}</span></div>
                            <div className="sum-item"><strong>Destino:</strong> <span>{getValues('items.0.destino')}</span></div>
                            <div className="sum-item"><strong>Ámbito:</strong> <span>{getValues('ambitoViaje')}</span></div>
                            <div className="sum-item"><strong>Superior:</strong> <span>{getValues('nombreSuperior')}</span></div>
                        </div>
                        <table className="resumen-tabla">
                            <thead>
                                <tr>
                                    <th>Concepto</th>
                                    <th>Cálculo Aplicado</th>
                                    <th className="text-right">Total</th>
                                </tr>
                            </thead>
                            <tbody id="resumenCuerpo">
                               {summaryData.intermunicipal > 0 && <tr><td>Transporte Intermunicipal</td><td>{getValues('items').length} tramo(s)</td><td className="text-right">{formatCurrency(summaryData.intermunicipal)}</td></tr>}
                               {summaryData.urbano > 0 && <tr><td>Transporte Urbano</td><td>{`${Math.max(0, differenceInCalendarDays(new Date(getValues('items.0.fechaRetorno')), new Date(getValues('items.0.fechaSalida'))))} días`}</td><td className="text-right">{formatCurrency(summaryData.urbano)}</td></tr>}
                               {summaryData.alimentacion > 0 && <tr><td>Alimentación</td><td>{`${Math.max(0, differenceInCalendarDays(new Date(getValues('items.0.fechaRetorno')), new Date(getValues('items.0.fechaSalida'))))} días`}</td><td className="text-right">{formatCurrency(summaryData.alimentacion)}</td></tr>}
                               {summaryData.pernoctado > 0 && <tr><td>Viático Pernoctado</td><td>{`${Math.max(0, differenceInCalendarDays(new Date(getValues('items.0.fechaRetorno')), new Date(getValues('items.0.fechaSalida'))))} noches`}</td><td className="text-right">{formatCurrency(summaryData.pernoctado)}</td></tr>}
                               {summaryData.sinPernotar > 0 && <tr><td>Viático sin Pernotar</td><td>{`${differenceInCalendarDays(new Date(getValues('items.0.fechaRetorno')), new Date(getValues('items.0.fechaSalida'))) + 1} días`}</td><td className="text-right">{formatCurrency(summaryData.sinPernotar)}</td></tr>}
                            </tbody>
                        </table>
                         <div className="total-destacado">
                            TOTAL A LIQUIDAR: <span>{formatCurrency(summaryData.totalGeneral)}</span>
                        </div>
                    </div>
                    <div className="modal-footer">
                        <Button type="button" className="btn-back" onClick={() => setIsSummaryModalOpen(false)}>Corregir Datos</Button>
                        <Button type="button" className="btn-next" onClick={proceedToSignature}>Todo correcto, ir a Firma ➜</Button>
                    </div>
                </DialogContent>
            </Dialog>
        </FormProvider>
    );
}

```