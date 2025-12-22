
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
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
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

const Step1 = ({ onSearch, isSearching, plantaPersonal, nextStep }: { onSearch: () => void; isSearching: boolean; plantaPersonal: (PlantaPersonalData & { id: string })[], nextStep: () => void; }) => {
    const { control, getValues, setValue, watch } = useFormContext<ViaticosData>();
    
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
        setValue(benefit, !currentValue, { shouldValidate: true, shouldDirty: true });
        
        const alimentacionActiva = benefit === 'aplicaAlimentacion' ? !currentValue : getValues('aplicaAlimentacion');
        const hospedajeActivo = benefit === 'aplicaHotel' ? !currentValue : getValues('aplicaHotel');

        const shouldOpenPanel = alimentacionActiva || hospedajeActivo;
        setIsCalendarPanelOpen(shouldOpenPanel);
        if (shouldOpenPanel) {
            validateDates();
        } else {
             setDateValidationMessage(''); // Clear message if panel closes
        }
    };

    const validateDates = useCallback(() => {
        const fInicio = getValues('items.0.fechaSalida');
        const fRegreso = getValues('items.0.fechaRetorno');
        const destino = getValues('descripcion');
        const rates = getViaticoRates('CIUDAD_ORIGEN', destino, []); // Assuming you'll pass dynamic data later
        const limiteDias = rates?.diasMaximos || 3;

        if (fInicio && fRegreso && isValid(new Date(fInicio)) && isValid(new Date(fRegreso))) {
            const diasTotales = differenceInCalendarDays(new Date(fRegreso), new Date(fInicio)) + 1;
            
            if (diasTotales > limiteDias) {
                setIsDateError(true);
                setDateValidationMessage(<>⚠️ <strong>ADVERTENCIA:</strong> Has seleccionado {diasTotales} días. El límite para esta zona es de {limiteDias} días.</>);
            } else {
                setIsDateError(false);
                const diasLiquidar = diasTotales - 1;
                setDateValidationMessage(<>✅ Días Totales: {diasTotales} | <strong>A Liquidar (N-1): {diasLiquidar}</strong></>);
            }
        } else {
            setIsDateError(true); 
            setDateValidationMessage('');
        }
    }, [getValues]);

    const isButtonDisabled = isCalendarPanelOpen && (isDateError || !getValues('items.0.fechaSalida') || !getValues('items.0.fechaRetorno'));

    return (
        <div className="main-unified-container">
            <div className="profile-banner-premium">
                <div className="profile-item"><label>Colaborador</label><p>{watch('nombreTrabajador') || 'N/A'}</p></div>
                <div className="profile-item"><label>Documento</label><p>{watch('documentoIdentidad') || 'N/A'}</p></div>
                <div className="profile-item"><label>Cargo</label><p>{watch('cargo') || 'N/A'}</p></div>
                <div className="profile-item"><label>Regional</label><p>{watch('regional') || 'N/A'}</p></div>
                <div className="profile-item"><label>Aprobador</label><p>{watch('nombreSuperior') || 'N/A'}</p></div>
            </div>

            <div className="config-grid">
                <div className="option-card" id="amb-regional" onClick={() => {}}>
                    <div className="card-content">
                        <strong>Desplazamiento Regional</strong>
                        <p>Dentro de la misma ciudad o municipios cercanos.</p>
                    </div>
                </div>
                <div className="option-card selected" id="amb-inter" onClick={() => {}}>
                    <div className="card-content">
                        <strong>Desplazamiento Intermunicipal</strong>
                        <p>El sistema calculará las tarifas según la ruta.</p>
                    </div>
                    <span className="check-icon">✔</span>
                </div>
            </div>

            <div className="section-header">
                <h3>Seleccione los beneficios de la solicitud</h3>
            </div>
            
            <div className="beneficios-grid">
                <div className={cn("beneficio-card", watch('aplicaHotel') && "active")} onClick={() => toggleBenefit('aplicaHotel')}>
                    <span className="icon">🏨</span>
                    <span className="title">Hospedaje</span>
                    <div className="selection-indicator"></div>
                </div>
                <div className={cn("beneficio-card", watch('aplicaAlimentacion') && "active")} onClick={() => toggleBenefit('aplicaAlimentacion')}>
                    <span className="icon">🍽️</span>
                    <span className="title">Alimentación</span>
                    <div className="selection-indicator"></div>
                </div>
                <div className={cn("beneficio-card", watch('aplicaTransporte') && "active")} onClick={() => toggleBenefit('aplicaTransporte')}>
                    <span className="icon">🚌</span>
                    <span className="title">T. Intermunicipal</span>
                    <div className="selection-indicator"></div>
                </div>
            </div>

            {isCalendarPanelOpen && (
                 <div id="panel-dinamico" className="dynamic-panel" style={{display: 'block'}}>
                    <div className="input-row">
                        <div className="search-group">
                            <Label>Oficina de Destino / Actividad</Label>
                             <FormField control={control} name="descripcion" render={({ field }) => (
                                <Combobox options={viaticoDescriptionOptions} value={field.value} onChange={(v) => { field.onChange(v); validateDates(); }} placeholder="Buscar destino o actividad..." />
                            )} />
                        </div>
                        <div className="date-group">
                            <FormField control={control} name="items.0.fechaSalida" render={({ field }) => (
                                <div><Label>Fecha Salida</Label><DatePicker date={field.value} setDate={(d) => { field.onChange(d); validateDates(); }} /></div>
                            )} />
                        </div>
                        <div className="date-group">
                             <FormField control={control} name="items.0.fechaRetorno" render={({ field }) => (
                                <div><Label>Fecha Regreso</Label><DatePicker date={field.value} setDate={(d) => { field.onChange(d); validateDates(); }} /></div>
                            )} />
                        </div>
                    </div>
                    <div id="status-presupuesto" className={cn("alert-info", isDateError ? "error" : "")}>{dateValidationMessage}</div>
                </div>
            )}

            <div className="nav-footer">
                <Button type="button" onClick={nextStep} className="btn-continuar" disabled={isButtonDisabled}>
                    Continuar al Itinerario ➜
                </Button>
            </div>
        </div>
    );
};

const Step2 = ({ allViaticosData, prevStep, nextStep }: { allViaticosData: any[], prevStep: () => void, nextStep: () => void }) => {
    const { control, getValues, setValue, watch } = useFormContext<ViaticosData>();
    const { fields, append, remove } = useFieldArray({ control, name: "items" });
    const { toast } = useToast();
    const [isModalOpen, setIsModalOpen] = useState(false);
    
    const municipioOptions = useMemo(() => {
        const uniqueMunicipios = [...new Set(allViaticosData.map(item => item.municipio.trim()))];
        return uniqueMunicipios.sort().map(m => ({ label: m, value: m }));
    }, [allViaticosData]);
    
    const [newLeg, setNewLeg] = useState<{origen: string, destino: string, fechaSalida: Date, fechaRetorno: Date}>({
        origen: '',
        destino: '',
        fechaSalida: new Date(),
        fechaRetorno: addDays(new Date(), 1)
    });

    const recalculateAllCosts = useCallback(() => {
        const items = getValues().items;
        items.forEach((_, index) => {
            const item = getValues(`items.${index}`);
            const rates = getViaticoRates(item.origen, item.destino, allViaticosData);
            
            if (rates && item.fechaSalida && item.fechaRetorno) {
                const diasCalendario = differenceInCalendarDays(new Date(item.fechaRetorno), new Date(item.fechaSalida)) + 1;
                const diasLiquidar = Math.max(0, diasCalendario - 1);
                const aplicaHotel = getValues('aplicaHotel') || false;

                const vInter = (rates.transporte || 0) * 0.5;
                const vUrbano = (transporteUrbanoData.find(t => t.ciudad.toUpperCase() === item.destino.toUpperCase())?.valorDiario || 10000) * diasLiquidar;
                const vAlim = (alimentacionData.find(a => a.ciudad.toUpperCase() === item.destino.toUpperCase())?.valorDiario || 30000) * diasLiquidar;
                const vPernoctado = aplicaHotel ? (rates.pernoctado || 0) * diasLiquidar : 0;
                const vSinPernotar = !aplicaHotel ? (rates.sinPernotar || 0) * diasCalendario : 0;
                
                setValue(`items.${index}.transporteIntermunicipal`, vInter);
                setValue(`items.${index}.transporteUrbano`, vUrbano);
                setValue(`items.${index}.alimentacion`, vAlim);
                setValue(`items.${index}.viaticoPernoctado`, vPernoctado);
                setValue(`items.${index}.viaticosSinPernotar`, vSinPernotar);
            }
        });
        const total = getValues().items.reduce((acc, item) => acc + (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0), 0);
        setValue('valorEnLetras', `${numberToWords(total)} PESOS M/CTE`.toUpperCase());
    }, [getValues, setValue, allViaticosData]);

    const openAddLegModal = () => {
        const lastItem = fields.length > 0 ? fields[fields.length - 1] : getValues('items.0');
        const fechaSalidaInicial = lastItem?.fechaRetorno ? new Date(lastItem.fechaRetorno) : new Date();

        setNewLeg({
            origen: lastItem?.destino || '',
            destino: '',
            fechaSalida: fechaSalidaInicial,
            fechaRetorno: addDays(fechaSalidaInicial, 1)
        });
        setIsModalOpen(true);
    };

    const handleConfirmLeg = () => {
      append({
          ...newLeg,
          transporteIntermunicipal: 0,
          transporteUrbano: 0,
          viaticoPernoctado: 0,
          viaticosSinPernotar: 0,
          alimentacion: 0
      });
      setIsModalOpen(false);
      recalculateAllCosts();
    };
    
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

        return { ...totals, totalGeneral };
    }, [watchedItems, getValues]);
    
    const dias = differenceInCalendarDays(newLeg.fechaRetorno, newLeg.fechaSalida) + 1;
    const diasLiquidar = Math.max(0, dias - 1);
    const rates = getViaticoRates(newLeg.origen, newLeg.destino, allViaticosData);
    const resumenTransporte = (rates?.transporte || 0) * 0.5;
    const resumenAlimentacion = (alimentacionData.find(a => a.ciudad.toUpperCase() === newLeg.destino.toUpperCase())?.valorDiario || 30000) * diasLiquidar;
    
    return (
        <div className="section">
             <div className="summary-banner">
                <p>Solicitante: <strong>{getValues('nombreTrabajador')}</strong> | Regional: <strong>{getValues('regional')}</strong></p>
            </div>
            <div className="itinerary-container">
                 <table className="itinerary-table">
                    <thead>
                        <tr>
                            <th>Trayecto</th>
                            <th>Transp. Interm.</th>
                            <th>Urbano (N-1)</th>
                            <th>Alimentación (N-1)</th>
                            <th>V. Sin Pernoctar</th>
                            <th className='text-right'>Subtotal</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody id="cuerpoTabla">
                        {fields.map((field, index) => {
                            const item = watch(`items.${index}`);
                            const subtotal = (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0);
                            return (
                                <tr key={field.id}>
                                    <td>{item.origen} ➜ {item.destino}</td>
                                    <td>{formatCurrency(item.transporteIntermunicipal)} <span className="badge-50">RUTA 50%</span></td>
                                    <td>{formatCurrency(item.transporteUrbano)} <small>(N-1)</small></td>
                                    <td>{formatCurrency(item.alimentacion)} <small>(N-1)</small></td>
                                    <td>{formatCurrency(item.viaticosSinPernotar)}</td>
                                    <td className="total-col text-right">{formatCurrency(subtotal)}</td>
                                    <td><Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}><Trash2 className="h-4 w-4 text-destructive"/></Button></td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                 <button type="button" className="btn-add-escala" onClick={openAddLegModal}>
                    <span>+</span> Añadir Escala (Multidestino)
                </button>
            </div>
             <div className="total-section">
                <div className="total-box">
                    <small>TOTAL A LIQUIDAR</small>
                    <h2 id="total-valor">{formatCurrency(summaryData.totalGeneral)}</h2>
                    <p id="total-letras" className="letras">{getValues('valorEnLetras')}</p>
                </div>
            </div>
             <div className="footer-nav">
                <button type="button" className="btn-back" onClick={prevStep}>⬅ Corregir Configuración</button>
                <button type="button" className="btn-continuar" onClick={nextStep}>Ir a Firmar ➜</button>
            </div>
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogContent>
                     <div className="modal-content">
                        <h3>Configurar Nuevo Tramo</h3>
                        <hr className="my-2"/>
                        <div className="modal-body space-y-4">
                            <div className="field-group">
                                <Label>Municipio de Origen</Label>
                                <Combobox options={municipioOptions} value={newLeg.origen} onChange={val => setNewLeg(prev => ({...prev, origen: val}))} placeholder="Buscar origen..."/>
                            </div>
                            <div className="field-group">
                                <Label>Municipio de Destino / Actividad</Label>
                                <Combobox options={municipioOptions} value={newLeg.destino} onChange={val => setNewLeg(prev => ({...prev, destino: val}))} placeholder="Buscar destino..."/>
                            </div>
                            <div className="date-row grid grid-cols-2 gap-4">
                                <div>
                                    <Label>Fecha Llegada al Destino</Label>
                                    <DatePicker date={newLeg.fechaSalida} setDate={d => setNewLeg(prev => ({...prev, fechaSalida: d!}))} />
                                </div>
                                <div>
                                    <Label>Fecha Salida del Destino</Label>
                                    <DatePicker date={newLeg.fechaRetorno} setDate={d => setNewLeg(prev => ({...prev, fechaRetorno: d!}))} />
                                </div>
                            </div>
                        </div>
                        <div className="mini-summary mt-4 p-3 bg-blue-50 border border-blue-200 rounded-md text-sm">
                            <p>Días de estancia: <span className="font-semibold">{dias}</span></p>
                            <p>Alimentación (N-1): <span className="font-semibold">{formatCurrency(resumenAlimentacion)}</span></p>
                            <p>Transporte (50% Tarifa): <span className="font-semibold">{formatCurrency(resumenTransporte)}</span></p>
                        </div>
                        <div className="modal-footer mt-6 flex justify-end gap-2">
                            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancelar</Button>
                            <Button type="button" className="btn-primary" onClick={handleConfirmLeg}>Agregar al Itinerario</Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    )
};


const Step3 = ({ prevStep }: { prevStep: () => void }) => {
    const { control, watch } = useFormContext<ViaticosData>();
    return (
        <div className="section">
            <div className="section-title">✍️ FIRMA DEL SOLICITANTE</div>
             <div className="firma-container">
                <p className="instrucciones">Yo, <strong>{watch('nombreTrabajador')}</strong>, certifico que la información de este viático es verídica.</p>
                
                <div className="canvas-wrapper">
                    <SignatureField
                        label=""
                        nameFieldName="firmaSolicitanteNombre"
                        signatureFieldName="firmaSolicitanteFirma"
                        control={control}
                        isRequired
                    />
                </div>

                <div className="footer-nav" style={{ justifyContent: 'space-between', background: 'none' }}>
                    <button type="button" className="btn-back" onClick={prevStep}>⬅ Corregir Itinerario</button>
                    <button id="btn-finalizar" type="submit" className="btn-continuar" style={{ background: 'var(--success)' }}>
                        Finalizar y Enviar a {watch('nombreSuperior')} ➜
                    </button>
                </div>
            </div>
        </div>
    )
};

export function ViaticosForm({ initialData, onSubmit, readOnly = false, isLoading = false, plantaPersonal = [], allViaticosData = [] }: ViaticosFormProps) {
    const [step, setStep] = useState(0);
    const { toast } = useToast();
    const [isSearching, setIsSearching] = useState(false);
    
    const form = useForm<ViaticosData>({ resolver: zodResolver(ViaticosDataSchema), defaultValues: defaultFormValues, mode: 'onChange' });
    const { trigger, handleSubmit: handleHookSubmit, getValues, setValue, reset, control, watch } = form;
    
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
        ['firmaSolicitanteNombre', 'firmaSolicitanteFirma']
    ];
  
    const changeStep = async (newStep: number) => {
        if (newStep > step) {
            const fieldsToValidate = stepsFields[step];
            const isValid = await trigger(fieldsToValidate as any, { shouldFocus: true });
            if (!isValid) {
                toast({ title: "Formulario Incompleto", description: "Completa todos los campos requeridos antes de continuar.", variant: "destructive" });
                return;
            }
        }
        setStep(newStep);
    };
    
    if (readOnly) {
      return (
        <div className="main-container">
          <Step1 onSearch={() => {}} isSearching={false} plantaPersonal={plantaPersonal} nextStep={() => {}}/>
          <Step2 allViaticosData={allViaticosData} prevStep={() => {}} nextStep={() => {}}/>
          <Step3 prevStep={() => {}}/>
        </div>
      );
    }

    return (
        <FormProvider {...form}>
            <div className="container">
                 <div className="stepper">
                    <div className={cn("step", step >= 0 && "active")} onClick={() => setStep(0)}>1. Configuración</div>
                    <div className={cn("step", step >= 1 && "active")} onClick={() => changeStep(1)}>2. Itinerario</div>
                    <div className={cn("step", step >= 2 && "active")} onClick={() => changeStep(2)}>3. Firmas</div>
                </div>

                <form onSubmit={handleHookSubmit(handleFinalSubmit)} className="flex-grow flex flex-col">
                    <div className="viaticos-main-content">
                        {step === 0 && <Step1 onSearch={handleSearchByCedula} isSearching={isSearching} plantaPersonal={plantaPersonal} nextStep={() => changeStep(1)} />}
                        {step === 1 && <Step2 allViaticosData={allViaticosData} prevStep={() => changeStep(0)} nextStep={() => changeStep(2)} />}
                        {step === 2 && <Step3 prevStep={() => changeStep(1)} />}
                    </div>
                </form>
            </div>
        </FormProvider>
    );
}
