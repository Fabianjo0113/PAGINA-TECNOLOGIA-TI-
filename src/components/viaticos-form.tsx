
"use client";

import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { useForm, useFieldArray, Controller, FormProvider, useFormContext, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ViaticosDataSchema, type ViaticosData, type PlantaPersonalData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { PlusCircle, Save, Trash2, Loader2, Search, X, Calculator, ArrowRight, ArrowLeft, User, FileText, FileSignature, ClipboardCheck, AlertTriangle } from 'lucide-react';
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

const Step1 = ({ onSearch, isSearching }: { onSearch: () => void; isSearching: boolean }) => {
    const { control, getValues } = useFormContext<ViaticosData>();

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          onSearch();
        }
    };
    
    return (
        <div className="section">
            <div className="section-header">DATOS DEL SOLICITANTE (FOR-ADM-03)</div>
            <div className="grid-layout">
                <div className="field-group">
                    <label>Nombre Completo</label>
                    <FormField control={control} name="nombreTrabajador" render={({ field }) => (<Input {...field} readOnly className="field-readonly" />)} />
                </div>
                 <div className="field-group">
                    <label>Documento</label>
                     <div className="flex items-center gap-2">
                        <FormField control={control} name="documentoIdentidad" render={({ field }) => (<Input {...field} onKeyDown={handleKeyDown} />)} />
                        <Button type="button" variant="outline" size="icon" onClick={onSearch} disabled={isSearching}>{isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}</Button>
                    </div>
                </div>
                <div className="field-group">
                    <label>Cargo</label>
                    <FormField control={control} name="cargo" render={({ field }) => (<Input {...field} readOnly className="field-readonly" />)} />
                </div>
                <div className="field-group">
                    <label>Dependencia</label>
                    <FormField control={control} name="dependencia" render={({ field }) => (<Input {...field} readOnly className="field-readonly" />)} />
                </div>
                <div className="field-group">
                    <label>Regional / Sede</label>
                    <FormField control={control} name="regional" render={({ field }) => (<Input {...field} readOnly className="field-readonly" />)} />
                </div>
            </div>

            <div className="section-header">AUTORIZACIÓN Y ÁMBITO</div>
            <div className="grid-layout">
                <div className="field-group">
                    <label>Superior Inmediato</label>
                    <FormField control={control} name="nombreSuperior" render={({ field }) => (<Input {...field} readOnly className="field-readonly" />)} />
                </div>
                <div className="field-group">
                    <label>Cargo del Superior</label>
                     <FormField control={control} name="cargoSuperior" render={({ field }) => (<Input {...field} readOnly className="field-readonly" />)} />
                </div>
                <div className="field-group">
                    <label>Tipo de Viaje</label>
                    <FormField control={control} name="ambitoViaje" render={({ field }) => (<select {...field}><option value="intermunicipal">Intermunicipal</option><option value="regional">Regional</option></select>)} />
                </div>
                 <div className="field-group">
                    <label>Oficina Destino</label>
                    <FormField control={control} name="oficinaDestino" render={({ field }) => (<select {...field}><option value="">Seleccionar...</option><option value="ACHI">ACHÍ</option><option value="MAGANGUE">MAGANGUÉ</option></select>)} />
                </div>
                 <div className="field-group">
                    <label>¿Aplica Hotel?</label>
                    <FormField control={control} name="aplicaHotel" render={({ field }) => (<select {...field} onChange={e => field.onChange(e.target.value === 'true')}><option value="false">No</option><option value="true">Sí</option></select>)} />
                </div>
                
                <div className="field-group textarea-full">
                    <label>Justificación de la Actividad</label>
                    <FormField control={control} name="descripcion" render={({ field }) => ( <Textarea rows={2} style={{width: '100%', padding: '12px', borderRadius: '8px', border:'1.5px solid var(--border-color)'}} {...field} /> )} />
                </div>
            </div>
        </div>
    );
};

const Step2 = ({ allViaticosData, onBack, onNext }: { allViaticosData: any[], onBack: () => void, onNext: () => void }) => {
    const { control, getValues, setValue, watch, handleSubmit } = useFormContext<ViaticosData>();
    const { fields, append, remove } = useFieldArray({ control, name: "items" });
    const { toast } = useToast();
    const [isSummaryModalOpen, setIsSummaryModalOpen] = useState(false);
    const watchedItems = watch('items');
    const [isDateError, setIsDateError] = useState(false);
    const [dateErrorMessage, setDateErrorMessage] = useState('');

    const calculateTotals = useCallback(() => {
        const items = getValues().items;
        const total = items.reduce((acc, item) => {
            return acc + (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0);
        }, 0);
        setValue('valorEnLetras', `${numberToWords(total)} PESOS M/CTE`.toUpperCase());
    }, [getValues, setValue]);

    const handleDateChange = (index: number, dateType: 'fechaSalida' | 'fechaRetorno', date: Date | undefined) => {
        if (!date) return;
        setValue(`items.${index}.${dateType}`, date);

        const fechaSalida = getValues(`items.${index}.fechaSalida`);
        const fechaRetorno = getValues(`items.${index}.fechaRetorno`);
        const destino = getValues(`items.${index}.destino`);

        if (fechaSalida && fechaRetorno && destino) {
            const diasCalendario = differenceInCalendarDays(fechaRetorno, fechaSalida) + 1;
            const rates = getViaticoRates(getValues(`items.${index}.origen`), destino);
            const diasMaximos = rates?.diasMaximos || 99; 

            if (diasCalendario > diasMaximos) {
                setDateErrorMessage(`Error: Estás intentando liquidar ${diasCalendario} días, pero solo tienes autorizados ${diasMaximos} para esta ruta.`);
                setIsDateError(true);
            } else {
                setIsDateError(false);
                setDateErrorMessage('');
                // Recalculate costs if dates are valid
                handleDestinationChange(index, destino); 
            }
        }
    };
    
     useEffect(() => {
        calculateTotals();
    }, [watchedItems, calculateTotals]);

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

    const handleDestinationChange = (index: number, newDestination: string) => {
        setValue(`items.${index}.destino`, newDestination);
        
        const origen = getValues(`items.${index}.origen`);
        const esRegreso = newDestination.toUpperCase().trim() === "MAGANGUE";
        const aplicaHotel = getValues('aplicaHotel') || false;
        
        const rates = getViaticoRates(origen, newDestination);
        
        if (rates) {
            const [pernoctado, sinPernotar, intermunicipal] = rates;
            const fechaSalida = getValues(`items.${index}.fechaSalida`);
            const fechaRetorno = getValues(`items.${index}.fechaRetorno`);
            const days = fechaSalida && fechaRetorno ? differenceInCalendarDays(fechaRetorno, fechaSalida) + 1 : 1;
            const diasLiquidados = Math.max(0, days - 1);
            
            const vInter = esRegreso ? (intermunicipal || 0) : (intermunicipal || 0) * 0.5;
            const vUrbano = esRegreso ? 0 : (transporteUrbanoData.find(t => t.ciudad.toUpperCase() === newDestination.toUpperCase())?.valorDiario || 10000) * diasLiquidados;
            const vAlim = esRegreso ? 0 : (alimentacionData.find(a => a.ciudad.toUpperCase() === newDestination.toUpperCase())?.valorDiario || 30000) * diasLiquidados;
            const vPernoctado = aplicaHotel ? (pernoctado || 0) * diasLiquidados : 0;
            const vSinPernotar = !aplicaHotel ? (sinPernotar || 0) * days : 0;
            
            setValue(`items.${index}.transporteIntermunicipal`, vInter);
            setValue(`items.${index}.transporteUrbano`, vUrbano);
            setValue(`items.${index}.alimentacion`, vAlim);
            setValue(`items.${index}.viaticoPernoctado`, vPernoctado);
            setValue(`items.${index}.viaticosSinPernotar`, vSinPernotar);
        } else {
            toast({ title: 'Tarifa no encontrada', description: `No se encontraron tarifas de viáticos para la ruta ${origen} -> ${newDestination}.`, variant: 'destructive' });
        }
        
        calculateTotals();
    };


    const totalGeneral = getValues().items.reduce((acc, item) => {
        return acc + (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0);
    }, 0);
    
    return (
         <div className="content-section">
            <div className="section-header">
                <h3>Liquidación de Itinerario: <span id="lblDestino">{getValues('oficinaDestino')}</span></h3>
                <span className="badge-form">FOR-ADM-03</span>
            </div>

            <div className="itinerary-container">
                {isDateError && (
                    <Alert variant="destructive" className="error-alerta mb-4">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Error de Validación de Fechas</AlertTitle>
                        <AlertDescription>{dateErrorMessage}</AlertDescription>
                    </Alert>
                )}
                <div className="alert-info">
                    💡 <strong>Regla Aplicada:</strong> Los conceptos de Urbano y Alimentación se calculan sobre <strong>(Días Totales - 1)</strong>.
                </div>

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
                            const item = getValues().items[index];
                            const subtotal = (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0);
                             return (
                                <tr key={field.id}>
                                    <td>
                                        <DatePicker date={item.fechaSalida} setDate={(date) => handleDateChange(index, 'fechaSalida', date)} />
                                        <DatePicker date={item.fechaRetorno} setDate={(date) => handleDateChange(index, 'fechaRetorno', date)} />
                                    </td>
                                    <td>
                                        <div className="flex items-center gap-2">
                                            <span>{item.origen} ➜</span>
                                            <Input
                                                value={item.destino}
                                                onChange={(e) => handleDestinationChange(index, e.target.value)}
                                                placeholder="Destino"
                                            />
                                        </div>
                                    </td>
                                    <td>{formatCurrency(item.transporteIntermunicipal)} <span className="badge">50% RUTA</span></td>
                                    <td>{formatCurrency(item.transporteUrbano)} <small>({(isValid(item.fechaSalida) && isValid(item.fechaRetorno)) ? Math.max(0, differenceInCalendarDays(item.fechaRetorno, item.fechaSalida)) : 0} días)</small></td>
                                    <td>{formatCurrency(item.alimentacion)} <small>({(isValid(item.fechaSalida) && isValid(item.fechaRetorno)) ? Math.max(0, differenceInCalendarDays(item.fechaRetorno, item.fechaSalida)) : 0} días)</small></td>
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
                    <h2 id="totalGral">{formatCurrency(totalGeneral)}</h2>
                    <p id="totalLetras" className="letras">{getValues('valorEnLetras')}</p>
                </div>
                <div className="actions">
                    <button className="btn-back" type="button" onClick={onBack}>⬅ Corregir General</button>
                    <button className="btn-confirm" type="button" onClick={onNext} disabled={isDateError}>Confirmar Liquidación</button>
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
        if (initialData) {
            form.reset(initialData);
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
                            items: [{
                                ...defaultFormValues.items[0],
                                origen: profile.location || '',
                            }],
                        };

                        form.reset(newDefaultValues);
                    }
                }
            });
        }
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
            if (step === 1) { // Moving from Itinerary to Signature
                 setIsSummaryModalOpen(true);
                 return;
            }
        }
        setStep(newStep);
    };
    
    const proceedToSignature = () => {
        setIsSummaryModalOpen(false);
        setStep(2); // Go to step 3 (index 2)
    };

    return (
        <FormProvider {...form}>
            <div className="form-container">
                 <div className="stepper">
                    <div className={cn("step", step >= 0 && "active", step > 0 && "completed")} onClick={() => setStep(0)}>1. Información General</div>
                    <div className={cn("step", step >= 1 && "active", step > 1 && "completed")} onClick={() => changeStep(1)}>2. Itinerario y Costos</div>
                    <div className={cn("step", step >= 2 && "active")} onClick={() => changeStep(2)}>3. Firma Digital</div>
                </div>

                <form onSubmit={handleHookSubmit(handleFinalSubmit)} className="flex-grow flex flex-col">
                    <div className="viaticos-main-content">
                        {step === 0 && <Step1 onSearch={handleSearchByCedula} isSearching={isSearching} />}
                        {step === 1 && <Step2 allViaticosData={allViaticosData} onBack={() => changeStep(0)} onNext={() => changeStep(2)} />}
                        {step === 2 && <Step3 />}
                    </div>
                
                    <div className="footer-nav">
                        {step > 0 && (
                            <Button type="button" variant="outline" onClick={() => changeStep(step - 1)} className="btn btn-back">
                                ⬅ Regresar
                            </Button>
                        )}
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
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Resumen de Liquidación de Viáticos</DialogTitle>
                    </DialogHeader>
                    <div className="modal-body">
                        <div className="summary-grid">
                            <div className="sum-item"><strong>Solicitante:</strong> <span>{getValues('nombreTrabajador')}</span></div>
                            <div className="sum-item"><strong>Destino:</strong> <span>{getValues('items.0.destino')}</span></div>
                            <div className="sum-item"><strong>Ámbito:</strong> <span>{getValues('ambitoViaje')}</span></div>
                            <div className="sum-item"><strong>Superior:</strong> <span>{getValues('nombreSuperior')}</span></div>
                        </div>
                        <Table className="resumen-tabla">
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Concepto</TableHead>
                                    <TableHead>Cálculo Aplicado</TableHead>
                                    <TableHead className="text-right">Total</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {summaryData.intermunicipal > 0 && <tr><td>Transporte Intermunicipal</td><td>1 tramo(s) de ida, 1 de regreso</td><td className="text-right">{formatCurrency(summaryData.intermunicipal)}</td></tr>}
                                {summaryData.urbano > 0 && <tr><td>Transporte Urbano</td><td>{`${Math.max(0, differenceInCalendarDays(getValues('items.0.fechaRetorno'), getValues('items.0.fechaSalida')))} días`}</td><td className="text-right">{formatCurrency(summaryData.urbano)}</td></tr>}
                                {summaryData.alimentacion > 0 && <tr><td>Alimentación</td><td>{`${Math.max(0, differenceInCalendarDays(getValues('items.0.fechaRetorno'), getValues('items.0.fechaSalida')))} días`}</td><td className="text-right">{formatCurrency(summaryData.alimentacion)}</td></tr>}
                                {summaryData.pernoctado > 0 && <tr><td>Viático Pernoctado</td><td>{`${Math.max(0, differenceInCalendarDays(getValues('items.0.fechaRetorno'), getValues('items.0.fechaSalida')))} noches`}</td><td className="text-right">{formatCurrency(summaryData.pernoctado)}</td></tr>}
                                {summaryData.sinPernotar > 0 && <tr><td>Viático sin Pernotar</td><td>{`${differenceInCalendarDays(getValues('items.0.fechaRetorno'), getValues('items.0.fechaSalida')) + 1} días`}</td><td className="text-right">{formatCurrency(summaryData.sinPernotar)}</td></tr>}
                            </TableBody>
                        </Table>
                         <div className="total-destacado">
                            TOTAL A LIQUIDAR: <span>{formatCurrency(summaryData.totalGeneral)}</span>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setIsSummaryModalOpen(false)}>Corregir Datos</Button>
                        <Button type="button" onClick={proceedToSignature}>Todo correcto, ir a Firma ➜</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </FormProvider>
    );
}
