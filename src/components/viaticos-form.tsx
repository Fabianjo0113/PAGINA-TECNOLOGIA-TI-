
      
"use client";

import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { useForm, useFieldArray, Controller, FormProvider, useFormContext, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ViaticosDataSchema, type ViaticosData, type PlantaPersonalData } from '@/lib/schema';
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
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, DialogClose } from './ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Label } from './ui/label';
import { useRouter } from 'next/navigation';
import { Checkbox } from './ui/checkbox';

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
  plantaPersonal: (PlantaPersonalData & { id: string })[];
  allViaticosData: any[];
}

const Step1 = ({ nextStep, allViaticosData, ambito }: { nextStep: () => void; allViaticosData: any[], ambito?: 'regional' | 'interregional' }) => {
    const { getValues, setValue, watch, trigger, control } = useFormContext<ViaticosData>();
    
    const [benefits, setBenefits] = useState({
      aplicaHotel: getValues('aplicaHotel') || false,
      aplicaAlimentacion: getValues('aplicaAlimentacion') || false,
      aplicaTransporte: getValues('aplicaTransporte') || false,
      aplicaTransporteAereo: getValues('aplicaTransporteAereo') || false,
      aplicaViaticoSinPernotar: getValues('aplicaViaticoSinPernotar') || false,
    });
    
    const [dateValidationMessage, setDateValidationMessage] = useState<React.ReactNode>('');
    const [isDateError, setIsDateError] = useState(false);
    const [isCalendarPanelOpen, setIsCalendarPanelOpen] = useState(false);
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    
    const municipioOptions = useMemo(() => {
        if (ambito === 'interregional') {
            return ['CARTAGENA', 'BARRANQUILLA', 'SANTA MARTA', 'MONTERIA', 'SINCELEJO', 'EL CARMEN DE BOLIVAR', 'MAGANGUE']
                .sort()
                .map(m => ({ label: m, value: m }));
        }
        const uniqueMunicipios = [...new Set(allViaticosData.map(item => item.municipio.trim()))];
        return uniqueMunicipios.sort().map(m => ({ label: m, value: m }));
    }, [allViaticosData, ambito]);

    const validateStep = useCallback(async () => {
        const fInicio = getValues('items.0.fechaSalida');
        const fRegreso = getValues('items.0.fechaRetorno');
        const destino = getValues('items.0.destino');

        if (!destino) {
            setIsAlertOpen(true);
            return false;
        }

        if (fInicio && fRegreso && isValid(new Date(fInicio)) && isValid(new Date(fRegreso))) {
            if (new Date(fRegreso) < new Date(fInicio) && !isSameDay(new Date(fRegreso), new Date(fInicio))) {
                 setIsDateError(true);
                 setDateValidationMessage(<span className="text-red-500 font-bold">La fecha de regreso no puede ser anterior a la de llegada.</span>);
                 return false;
            }
            setIsDateError(false);
            const diasTotales = differenceInCalendarDays(new Date(fRegreso), new Date(fInicio)) + 1;
            const diasLiquidar = Math.max(0, diasTotales - 1);
            setDateValidationMessage(<>✅ Días Totales: {diasTotales} | <strong>A Liquidar (N-1): {diasLiquidar}</strong></>);
            return true;
        }
        return true; 
    }, [getValues]);

    const handleNext = async () => {
        const isValid = await validateStep();
        if (isValid) {
            nextStep();
        }
    }


    const toggleBenefit = (benefit: keyof typeof benefits) => {
        setBenefits(prev => {
            const newState = { ...prev, [benefit]: !prev[benefit] };
            
            setValue('aplicaHotel', newState.aplicaHotel, { shouldDirty: true });
            setValue('aplicaAlimentacion', newState.aplicaAlimentacion, { shouldDirty: true });
            setValue('aplicaTransporte', newState.aplicaTransporte, { shouldDirty: true });
            setValue('aplicaTransporteAereo', newState.aplicaTransporteAereo, { shouldDirty: true });
            setValue('aplicaViaticoSinPernotar', newState.aplicaViaticoSinPernotar, { shouldDirty: true });
            
            // Also update the first item in the array
            setValue('items.0.aplicaHotel', newState.aplicaHotel, { shouldDirty: true });
            setValue('items.0.aplicaAlimentacion', newState.aplicaAlimentacion, { shouldDirty: true });
            setValue('items.0.aplicaTransporte', newState.aplicaTransporte, { shouldDirty: true });
            setValue('items.0.aplicaTransporteAereo', newState.aplicaTransporteAereo, { shouldDirty: true });
            setValue('items.0.aplicaViaticoSinPernotar', newState.aplicaViaticoSinPernotar, { shouldDirty: true });

            const anyBenefitSelected = Object.values(newState).some(v => v);
            setIsCalendarPanelOpen(anyBenefitSelected);

            if(!anyBenefitSelected) {
                setDateValidationMessage('');
            }
            return newState;
        });
    };
    
    const isButtonDisabled = isCalendarPanelOpen && (isDateError || !getValues('items.0.fechaSalida') || !getValues('items.0.fechaRetorno'));

    return (
      <div className="main-wrapper">
        <h2 style={{marginTop:0, color:'var(--mutual-dark)'}}>Diligenciar Solicitud de Viático {ambito === 'interregional' && 'Interregional'}</h2>
    
        <div className="stepper">
            <div className="step active"><div className="step-circle">1</div>Configuración</div>
            <div className="step"><div className="step-circle">2</div>Itinerario y Costos</div>
            <div className="step"><div className="step-circle">3</div>Firma y Envío</div>
        </div>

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
                        <Combobox
                            options={viaticoDescriptionOptions}
                            value={field.value}
                            onChange={field.onChange}
                            placeholder="Buscar actividad..."
                            useInternalSearch={true}
                        />
                    )} />
                </div>
            </div>
             <div className="grupo-input">
                <label>Municipio de Destino</label>
                <div className="input-wrapper">
                    <FormField control={control} name="items.0.destino" render={({ field }) => (
                        <Combobox options={municipioOptions} value={field.value} onChange={(v) => { field.onChange(v); validateStep(); }} placeholder="Seleccionar municipio..." useInternalSearch/>
                    )} />
                </div>
            </div>
            <div className="grupo-input">
                <label>Llegada al Destino</label>
                <FormField control={control} name="items.0.fechaSalida" render={({ field }) => ( <DatePicker date={field.value} setDate={(d) => {field.onChange(d); validateStep();}} disabled={{before: new Date()}} /> )} />
            </div>
            <div className="grupo-input">
                <label>Salida del Destino</label>
                <FormField control={control} name="items.0.fechaRetorno" render={({ field }) => ( <DatePicker date={field.value} setDate={(d) => {field.onChange(d); validateStep();}} disabled={{before: watch('items.0.fechaSalida') || new Date()}} /> )} />
            </div>
        </div>


        <div className="seccion-beneficios-pro">
            <label className="titulo-seccion">Seleccione los beneficios de la solicitud:</label>
            <div className="grid-beneficios">
                {(Object.keys(benefits) as Array<keyof typeof benefits>).map(key => {
                    const icons = { aplicaHotel: '🏨', aplicaAlimentacion: '🍽️', aplicaTransporte: '🚌', aplicaTransporteAereo: '✈️', aplicaViaticoSinPernotar: '⚡' };
                    
                    let label = 'T. Intermunicipal';
                    if (ambito === 'interregional') {
                        label = 'T. Interregional';
                    }
                    
                    const names = { aplicaHotel: 'Hospedaje', aplicaAlimentacion: 'Alimentación', aplicaTransporte: label, aplicaTransporteAereo: 'Aéreo', aplicaViaticoSinPernotar: 'Sin Pernotar' };
                    
                    if (key === 'aplicaTransporteAereo' && ambito !== 'interregional') {
                        return null;
                    }

                    return (
                        <label key={key} className="tarjeta-selector">
                            <input type="checkbox" checked={benefits[key]} onChange={() => toggleBenefit(key)} />
                            <div className="contenido-tarjeta"><div className="icono-flotante">{icons[key]}</div><span className="titulo-tarjeta">{names[key]}</span><div className="check-estado">✓</div></div>
                        </label>
                    )
                })}
            </div>
        </div>
        
        <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Campo Requerido</AlertDialogTitle>
                    <AlertDialogDescription>
                        Por favor, selecciona un municipio de destino antes de continuar.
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

const Step2 = ({ allViaticosData, prevStep, nextStep, ambito }: { allViaticosData: any[], prevStep: () => void, nextStep: () => void, ambito?: 'regional' | 'interregional' }) => {
    const { control, getValues, setValue, watch } = useFormContext<ViaticosData>();
    const { fields, append, remove, update } = useFieldArray({ control, name: "items" });
    const { toast } = useToast();
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingLegIndex, setEditingLegIndex] = useState<number | null>(null);

    const municipioOptions = useMemo(() => {
        if (ambito === 'interregional') {
            return ['CARTAGENA', 'BARRANQUILLA', 'SANTA MARTA', 'MONTERIA', 'SINCELEJO', 'EL CARMEN DE BOLIVAR', 'MAGANGUE']
                .sort()
                .map(m => ({ label: m, value: m }));
        }
        const uniqueMunicipios = [...new Set(allViaticosData.map(item => item.municipio.trim()))];
        return uniqueMunicipios.sort().map(m => ({ label: m, value: m }));
    }, [allViaticosData, ambito]);
    
    const [legData, setLegData] = useState<{origen: string, destino: string, fechaSalida: Date, fechaRetorno: Date, aplicaHotel: boolean, aplicaAlimentacion: boolean, aplicaTransporte: boolean, aplicaTransporteAereo: boolean, aplicaViaticoSinPernotar: boolean}>({
        origen: '', destino: '', fechaSalida: new Date(), fechaRetorno: addDays(new Date(), 1), aplicaHotel: false, aplicaAlimentacion: false, aplicaTransporte: false, aplicaTransporteAereo: false, aplicaViaticoSinPernotar: false
    });
    
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [alertInfo, setAlertInfo] = useState({ title: '', description: '' });

     const recalculateAllCosts = useCallback(() => {
        const items = getValues().items;
        const tripOrigin = getValues('ciudadMunicipio') || (items.length > 0 ? items[0].origen : '');
    
        items.forEach((_, index) => {
            const item = getValues(`items.${index}`);
            const rates = getViaticoRates(item.origen, item.destino, allViaticosData);
            
            let costoTrans = 0, vUrbano = 0, vAlim = 0, vPernoctado = 0, vSinPernotar = 0;
    
            if (item.fechaSalida && item.fechaRetorno) {
                const diasCalendario = differenceInCalendarDays(new Date(item.fechaRetorno), new Date(item.fechaSalida)) + 1;
                const diasLiquidar = Math.max(0, diasCalendario - 1);
                
                if (item.aplicaTransporte && !item.aplicaTransporteAereo) {
                    costoTrans = (item.origen.toUpperCase() === item.destino.toUpperCase()) ? 0 : (rates?.transporte || 0) * 0.5;
                }
                
                if (item.aplicaAlimentacion) {
                    vAlim = (alimentacionData.find(a => a.ciudad.toUpperCase() === item.destino.toUpperCase())?.valorDiario || 30000) * diasLiquidar;
                }
    
                if (item.aplicaHotel) {
                    vPernoctado = (rates?.pernoctado || 0) * diasLiquidar;
                }

                const isReturnToOrigin = item.destino?.toUpperCase() === tripOrigin?.toUpperCase();
                 if (item.aplicaViaticoSinPernotar && (diasCalendario === 1 || isReturnToOrigin)) {
                    vSinPernotar = rates?.sinPernotar || 30000;
                }
    
                vUrbano = (transporteUrbanoData.find(t => t.ciudad.toUpperCase() === item.destino.toUpperCase())?.valorDiario || 10000) * diasLiquidar;
            }
    
            setValue(`items.${index}.transporteIntermunicipal`, costoTrans);
            setValue(`items.${index}.transporteUrbano`, vUrbano);
            setValue(`items.${index}.alimentacion`, vAlim);
            setValue(`items.${index}.viaticoPernoctado`, vPernoctado);
            setValue(`items.${index}.viaticosSinPernotar`, vSinPernotar);
        });
        const total = getValues().items.reduce((acc, item) => acc + (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0), 0);
        setValue('valorEnLetras', `${numberToWords(total)} PESOS M/CTE`.toUpperCase());
    }, [getValues, setValue, allViaticosData]);
    
    useEffect(() => {
        recalculateAllCosts();
    }, [recalculateAllCosts]);

    const openAddLegModal = (index: number | null) => {
        setEditingLegIndex(index);
        if (index !== null) { // Editing existing leg
            const item = getValues(`items.${index}`);
            setLegData({
                origen: item.origen,
                destino: item.destino,
                fechaSalida: new Date(item.fechaSalida),
                fechaRetorno: new Date(item.fechaRetorno),
                aplicaHotel: item.aplicaHotel || false,
                aplicaAlimentacion: item.aplicaAlimentacion || false,
                aplicaTransporte: item.aplicaTransporte || false,
                aplicaTransporteAereo: item.aplicaTransporteAereo || false,
                aplicaViaticoSinPernotar: item.aplicaViaticoSinPernotar || false,
            });
        } else { // Adding new leg
            const lastItem = fields.length > 0 ? getValues(`items.${fields.length - 1}`) : getValues('items.0');
            const fechaSalidaInicial = lastItem.fechaRetorno ? new Date(lastItem.fechaRetorno) : new Date();
            setLegData({
                origen: lastItem.destino || getValues('ciudadMunicipio') || 'MAGANGUÉ',
                destino: '',
                fechaSalida: fechaSalidaInicial,
                fechaRetorno: addDays(fechaSalidaInicial, 1),
                aplicaHotel: getValues('aplicaHotel') || false,
                aplicaAlimentacion: getValues('aplicaAlimentacion') || false,
                aplicaTransporte: getValues('aplicaTransporte') || false,
                aplicaTransporteAereo: getValues('aplicaTransporteAereo') || false,
                aplicaViaticoSinPernotar: getValues('aplicaViaticoSinPernotar') || false,
            });
        }
        setIsModalOpen(true);
    };

    const handleConfirmLeg = () => {
        if (!legData.destino) {
            setAlertInfo({ title: 'Campo Requerido', description: 'Por favor, selecciona un municipio de destino para el tramo.' });
            setIsAlertOpen(true);
            return;
        }
        if (new Date(legData.fechaRetorno) < new Date(legData.fechaSalida) && !isSameDay(new Date(legData.fechaRetorno), new Date(legData.fechaSalida))) {
            setAlertInfo({ title: 'Fechas Inválidas', description: 'La fecha de retorno no puede ser anterior a la de salida.' });
            setIsAlertOpen(true);
            return;
        }

        const newLegData = {
            ...legData,
            transporteIntermunicipal: 0,
            transporteUrbano: 0,
            viaticoPernoctado: 0,
            viaticosSinPernotar: 0,
            alimentacion: 0
        };

        if (editingLegIndex !== null) {
            const oldLegData = getValues(`items.${editingLegIndex}`);
            update(editingLegIndex, newLegData);

            if (oldLegData.destino !== newLegData.destino && editingLegIndex < fields.length - 1) {
                setValue(`items.${editingLegIndex + 1}.origen`, newLegData.destino, { shouldDirty: true });
            }
        } else {
            append(newLegData);
        }
        setIsModalOpen(false);
        setEditingLegIndex(null);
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
    
    const dias = differenceInCalendarDays(legData.fechaRetorno, legData.fechaSalida) + 1;
    const diasLiquidar = Math.max(0, dias - 1);
    const rates = getViaticoRates(legData.origen, legData.destino, allViaticosData);
    const resumenTransporte = (legData.aplicaTransporte && !legData.aplicaTransporteAereo) ? (legData.origen.toUpperCase() === legData.destino.toUpperCase()) ? 0 : (rates?.transporte || 0) * 0.5 : 0;
    const resumenAlimentacion = legData.aplicaAlimentacion ? (alimentacionData.find(a => a.ciudad.toUpperCase() === legData.destino.toUpperCase())?.valorDiario || 30000) * diasLiquidar : 0;
    const resumenPernoctado = legData.aplicaHotel ? (rates?.pernoctado || 0) * diasLiquidar : 0;
    const resumenSinPernotar = legData.aplicaViaticoSinPernotar && (dias === 1 || legData.destino?.toUpperCase() === (getValues('ciudadMunicipio') || '').toUpperCase()) ? (rates?.sinPernotar || 30000) : 0;
    const totalEstimadoTramo = resumenTransporte + resumenAlimentacion + resumenPernoctado + resumenSinPernotar;

    const handleSaveTemplate = () => {
        const currentData = getValues();
        const templateName = `Plantilla: ${currentData.descripcion || currentData.items[0]?.destino || 'Ruta'}`;
        localStorage.setItem(templateName, JSON.stringify(currentData.items));
        toast({ title: 'Plantilla guardada', description: `Se guardó la plantilla "${templateName}" en tu navegador.` });
    };
    
    return (
        <div className="main-wrapper">
             <div className="stepper">
                <div className="step done"><div className="step-circle">✓</div>Configuración</div>
                <div className="step active"><div className="step-circle">2</div>Itinerario y Costos</div>
                <div className="step"><div className="step-circle">3</div>Firma y Envío</div>
            </div>
            <div className="summary-banner">
                <p>Solicitante: <strong>{getValues('nombreTrabajador')}</strong> | Regional: <strong>{getValues('regional')}</strong></p>
            </div>
            <div className="itinerary-container">
                 <table className="itinerary-table">
                    <thead>
                        <tr>
                            <th>Trayecto</th>
                            <th>T. Intermunicipal</th>
                            <th>T. Urbano</th>
                            <th>Alimentación</th>
                            <th>V. Pernoctado</th>
                            <th>V. sin Pernotar</th>
                            <th className='text-right'>Subtotal</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody id="cuerpoTabla">
                        {fields.map((field, index) => {
                            const item = watch(`items.${index}`);
                            const subtotal = (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0);
                            return (
                                <tr key={field.id} className="fila-nueva cursor-pointer hover:bg-muted" onClick={() => openAddLegModal(index)}>
                                    <td>
                                        <div className="flex items-center gap-2">
                                            <Pencil className="h-3 w-3 text-muted-foreground group-hover:text-primary"/>
                                            <span>{item.origen} ➜ {item.destino}</span>
                                        </div>
                                    </td>
                                    <td>{formatCurrency(item.transporteIntermunicipal)}</td>
                                    <td>{formatCurrency(item.transporteUrbano)}</td>
                                    <td>{formatCurrency(item.alimentacion)}</td>
                                    <td>{formatCurrency(item.viaticoPernoctado)}</td>
                                    <td>{formatCurrency(item.viaticosSinPernotar)}</td>
                                    <td className="total-col text-right">{formatCurrency(subtotal)}</td>
                                    <td><Button type="button" variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); remove(index); }}><Trash2 className="h-4 w-4 text-destructive"/></Button></td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                 <div className="flex gap-2">
                    <button type="button" className="btn-add-escala" onClick={() => openAddLegModal(null)}>
                        <span>+</span> Añadir Tramo
                    </button>
                    <button type="button" className="btn-template" onClick={handleSaveTemplate}>Guardar como Plantilla</button>
                </div>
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
                <button type="button" className="btn-next" onClick={nextStep}>Ir a Firmar ➜</button>
            </div>
             <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                 <DialogContent className="sm:max-w-4xl p-0">
                    <DialogHeader className="p-6 pb-0">
                        <DialogTitle>{editingLegIndex !== null ? 'Editar Tramo' : 'Nuevo Tramo'}</DialogTitle>
                        <DialogDescription>Configura los detalles del trayecto y los beneficios asociados.</DialogDescription>
                    </DialogHeader>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
                        <div className="space-y-4">
                            <div className="campo-redondo">
                                <label>Origen</label>
                                <div className="input-fijo">{legData.origen}</div>
                            </div>
                            <div className="campo-redondo">
                                <label>Destino / Actividad</label>
                                <Combobox options={municipioOptions} value={legData.destino} onChange={val => setLegData(prev => ({...prev, destino: val}))} placeholder="Buscar destino..." useInternalSearch/>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="campo-redondo">
                                    <label>Llegada</label>
                                    <DatePicker date={legData.fechaSalida} setDate={d => setLegData(prev => ({...prev, fechaSalida: d!}))} disabled={{ before: new Date(new Date().toDateString()) }}/>
                                </div>
                                <div className="campo-redondo">
                                    <label>Salida</label>
                                    <DatePicker date={legData.fechaRetorno} setDate={d => setLegData(prev => ({...prev, fechaRetorno: d!}))} disabled={{ before: legData.fechaSalida || new Date() }} />
                                </div>
                            </div>
                             <div className="seccion-beneficios-pro mt-4">
                                <label className="titulo-seccion">Beneficios Incluidos</label>
                                <div className="grid-beneficios">
                                    {(['aplicaHotel', 'aplicaAlimentacion', 'aplicaTransporte', 'aplicaTransporteAereo', 'aplicaViaticoSinPernotar'] as const).map(key => {
                                        const icons = { aplicaHotel: '🏨', aplicaAlimentacion: '🍽️', aplicaTransporte: '🚌', aplicaTransporteAereo: '✈️', aplicaViaticoSinPernotar: '⚡' };
                                        
                                        let label = 'T. Intermunicipal';
                                        if (ambito === 'interregional') {
                                            label = 'T. Interregional';
                                        }

                                        const names = { aplicaHotel: 'Hospedaje', aplicaAlimentacion: 'Alimentación', aplicaTransporte: label, aplicaTransporteAereo: 'Aéreo', aplicaViaticoSinPernotar: 'Sin Pernotar' };
                                        if (key === 'aplicaTransporteAereo' && ambito !== 'interregional') return null;
                                        return (
                                            <label key={key} className="tarjeta-selector">
                                                <input type="checkbox" checked={legData[key]} onChange={e => setLegData(prev => ({ ...prev, [key]: e.target.checked }))} />
                                                <div className="contenido-tarjeta"><div className="icono-flotante">{icons[key]}</div><span className="titulo-tarjeta">{names[key]}</span><div className="check-estado">✓</div></div>
                                            </label>
                                        )
                                    })}
                                </div>
                            </div>
                        </div>
                        <div className="bg-slate-50 rounded-xl p-4 flex flex-col">
                            <h4 className="font-semibold text-slate-800 mb-4">Resumen Estimado del Tramo</h4>
                            <div className="space-y-2 text-sm flex-grow">
                                <div className="flex justify-between"><span>Días a liquidar (N-1):</span><span className="font-bold">{diasLiquidar}</span></div>
                                <div className="flex justify-between"><span>T. Intermunicipal:</span><span>{formatCurrency(resumenTransporte)}</span></div>
                                <div className="flex justify-between"><span>Alimentación:</span><span>{formatCurrency(resumenAlimentacion)}</span></div>
                                <div className="flex justify-between"><span>Viático Pernoctado:</span><span>{formatCurrency(resumenPernoctado)}</span></div>
                                <div className="flex justify-between"><span>Viático Sin Pernotar:</span><span>{formatCurrency(resumenSinPernotar)}</span></div>
                            </div>
                            <div className="flex justify-between items-center border-t pt-4 mt-4">
                                <span className="text-lg font-bold">Total Tramo</span>
                                <span className="text-xl font-extrabold text-primary">{formatCurrency(totalEstimadoTramo)}</span>
                            </div>
                        </div>
                    </div>
                    <DialogFooter className="p-6 pt-0">
                        <DialogClose asChild><Button type="button" variant="outline">Cancelar</Button></DialogClose>
                        <Button type="button" onClick={handleConfirmLeg}>{editingLegIndex !== null ? 'Actualizar Tramo' : 'Agregar Tramo'}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{alertInfo.title}</AlertDialogTitle>
                        <AlertDialogDescription>{alertInfo.description}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <ShadcnAlertDialogFooter>
                        <AlertDialogAction onClick={() => setIsAlertOpen(false)}>Entendido</AlertDialogAction>
                    </ShadcnAlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
};


const Step3 = ({ prevStep }: { prevStep: () => void }) => {
    const { control, watch } = useFormContext<ViaticosData>();
    return (
        <div className="main-wrapper">
            <div className="stepper">
                <div className="step done"><div className="step-circle">✓</div>Configuración</div>
                <div className="step done"><div className="step-circle">✓</div>Itinerario y Costos</div>
                <div className="step active"><div className="step-circle">3</div>Firma y Envío</div>
            </div>
            <div className="section-title">✍️ FIRMA DEL SOLICITANTER</div>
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

                <div className="footer-nav">
                    <button type="button" className="btn-back" onClick={prevStep}>⬅ Corregir Itinerario</button>
                    <button id="btn-finalizar" type="submit" className="btn-submit">
                        Finalizar y Enviar a {watch('nombreSuperior')} ➜
                    </button>
                </div>
            </div>
        </div>
    )
};

export function ViaticosForm({ initialData, onSubmit, readOnly = false, isLoading = false, plantaPersonal = [], allViaticosData = [], ambito, municipioDestino, descripcion, fechaSalida, fechaRetorno }: ViaticosFormProps) {
    const [step, setStep] = useState(0);
    const { toast } = useToast();
    
    const form = useForm<ViaticosData>({ resolver: zodResolver(ViaticosDataSchema), defaultValues: defaultFormValues, mode: 'onChange' });
    const { trigger, handleSubmit: handleHookSubmit, getValues, setValue, reset, control, watch } = form;
    
    useEffect(() => {
        const loadInitialData = async () => {
          let loadedProfileData: Partial<ViaticosData> = {};
          let isNewFromParams = false;
      
          if (initialData && Object.keys(initialData).length > 0) {
            loadedProfileData = {
              ...initialData,
              fecha: initialData.fecha ? new Date(initialData.fecha) : new Date(),
            };
          } else {
            isNewFromParams = true; // Mark as new to apply URL params
            const user = auth.currentUser;
            if (user) {
              const profile = await getUserProfile(user.uid);
              if (profile) {
                const plantaInfo = plantaPersonal.find(p => p.correo?.toLowerCase() === profile.email?.toLowerCase());
                const superiorInfo = plantaPersonal.find(p => `${p.nombres} ${p.apellidos}`.trim() === profile.nombreSuperior?.trim());
      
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
                  items: [{ ...defaultFormValues.items[0], origen: profile.location || '' }],
                };
              }
            }
          }
      
          form.reset({
            ...defaultFormValues,
            ...loadedProfileData,
          } as ViaticosData);

          // Apply URL params if it's a new form
          if (isNewFromParams) {
              if (municipioDestino) setValue('items.0.destino', municipioDestino, { shouldValidate: true });
              if (descripcion) setValue('descripcion', descripcion, { shouldValidate: true });
              if (fechaSalida && isValid(new Date(fechaSalida))) setValue('items.0.fechaSalida', new Date(fechaSalida), { shouldValidate: true });
              if (fechaRetorno && isValid(new Date(fechaRetorno))) setValue('items.0.fechaRetorno', new Date(fechaRetorno), { shouldValidate: true });
          }
        };
      
        loadInitialData();
      }, [initialData, form, plantaPersonal, allViaticosData, municipioDestino, descripcion, fechaSalida, fechaRetorno, setValue, reset]);
    

    const handleFinalSubmit = async (data: ViaticosData) => { if (!readOnly && onSubmit) await onSubmit(data); };
    
    const stepsFields: (keyof ViaticosData)[][] = [
        ['descripcion', 'items.0.destino', 'items.0.fechaSalida', 'items.0.fechaRetorno'],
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
    
    return (
        <FormProvider {...form}>
            <form onSubmit={handleHookSubmit(handleFinalSubmit)} className="flex-grow flex flex-col">
                
                    {step === 0 && <Step1 nextStep={() => changeStep(1)} allViaticosData={allViaticosData} ambito={ambito} />}
                    {step === 1 && <Step2 allViaticosData={allViaticosData} prevStep={() => changeStep(0)} nextStep={() => changeStep(2)} ambito={ambito} />}
                    {step === 2 && <Step3 prevStep={() => changeStep(1)} />}
                
            </form>
        </FormProvider>
    );
}
      
    

    






