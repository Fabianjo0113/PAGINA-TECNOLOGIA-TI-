"use client";

import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { useForm, useFieldArray, Controller, FormProvider, useFormContext, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ViaticosDataSchema, type ViaticosData, type PlantaPersonalData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { PlusCircle, Save, Trash2, Loader2, Search, X, Calculator, ArrowRight, ArrowLeft, User, FileText, FileSignature, ClipboardCheck } from 'lucide-react';
import { format, differenceInCalendarDays, addDays, isValid } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn, numberToWords } from '@/lib/utils';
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
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [alertInfo, setAlertInfo] = useState({ title: '', description: '' });

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          onSearch();
        }
    };
    
    return (
        <div className="section-box">
             <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{alertInfo.title}</AlertDialogTitle>
                        <AlertDialogDescription>{alertInfo.description}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <ShadcnAlertDialogFooter>
                        <AlertDialogAction onClick={() => setIsAlertOpen(false)}>Cerrar</AlertDialogAction>
                    </ShadcnAlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            <div className="section-title">👤 DATOS DEL SOLICITANTE</div>
            <div className="grid-layout">
                <div className="input-group">
                    <label>Nombre del Trabajador</label>
                    <FormField control={control} name="nombreTrabajador" render={({ field }) => ( <Input {...field} readOnly className="field-readonly" /> )} />
                </div>
                 <div className="input-group">
                    <label>Documento</label>
                     <div className="flex items-center gap-2">
                         <FormField control={control} name="documentoIdentidad" render={({ field }) => ( <Input {...field} onKeyDown={handleKeyDown} /> )} />
                         <Button type="button" variant="outline" size="icon" onClick={onSearch} disabled={isSearching}>{isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}</Button>
                    </div>
                </div>
                <div className="input-group">
                    <label>Cargo</label>
                    <FormField control={control} name="cargo" render={({ field }) => ( <Input {...field} readOnly className="field-readonly" /> )} />
                </div>
                <div className="input-group">
                    <label>Dependencia</label>
                    <FormField control={control} name="dependencia" render={({ field }) => ( <Input {...field} readOnly className="field-readonly" /> )} />
                </div>
                 <div className="input-group">
                    <label>Regional</label>
                    <FormField control={control} name="regional" render={({ field }) => ( <Input {...field} readOnly className="field-readonly" /> )} />
                </div>
            </div>
             <div className="section-title mt-6">👔 APROBACIÓN Y ÁMBITO</div>
             <div className="grid-layout">
                 <div className="input-group">
                    <label>Nombre Superior</label>
                    <FormField control={control} name="nombreSuperior" render={({ field }) => ( <Input {...field} readOnly className="field-readonly" /> )} />
                </div>
                 <div className="input-group">
                    <label>Cargo del Superior</label>
                    <FormField control={control} name="cargoSuperior" render={({ field }) => ( <Input {...field} readOnly className="field-readonly" /> )} />
                </div>
                 <div className="input-group">
                    <label>Ciudad/Municipio</label>
                    <FormField control={control} name="ciudadMunicipio" render={({ field }) => ( <Input {...field} readOnly className="field-readonly" /> )} />
                </div>
                 <div className="input-group">
                    <label>Tipo de Viaje</label>
                     <select disabled><option>Intermunicipal</option></select>
                </div>
                 <div className="input-group">
                    <label>Modalidad</label>
                    <select disabled><option>Transporte Terrestre</option></select>
                </div>
                 <div className="input-group full-width">
                     <label>Justificación de la Actividad</label>
                    <FormField control={control} name="descripcion" render={({ field }) => ( <textarea {...field} rows={2}></textarea> )} />
                </div>
            </div>
        </div>
    );
};

const Step2 = ({ allViaticosData }: { allViaticosData: any[] }) => {
    const { control, getValues, setValue } = useFormContext<ViaticosData>();
    const { fields, append, remove } = useFieldArray({ control, name: "items" });
    const { toast } = useToast();

    const calculateTotals = useCallback(() => {
        const items = getValues().items;
        const total = items.reduce((acc, item) => {
            return acc + (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0);
        }, 0);
        setValue('valorEnLetras', `${numberToWords(total)} PESOS M/CTE`.toUpperCase());
    }, [getValues, setValue]);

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
        
        const rates = getViaticoRates(origen, newDestination, allViaticosData);
        
        if (rates) {
            const [pernoctado, sinPernotar, intermunicipal] = rates;
            const days = differenceInCalendarDays(getValues(`items.${index}.fechaRetorno`), getValues(`items.${index}.fechaSalida`)) + 1;
            
            const vInter = esRegreso ? (intermunicipal || 0) : (intermunicipal || 0) * 0.5;
            const vUrbano = esRegreso ? 0 : (transporteUrbanoData.find(t => t.ciudad.toUpperCase() === newDestination.toUpperCase())?.valorDiario || 10000) * days;
            const vAlim = esRegreso ? 0 : (alimentacionData.find(a => a.ciudad.toUpperCase() === newDestination.toUpperCase())?.valorDiario || 30000) * days;
            const vPernoctado = aplicaHotel ? (pernoctado || 0) * (days -1) : 0;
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
         <section id="itinerary-section">
            <div className="table-container">
                <table id="travelTable">
                    <thead>
                        <tr>
                            <th>Origen</th>
                            <th>Destino</th>
                            <th>Transp. Interm.</th>
                            <th>Urbano</th>
                            <th>Alimentación</th>
                            <th>Subtotal</th>
                        </tr>
                    </thead>
                    <tbody id="tableBody">
                         {fields.map((field, index) => {
                             const item = getValues().items[index];
                             const subtotal = (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0);
                             const esUltimo = item.destino?.toUpperCase() === 'MAGANGUE';
                             return (
                                <tr key={field.id}>
                                    <td>{item.origen}</td>
                                    <td><Input type="text" placeholder="Destino" defaultValue={item.destino} onBlur={(e) => handleDestinationChange(index, e.target.value)} /></td>
                                    <td>
                                        {formatCurrency(item.transporteIntermunicipal)}
                                        <span className="badge-ruta">{esUltimo ? 'REGRESO 100%' : 'RUTA 50%'}</span>
                                    </td>
                                    <td>{formatCurrency(item.transporteUrbano)}</td>
                                    <td>{formatCurrency(item.alimentacion)}</td>
                                    <td style={{fontWeight:'bold', color:'var(--primary)'}}>{formatCurrency(subtotal)}</td>
                                </tr>
                             )
                         })}
                    </tbody>
                </table>
            </div>

            <div className="controls">
                <button type="button" onClick={handleAddItem} className="btn-secondary">+ Agregar Tramo</button>
            </div>

            <div className="summary-card">
                <div className="total-info">
                    <label>TOTAL A LIQUIDAR</label>
                    <h1 id="granTotal">{formatCurrency(totalGeneral)}</h1>
                    <p id="totalLetras" className="letras">{getValues('valorEnLetras')}</p>
                </div>
            </div>
        </section>
    )
};

const Step3 = () => {
    const { control } = useFormContext<ViaticosData>();
    return (
        <div className="section-box">
             <div className="section-title">✍️ FIRMA Y FINALIZACIÓN</div>
             <p className="text-muted-foreground mb-4">Por favor, revisa que toda la información sea correcta antes de firmar y enviar la solicitud.</p>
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
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [alertInfo, setAlertInfo] = useState({ title: '', description: '' });

    const form = useForm<ViaticosData>({ resolver: zodResolver(ViaticosDataSchema), defaultValues: defaultFormValues, mode: 'onChange' });
    const { trigger, handleSubmit: handleHookSubmit, getValues, setValue, reset, control } = form;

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
                        form.reset({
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
                        });
                    }
                }
            });
        }
    }, [initialData, form, plantaPersonal]);
    
    const handleSearchByCedula = async () => {
        const cedula = getValues("documentoIdentidad");
        if (!cedula) {
            setAlertInfo({ title: "Error", description: "Por favor ingrese un documento de identidad." });
            setIsAlertOpen(true);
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
            setAlertInfo({ title: "No encontrado", description: "No se encontró ningún usuario con ese documento en la planta de personal." });
            setIsAlertOpen(true);
        }
    };

    const handleFinalSubmit = async (data: ViaticosData) => { if (!readOnly && onSubmit) await onSubmit(data); };

    const stepsFields: (keyof ViaticosData)[][] = [
        ['nombreTrabajador', 'documentoIdentidad', 'cargo', 'dependencia', 'nombreSuperior', 'cargoSuperior', 'descripcion'],
        ['items'],
        ['firmaSolicitanteNombre', 'firmaSolicitanteFirma', 'firmaAutorizaNombre', 'firmaAutorizaFirma']
    ];

    const changeStep = async (newStep: number) => {
        if (newStep > step) {
            const fieldsToValidate = stepsFields.slice(0, newStep).flat();
            const isValid = await trigger(fieldsToValidate as any, { shouldFocus: true });
            if (!isValid) {
                toast({ title: "Formulario Incompleto", description: "Por favor, completa todos los campos requeridos antes de continuar.", variant: "destructive" });
                return;
            }
        }
        setStep(newStep);
    };

    return (
        <FormProvider {...form}>
            <div className="container">
                <div className="header">
                    <div><strong>Diligenciar Solicitud de Viático</strong><br /><small>FOR-ADM-03</small></div>
                    <div id="fecha-actual">{format(new Date(), "dd 'de' MMMM 'de' yyyy", { locale: es })}</div>
                </div>

                <form onSubmit={handleHookSubmit(handleFinalSubmit)} className="viaticos-main-content">
                    {step === 0 && <Step1 onSearch={handleSearchByCedula} isSearching={isSearching} />}
                    {step === 1 && <Step2 allViaticosData={allViaticosData} />}
                    {step === 2 && <Step3 />}
                </form>

                <div className="footer-nav">
                    {step > 0 && (
                        <button type="button" className="btn-back" onClick={() => changeStep(step - 1)}>
                            ⬅ Regresar
                        </button>
                    )}
                    {step < 2 ? (
                        <button type="button" className="btn-next" onClick={() => changeStep(step + 1)}>
                            Siguiente ➜
                        </button>
                    ) : (
                         <button type="button" className="btn-next" onClick={handleHookSubmit(handleFinalSubmit)} disabled={isLoading}>
                           {isLoading ? 'Guardando...' : 'Finalizar Solicitud'}
                        </button>
                    )}
                </div>
            </div>
             <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{alertInfo.title}</AlertDialogTitle>
                        <AlertDialogDescription>{alertInfo.description}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <ShadcnAlertDialogFooter>
                        <AlertDialogAction onClick={() => setIsAlertOpen(false)}>Cerrar</AlertDialogAction>
                    </ShadcnAlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </FormProvider>
    );
}
