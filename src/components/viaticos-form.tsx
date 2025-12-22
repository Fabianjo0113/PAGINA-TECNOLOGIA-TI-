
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

const VALORES_BASE = {
    intermunicipal: 74000,
    urbano: 30000,
    alimentacion: 90000,
    viaticoSinPernotar: 30000
};

const Step1 = ({ onSearch, isSearching }: { onSearch: () => void, isSearching: boolean }) => {
    const { control } = useFormContext<ViaticosData>();
    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => { if (event.key === 'Enter') { event.preventDefault(); onSearch(); } };
    const regionOptions = useMemo(() => regions.filter(r => r.slug !== 'general').flatMap(region => region.subRegions ? region.subRegions.map(sub => ({ label: sub.name, value: sub.name.toUpperCase() })) : { label: region.name, value: region.name.toUpperCase() }), []);

    return (
        <div className="space-y-4">
            <FormField control={control} name="fecha" render={({ field }) => ( <FormItem><FormLabel>Fecha Solicitud</FormLabel><DatePicker date={field.value ? new Date(field.value) : undefined} setDate={field.onChange} /></FormItem> )} />
            <FormField control={control} name="nombreTrabajador" render={({ field }) => (<FormItem><FormLabel>Nombre del trabajador</FormLabel><FormControl><Input {...field} readOnly className="field-readonly" /></FormControl><FormMessage /></FormItem>)} />
            <FormField control={control} name="documentoIdentidad" render={({ field }) => (<FormItem><FormLabel>Documento</FormLabel><div className="flex gap-2"><FormControl><Input {...field} onKeyDown={handleKeyDown} /></FormControl><Button type="button" onClick={onSearch} disabled={isSearching} size="icon" className="h-10 w-10"><Search className="h-4 w-4" /></Button></div><FormMessage /></FormItem> )}/>
            <FormField control={control} name="cargo" render={({ field }) => (<FormItem><FormLabel>Cargo</FormLabel><FormControl><Input {...field} readOnly className="field-readonly" /></FormControl><FormMessage /></FormItem>)} />
            <FormField control={control} name="dependencia" render={({ field }) => (<FormItem><FormLabel>Dependencia</FormLabel><FormControl><Input {...field} readOnly className="field-readonly" /></FormControl><FormMessage /></FormItem>)} />
            <FormField control={control} name="nombreSuperior" render={({ field }) => (<FormItem><FormLabel>Nombre superior</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
            <FormField control={control} name="cargoSuperior" render={({ field }) => (<FormItem><FormLabel>Cargo del Superior</FormLabel><FormControl><Input {...field} readOnly className="field-readonly" /></FormControl><FormMessage /></FormItem>)} />
            <FormField control={control} name="ciudadMunicipio" render={({ field }) => (<FormItem><FormLabel>Ciudad/Municipio Base</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
            <FormField control={control} name="regional" render={({ field }) => ( <FormItem><FormLabel>Regional</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{regionOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
            <FormField control={control} name="descripcion" render={({ field }) => ( <FormItem><FormLabel>Descripción de la Actividad</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent><ScrollArea className="h-[200px]">{viaticoDescriptionOptions.map(option => (<SelectItem key={option.label} value={option.value}>{option.label}</SelectItem>))}</ScrollArea></SelectContent></Select><FormMessage /></FormItem> )} />
            <FormField control={control} name="equipoSerial" render={({ field }) => (<FormItem><FormLabel>Serial del Equipo (Opcional)</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)} />
        </div>
    );
};

const Step2 = () => {
    const { control, getValues, setValue, watch } = useFormContext<ViaticosData>();
    const { fields, append, remove } = useFieldArray({ control, name: "items" });

    const handleDestinoChange = (index: number, value: string) => {
        const currentItems = getValues('items');
        currentItems[index].destino = value.toUpperCase();
        
        // Recalculate all items whenever a destination changes
        const recalculatedItems = currentItems.map((item, idx) => {
            const esUltimo = idx === currentItems.length - 1 && idx > 0 && item.destino === "MAGANGUE";
            const vInter = esUltimo ? VALORES_BASE.intermunicipal : VALORES_BASE.intermunicipal * 0.5;
            const vUrbano = esUltimo ? 0 : VALORES_BASE.urbano;
            const vAlim = esUltimo ? 0 : VALORES_BASE.alimentacion;
            return {
                ...item,
                transporteIntermunicipal: vInter,
                transporteUrbano: vUrbano,
                alimentacion: vAlim,
            };
        });

        setValue('items', recalculatedItems, { shouldDirty: true });
    };

    const handleAddTramo = () => {
        const lastItem = fields.length > 0 ? getValues(`items.${fields.length - 1}`) : null;
        const newOrigin = lastItem ? lastItem.destino : "MAGANGUE";

        append({
            fechaSalida: new Date(),
            fechaRetorno: addDays(new Date(), 1),
            origen: newOrigin,
            destino: '',
            transporteIntermunicipal: VALORES_BASE.intermunicipal * 0.5,
            transporteUrbano: VALORES_BASE.urbano,
            viaticoPernoctado: 0,
            viaticosSinPernotar: VALORES_BASE.viaticoSinPernotar,
            alimentacion: VALORES_BASE.alimentacion,
        });
    };

    const TotalDisplay = () => {
      const items = watch('items');
      const totalGeneral = useMemo(() => items.reduce((acc, item) => acc + (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0), 0), [items]);
      useEffect(() => { setValue('valorEnLetras', numberToWords(totalGeneral) + ' PESOS M/CTE'); }, [totalGeneral, setValue]);
      return (
        <div className="summary-card">
          <div className="total-info">
            <label>TOTAL A LIQUIDAR</label>
            <h1 id="granTotal">{formatCurrency(totalGeneral)}</h1>
            <p id="totalLetras" className="letras">{getValues('valorEnLetras')}</p>
          </div>
        </div>
      );
    };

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
                            <th></th>
                        </tr>
                    </thead>
                    <tbody id="tableBody">
                        {fields.map((item, index) => {
                             const esUltimo = index === fields.length - 1 && index > 0 && item.destino === "MAGANGUE";
                             const subtotal = (item.transporteIntermunicipal || 0) + (item.transporteUrbano || 0) + (item.alimentacion || 0) + (item.viaticosSinPernotar || 0);
                             return (
                                 <tr key={item.id}>
                                    <td><Input value={item.origen} readOnly className="bg-muted"/></td>
                                    <td><Input placeholder="Destino" defaultValue={item.destino} onChange={e => handleDestinoChange(index, e.target.value)} /></td>
                                    <td>
                                        {formatCurrency(item.transporteIntermunicipal)}
                                        <span className="badge-ruta">{esUltimo ? 'REGRESO 100%' : 'RUTA 50%'}</span>
                                    </td>
                                    <td>{formatCurrency(item.transporteUrbano)}</td>
                                    <td>{formatCurrency(item.alimentacion)}</td>
                                    <td style={{fontWeight:'bold', color:'var(--primary)'}}>{formatCurrency(subtotal)}</td>
                                    <td><Button type="button" variant="destructive" size="sm" onClick={() => remove(index)}>Quitar</Button></td>
                                </tr>
                             )
                        })}
                    </tbody>
                </table>
            </div>
            <div className="controls">
                <Button type="button" onClick={handleAddTramo} className="btn-secondary">+ Agregar Tramo</Button>
            </div>
            <TotalDisplay />
        </section>
    );
};

const Step3 = () => {
    const { control } = useFormContext<ViaticosData>();
    return (
        <div className="space-y-6">
            <SignatureField label="Firma del Solicitante" nameFieldName="firmaSolicitanteNombre" signatureFieldName="firmaSolicitanteFirma" control={control} isRequired />
            <SignatureField label="Firma de quien autoriza" nameFieldName="firmaAutorizaNombre" signatureFieldName="firmaAutorizaFirma" control={control} />
        </div>
    );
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


export function ViaticosForm({ initialData, onSubmit, readOnly = false, isLoading = false, plantaPersonal = [] }: ViaticosFormProps) {
    const { toast } = useToast();
    const [step, setStep] = useState(0);
    const [isSearching, setIsSearching] = useState(false);
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [alertInfo, setAlertInfo] = useState({ title: '', description: '' });
    const [unlockedSteps, setUnlockedSteps] = useState([true, false, false]);

    const form = useForm<ViaticosData>({ resolver: zodResolver(ViaticosDataSchema), defaultValues: defaultFormValues, mode: 'onChange' });
    const { trigger, handleSubmit: handleHookSubmit, getValues, setValue, reset } = form;

    const stepsFields: (keyof ViaticosData)[][] = [
        ['nombreTrabajador', 'documentoIdentidad', 'cargo', 'dependencia', 'nombreSuperior', 'cargoSuperior', 'ciudadMunicipio', 'regional', 'descripcion'],
        ['items'],
        ['firmaSolicitanteFirma', 'firmaSolicitanteNombre']
    ];

     useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
          if (user && !initialData) {
            const profile = await getUserProfile(user.uid);
            if (profile) {
              const plantaInfo = plantaPersonal.find(p => p.identificacion === profile.documentoIdentidad);
              const superiorInfo = plantaPersonal.find(p => `${p.nombres} ${p.apellidos}`.trim() === profile.nombreSuperior?.trim());
              
              form.reset({
                  ...defaultFormValues,
                  nombreTrabajador: profile.displayName || '',
                  documentoIdentidad: profile.documentoIdentidad || '',
                  cargo: profile.cargo || '',
                  dependencia: profile.dependencia || '',
                  nombreSuperior: profile.nombreSuperior || '',
                  cargoSuperior: superiorInfo?.descripcion_cargo || profile.cargoSuperior || '',
                  ciudadMunicipio: profile.location || '',
                  regional: profile.regional || '',
                  firmaSolicitanteNombre: profile.displayName || '',
              });
            }
          } else if (initialData) {
              form.reset(initialData);
          }
        });
        return () => unsubscribe();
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
    
    const handleStepNavigation = async (targetStep: number) => {
        if (!unlockedSteps[targetStep]) return;
        
        if (targetStep > step) { // Moving forward
            const isValid = await trigger(stepsFields[step] as any);
            if (isValid) {
                setStep(targetStep);
            }
        } else { // Moving backward
            setStep(targetStep);
        }
    };
    
    useEffect(() => {
        const validateCurrentStep = async () => {
            const isValid = await trigger(stepsFields[step] as any);
            if (isValid && step + 1 < unlockedSteps.length && !unlockedSteps[step + 1]) {
                const newUnlocked = [...unlockedSteps];
                newUnlocked[step + 1] = true;
                setUnlockedSteps(newUnlocked);
            }
        };
        validateCurrentStep();
    }, [form.watch()]); 


    const handleFinalSubmit = async (data: ViaticosData) => { if (!readOnly && onSubmit) await onSubmit(data); };
    const stepLabels = ['General', 'Itinerario', 'Firma'];
    
    return (
        <FormProvider {...form}>
            <div className="travel-module">
                <div className="stepper-wrapper">
                    {stepLabels.map((label, index) => (
                        <div key={label} className={cn("step", step === index && 'active', step > index && 'completed', !unlockedSteps[index] && 'disabled')} onClick={() => handleStepNavigation(index)}>
                            <div className="circle">{index + 1}</div>
                            <span>{label}</span>
                        </div>
                    ))}
                </div>
                <form onSubmit={handleHookSubmit(handleFinalSubmit)} className="w-full">
                    <div className="main-content">
                        <header>
                            <h2>Módulo de Viáticos y Transportes</h2>
                            <span className="badge">FOR-ADM-03</span>
                        </header>
                        
                        <div className="main-content-container">
                            {step === 0 && <Step1 onSearch={handleSearchByCedula} isSearching={isSearching} />}
                            {step === 1 && <Step2 />}
                            {step === 2 && <Step3 />}
                        </div>
                        
                        <div className="flex justify-between mt-8 p-6 border-t">
                            <Button type="button" variant="outline" onClick={() => handleStepNavigation(step - 1)} disabled={step === 0}>Anterior</Button>
                            {step < 2 ? (
                                <Button type="button" onClick={() => handleStepNavigation(step + 1)}>Siguiente</Button>
                            ) : (
                               <Button size="lg" type="submit" disabled={isLoading}>
                                   {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                                   Guardar Solicitud
                               </Button>
                            )}
                        </div>
                    </div>
                </form>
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
