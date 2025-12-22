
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

const Step2 = () => {
    const { control, getValues, setValue, watch } = useFormContext<ViaticosData>();
    const { fields, append, remove } = useFieldArray({ control, name: "items" });
    const { toast } = useToast();
    const [isDateError, setIsDateError] = useState(false);
    const [dateErrorMessage, setDateErrorMessage] = useState('');

    const calculateTotals = useCallback(() => {
        const items = getValues().items;
        const total = items.reduce((acc, item) => {
            return acc + (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0);
        }, 0);
        setValue('valorEnLetras', `${numberToWords(total)} PESOS M/CTE`.toUpperCase());
    }, [getValues, setValue]);

    const watchedItems = watch('items');
    useEffect(() => {
        calculateTotals();
    }, [watchedItems, calculateTotals]);

    const handleDateChange = (index: number, dateType: 'fechaSalida' | 'fechaRetorno', date: Date | undefined) => {
        if (!date) return;
        setValue(`items.${index}.${dateType}`, date);
        validateAndRecalculate(index);
    };

    const handleDestinationChange = (index: number, newDestination: string) => {
        setValue(`items.${index}.destino`, newDestination);
        validateAndRecalculate(index);
    };

    const validateAndRecalculate = (index: number) => {
        const item = getValues(`items.${index}`);
        if (item.fechaSalida && item.fechaRetorno && item.destino) {
            const diasCalendario = differenceInCalendarDays(new Date(item.fechaRetorno), new Date(item.fechaSalida)) + 1;
            const rates = getViaticoRates(item.origen, item.destino);
            const diasMaximos = rates?.diasMaximos || 99;

            if (diasCalendario > diasMaximos) {
                setDateErrorMessage(`Error: Estás intentando liquidar ${diasCalendario} días, pero solo tienes autorizados ${diasMaximos} para esta ruta.`);
                setIsDateError(true);
            } else {
                setIsDateError(false);
                recalculateCosts(index, rates);
            }
        }
    };
    
    const recalculateCosts = (index: number, rates: ReturnType<typeof getViaticoRates>) => {
        const item = getValues(`items.${index}`);
        const esRegreso = item.destino.toUpperCase().trim() === "MAGANGUE";
        const aplicaHotel = getValues('aplicaHotel') || false;
        
        if (rates) {
            const diasCalendario = (item.fechaSalida && item.fechaRetorno) ? differenceInCalendarDays(new Date(item.fechaRetorno), new Date(item.fechaSalida)) + 1 : 1;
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
                <span className="badge-form">FOR-ADM-03</span>
            </div>

            <div className="itinerary-container">
                {isDateError && <div id="error-alerta" className="alert-error">{dateErrorMessage}</div>}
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
                            const item = watch(`items.${index}`);
                             const subtotal = (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0);
                             const diasLiquidados = (item.fechaSalida && item.fechaRetorno) ? Math.max(0, differenceInCalendarDays(new Date(item.fechaRetorno), new Date(item.fechaSalida))) : 0;
                             return (
                                <tr key={field.id}>
                                    <td className="w-48">
                                        <DatePicker date={item.fechaSalida ? new Date(item.fechaSalida) : undefined} setDate={(date) => handleDateChange(index, 'fechaSalida', date)} />
                                        <DatePicker date={item.fechaRetorno ? new Date(item.fechaRetorno) : undefined} setDate={(date) => handleDateChange(index, 'fechaRetorno', date)} />
                                    </td>
                                    <td>{item.origen} ➜ <Input className="inline w-32" value={item.destino} onChange={(e) => handleDestinationChange(index, e.target.value)} placeholder="Destino"/></td>
                                    <td><span id="val-transp">{formatCurrency(item.transporteIntermunicipal)}</span> <span className="badge">50% RUTA</span></td>
                                    <td><span id="val-urbano">{formatCurrency(item.transporteUrbano)}</span> <small id="dias-u">({diasLiquidados} días)</small></td>
                                    <td><span id="val-alim">{formatCurrency(item.alimentacion)}</span> <small id="dias-a">({diasLiquidados} días)</small></td>
                                    <td>{formatCurrency(item.viaticosSinPernotar)}</td>
                                    <td className="total-col" id="subtotal-fila">{formatCurrency(subtotal)}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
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
                    <div className={cn("step", step >= 0 && "active")} onClick={() => setStep(0)}>1. Información General</div>
                    <div className={cn("step", step >= 1 && "active")} onClick={() => changeStep(1)}>2. Itinerario y Costos</div>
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
                            <button type="button" className="btn btn-back" onClick={() => changeStep(step - 1)}>
                                ⬅ Regresar
                            </button>
                        )}
                        {step < 2 ? (
                            <button type="button" onClick={() => changeStep(step + 1)} className="btn btn-next ml-auto">
                                {step === 1 ? 'Confirmar e Ir a Firma' : 'Siguiente'} ➜
                            </button>
                        ) : (
                             <button type="submit" className="btn btn-next" disabled={isLoading}>
                               {isLoading ? 'Guardando...' : 'Finalizar Solicitud'}
                            </button>
                        )}
                    </div>
                </form>
            </div>
             <Dialog open={isSummaryModalOpen} onOpenChange={setIsSummaryModalOpen}>
                <DialogContent>
                    <div className="modal-header">
                        <h3>Resumen de Liquidación de Viáticos</h3>
                        <span className="close" onClick={() => setIsSummaryModalOpen(false)}>&times;</span>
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
                            <tbody>
                                {summaryData.intermunicipal > 0 && <tr><td>Transporte Intermunicipal</td><td>Ruta completa</td><td className="text-right">{formatCurrency(summaryData.intermunicipal)}</td></tr>}
                                {summaryData.urbano > 0 && <tr><td>Transporte Urbano</td><td>{`${Math.max(0, differenceInCalendarDays(getValues('items.0.fechaRetorno'), getValues('items.0.fechaSalida')))} días`}</td><td className="text-right">{formatCurrency(summaryData.urbano)}</td></tr>}
                                {summaryData.alimentacion > 0 && <tr><td>Alimentación</td><td>{`${Math.max(0, differenceInCalendarDays(getValues('items.0.fechaRetorno'), getValues('items.0.fechaSalida')))} días`}</td><td className="text-right">{formatCurrency(summaryData.alimentacion)}</td></tr>}
                                {summaryData.pernoctado > 0 && <tr><td>Viático Pernoctado</td><td>{`${Math.max(0, differenceInCalendarDays(getValues('items.0.fechaRetorno'), getValues('items.0.fechaSalida')))} noches`}</td><td className="text-right">{formatCurrency(summaryData.pernoctado)}</td></tr>}
                                {summaryData.sinPernotar > 0 && <tr><td>Viático sin Pernotar</td><td>{`${differenceInCalendarDays(getValues('items.0.fechaRetorno'), getValues('items.0.fechaSalida')) + 1} días`}</td><td className="text-right">{formatCurrency(summaryData.sinPernotar)}</td></tr>}
                            </tbody>
                        </table>
                         <div className="total-destacado">
                            TOTAL A LIQUIDAR: <span>{formatCurrency(summaryData.totalGeneral)}</span>
                        </div>
                    </div>
                    <div className="modal-footer">
                        <Button type="button" variant="outline" onClick={() => setIsSummaryModalOpen(false)}>Corregir Datos</Button>
                        <Button type="button" onClick={proceedToSignature}>Todo correcto, ir a Firma ➜</Button>
                    </div>
                </DialogContent>
            </Dialog>
        </FormProvider>
    );
}
