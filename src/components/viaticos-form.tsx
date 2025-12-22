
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

export function ViaticosForm({ initialData, onSubmit, readOnly = false, isLoading = false, plantaPersonal = [] }: ViaticosFormProps) {
    const { toast } = useToast();
    const [isSearching, setIsSearching] = useState(false);
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [alertInfo, setAlertInfo] = useState({ title: '', description: '' });

    const form = useForm<ViaticosData>({ resolver: zodResolver(ViaticosDataSchema), defaultValues: defaultFormValues, mode: 'onChange' });
    const { trigger, handleSubmit: handleHookSubmit, getValues, setValue, reset, control } = form;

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
    
    const handleFinalSubmit = async (data: ViaticosData) => { if (!readOnly && onSubmit) await onSubmit(data); };
    
    return (
        <FormProvider {...form}>
            <div className="container">
                <div className="header">
                    <div><strong>Diligenciar Solicitud de Viático</strong><br /><small>FOR-ADM-03</small></div>
                    <div id="fecha-actual">{format(new Date(), "dd 'de' MMMM 'de' yyyy", { locale: es })}</div>
                </div>

                <form onSubmit={handleHookSubmit(handleFinalSubmit)}>
                    <div className="section-box">
                        <div className="section-title">👤 DATOS DEL SOLICITANTE</div>
                        <div className="grid-layout">
                            <FormField name="nombreTrabajador" render={({ field }) => ( <div className="input-group"><label>Nombre del Trabajador</label><Input {...field} readOnly className="field-readonly" /></div> )} />
                            <FormField name="documentoIdentidad" render={({ field }) => ( <div className="input-group"><label>Documento</label><Input {...field} readOnly className="field-readonly" /></div> )} />
                            <FormField name="cargo" render={({ field }) => ( <div className="input-group"><label>Cargo</label><Input {...field} readOnly className="field-readonly" /></div> )} />
                            <FormField name="dependencia" render={({ field }) => ( <div className="input-group"><label>Dependencia</label><Input {...field} readOnly className="field-readonly" /></div> )} />
                            <FormField name="regional" render={({ field }) => ( <div className="input-group"><label>Regional</label><Input {...field} readOnly className="field-readonly" /></div> )} />
                        </div>
                    </div>

                    <div className="section-box">
                        <div className="section-title">👔 APROBACIÓN Y ÁMBITO</div>
                        <div className="grid-layout">
                             <FormField name="nombreSuperior" render={({ field }) => ( <div className="input-group"><label>Nombre Superior</label><Input {...field} readOnly className="field-readonly" /></div> )} />
                             <FormField name="cargoSuperior" render={({ field }) => ( <div className="input-group"><label>Cargo del Superior</label><Input {...field} readOnly className="field-readonly" /></div> )} />
                             <FormField name="ambito" render={({ field }) => ( <div className="input-group"><label>Tipo de Viaje</label><Select onValueChange={field.onChange} defaultValue={field.value}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="intermunicipal">Intermunicipal</SelectItem><SelectItem value="regional">Regional</SelectItem></SelectContent></Select></div>)} />
                            <div className="input-group"><label>Modalidad</label><Select defaultValue="terrestre"><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="terrestre">Transporte Terrestre</SelectItem><SelectItem value="aereo">Aéreo</SelectItem></SelectContent></Select></div>
                            <FormField name="aplicaHotel" render={({ field }) => ( <div className="input-group"><label>¿Aplica Hotel?</label><Select onValueChange={v => field.onChange(v === 'true')} value={String(field.value)}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="true">Sí</SelectItem><SelectItem value="false">No</SelectItem></SelectContent></Select></div>)} />
                            <div className="input-group full-width"><label>Justificación de la Actividad</label><Textarea rows={2} placeholder="Describa el motivo del desplazamiento..." {...form.register('descripcion')} /></div>
                        </div>
                    </div>

                     <div className="footer-nav">
                        {/* This button is illustrative. The form submission will handle moving to the next logical step if needed. */}
                        <Button type="submit" className="btn-next">
                           Guardar y Finalizar Solicitud ➜
                        </Button>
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
