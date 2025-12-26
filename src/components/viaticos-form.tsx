
      
"use client";

import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { useForm, useFieldArray, Controller, FormProvider, useFormContext, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ViaticosDataSchema, type ViaticosData, type PlantaPersonalData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { PlusCircle, Save, Trash2, Loader2, Search, X, Calculator, ArrowRight, ArrowLeft, User, FileText, FileSignature, ClipboardCheck, AlertTriangle, Hotel, Utensils, Bus, CheckCircle, Pencil } from 'lucide-react';
import { format, differenceInCalendarDays, addDays, isValid } from 'date-fns';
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
import { Combobox } from '@/components/ui/combobox';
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
    items: [{ fechaSalida: new Date(), fechaRetorno: addDays(new Date(), 1), origen: '', destino: '', transporteIntermunicipal: 0, transporteUrbano: 0, viaticoPernoctado: 0, viaticosSinPernotar: 0, alimentacion: 0, aplicaHotel: false, aplicaAlimentacion: false, aplicaTransporte: false, aplicaViaticoSinPernotar: false }],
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
  plantaPersonal: (PlantaPersonalData & { id: string })[];
  allViaticosData: any[];
}

const Step1 = ({ nextStep, allViaticosData }: { nextStep: () => void; allViaticosData: any[] }) => {
    const { getValues, setValue, watch, trigger, control } = useFormContext<ViaticosData>();
    
    const [benefits, setBenefits] = useState({
      aplicaHotel: getValues('aplicaHotel') || false,
      aplicaAlimentacion: getValues('aplicaAlimentacion') || false,
      aplicaTransporte: getValues('aplicaTransporte') || false,
      aplicaViaticoSinPernotar: getValues('aplicaViaticoSinPernotar') || false,
    });
    
    const [dateValidationMessage, setDateValidationMessage] = useState<React.ReactNode>('');
    const [isDateError, setIsDateError] = useState(false);
    const [isCalendarPanelOpen, setIsCalendarPanelOpen] = useState(false);
    
    const municipioOptions = useMemo(() => {
        const uniqueMunicipios = [...new Set(allViaticosData.map(item => item.municipio.trim()))];
        return uniqueMunicipios.sort().map(m => ({ label: m, value: m }));
    }, [allViaticosData]);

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
                
                if (item.aplicaTransporte) {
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


    const validateDates = useCallback(() => {
        const fInicio = getValues('items.0.fechaSalida');
        const fRegreso = getValues('items.0.fechaRetorno');
        const destino = getValues('items.0.destino');
        const rates = getViaticoRates('CIUDAD_ORIGEN', destino, allViaticosData);
        const limiteDias = rates?.diasMaximos || 3;

        if (fInicio && fRegreso && isValid(new Date(fInicio)) && isValid(new Date(fRegreso))) {
            const diasTotales = differenceInCalendarDays(new Date(fRegreso), new Date(fInicio)) + 1;
            setIsDateError(false);
            const diasLiquidar = diasTotales - 1;
            setDateValidationMessage(<>✅ Días Totales: {diasTotales} | <strong>A Liquidar (N-1): {diasLiquidar}</strong></>);

        } else {
            setIsDateError(true); 
            setDateValidationMessage('');
        }
    }, [getValues, allViaticosData]);

    const toggleBenefit = (benefit: keyof typeof benefits) => {
        setBenefits(prev => {
            const newState = { ...prev, [benefit]: !prev[benefit] };
            
            setValue('aplicaHotel', newState.aplicaHotel, { shouldDirty: true });
            setValue('aplicaAlimentacion', newState.aplicaAlimentacion, { shouldDirty: true });
            setValue('aplicaTransporte', newState.aplicaTransporte, { shouldDirty: true });
            setValue('aplicaViaticoSinPernotar', newState.aplicaViaticoSinPernotar, { shouldDirty: true });
            
            // Also update the first item in the array
            setValue('items.0.aplicaHotel', newState.aplicaHotel, { shouldDirty: true });
            setValue('items.0.aplicaAlimentacion', newState.aplicaAlimentacion, { shouldDirty: true });
            setValue('items.0.aplicaTransporte', newState.aplicaTransporte, { shouldDirty: true });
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
        <h2 style={{marginTop:0, color:'var(--mutual-dark)'}}>Diligenciar Solicitud de Viático</h2>
    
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

        <p style={{fontWeight: 700}}>Seleccione los beneficios de la solicitud</p>
        <div className="benefits-grid">
            <div className={cn("benefit-card", benefits.aplicaHotel && "selected")} onClick={() => toggleBenefit('aplicaHotel')}>
                <span className="emoji">🏨</span>
                <span className="label">Hospedaje</span>
                <div className="selection-indicator"></div>
            </div>
             <div className={cn("benefit-card", benefits.aplicaAlimentacion && "selected")} onClick={() => toggleBenefit('aplicaAlimentacion')}>
                <span className="emoji">🍽️</span>
                <span className="label">Alimentación</span>
                <div className="selection-indicator"></div>
            </div>
             <div className={cn("benefit-card", benefits.aplicaTransporte && "selected")} onClick={() => toggleBenefit('aplicaTransporte')}>
                <span className="emoji">🚌</span>
                <span className="label">T. Intermunicipal</span>
                <div className="selection-indicator"></div>
            </div>
             <div className={cn("benefit-card", benefits.aplicaViaticoSinPernotar && "selected")} onClick={() => toggleBenefit('aplicaViaticoSinPernotar')}>
                <span className="emoji">💰</span>
                <span className="label">Sin Pernotar</span>
                <div className="selection-indicator"></div>
            </div>
        </div>

        {isCalendarPanelOpen &&
         <div id="panel-dinamico" className="dynamic-panel" style={{display: 'block'}}>
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                 <div className="buscador-contenedor">
                     <label style={{ fontSize: '12px', fontWeight: 700, color: '#64748b' }}>ACTIVIDAD A REALIZAR</label>
                      <FormField control={control} name="descripcion" render={({ field }) => (
                        <Combobox options={viaticoDescriptionOptions} value={field.value} onChange={(v) => { field.onChange(v); }} placeholder="Buscar..." useInternalSearch={true}/>
                      )} />
                 </div>
                 <div className="input-group">
                    <label>Municipio de Destino</label>
                    <FormField control={control} name="items.0.destino" render={({ field }) => (
                        <Combobox options={municipioOptions} value={field.value} onChange={(v) => { field.onChange(v); validateDates(); }} placeholder="Seleccionar municipio..." useInternalSearch/>
                    )} />
                </div>
                 <div className="input-group">
                    <label>Fecha Salida</label>
                    <FormField control={control} name="items.0.fechaSalida" render={({ field }) => ( <DatePicker date={field.value} setDate={(d) => {field.onChange(d); validateDates();}} /> )} />
                 </div>
                 <div className="input-group">
                     <label>Fecha Regreso</label>
                     <FormField control={control} name="items.0.fechaRetorno" render={({ field }) => ( <DatePicker date={field.value} setDate={(d) => {field.onChange(d); validateDates();}} /> )} />
                 </div>
            </div>
            <div id="status-presupuesto" className={cn("summary-line", isDateError && "error")}>{dateValidationMessage}</div>
        </div>
        }
        <div className="footer-nav">
            <button type="button" className="btn-back" style={{visibility: 'hidden'}}> </button>
            <button type="button" className="btn-next" onClick={nextStep} disabled={isButtonDisabled}>
                Continuar al Itinerario ➔
            </button>
        </div>
      </div>
    );
};

const Step2 = ({ allViaticosData, prevStep, nextStep }: { allViaticosData: any[], prevStep: () => void, nextStep: () => void }) => {
    const { control, getValues, setValue, watch } = useFormContext<ViaticosData>();
    const { fields, append, remove, update } = useFieldArray({ control, name: "items" });
    const { toast } = useToast();
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingLegIndex, setEditingLegIndex] = useState<number | null>(null);

    const municipioOptions = useMemo(() => {
        const uniqueMunicipios = [...new Set(allViaticosData.map(item => item.municipio.trim()))];
        return uniqueMunicipios.sort().map(m => ({ label: m, value: m }));
    }, [allViaticosData]);
    
    const [legData, setLegData] = useState<{origen: string, destino: string, fechaSalida: Date, fechaRetorno: Date, aplicaHotel: boolean, aplicaAlimentacion: boolean, aplicaTransporte: boolean, aplicaViaticoSinPernotar: boolean}>({
        origen: '', destino: '', fechaSalida: new Date(), fechaRetorno: addDays(new Date(), 1), aplicaHotel: false, aplicaAlimentacion: false, aplicaTransporte: false, aplicaViaticoSinPernotar: false
    });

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
                
                if (item.aplicaTransporte) {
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
                aplicaViaticoSinPernotar: getValues('aplicaViaticoSinPernotar') || false,
            });
        }
        setIsModalOpen(true);
    };

    const handleConfirmLeg = () => {
        const newLegData = {
            ...legData,
            transporteIntermunicipal: 0,
            transporteUrbano: 0,
            viaticoPernoctado: 0,
            viaticosSinPernotar: 0,
            alimentacion: 0
        };

        if (editingLegIndex !== null) {
            update(editingLegIndex, newLegData);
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
    const resumenTransporte = legData.aplicaTransporte ? (legData.origen.toUpperCase() === legData.destino.toUpperCase()) ? 0 : (rates?.transporte || 0) * 0.5 : 0;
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
                <div className="step done"><div className="step-circle">1</div>Configuración</div>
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
                <DialogContent className="modal-card-pro">
                    <div className="modal-header-pro">
                        <h2>{editingLegIndex !== null ? 'Editar Tramo' : 'Configurar Nuevo Tramo'}</h2>
                        <button className="btn-cerrar-pro" onClick={() => setIsModalOpen(false)}>×</button>
                    </div>
                    <div className="modal-body-pro">
                        <div className="form-row">
                            <div className="form-group"><label>Municipio de Origen</label><Combobox options={municipioOptions} value={legData.origen} onChange={val => setLegData(prev => ({...prev, origen: val}))} placeholder="Buscar municipio..." useInternalSearch/></div>
                            <div className="form-group"><label>Destino / Actividad</label><Combobox options={municipioOptions} value={legData.destino} onChange={val => setLegData(prev => ({...prev, destino: val}))} placeholder="Buscar destino..." useInternalSearch/></div>
                        </div>
                        <div className="form-row">
                            <div className="form-group"><label>Fecha Llegada al Destino</label><DatePicker date={legData.fechaSalida} setDate={d => setLegData(prev => ({...prev, fechaSalida: d!}))} /></div>
                            <div className="form-group"><label>Fecha Salida del Destino</label><DatePicker date={legData.fechaRetorno} setDate={d => setLegData(prev => ({...prev, fechaRetorno: d!}))} /></div>
                        </div>
                        <div className="form-section"><label className="section-title">Beneficios para este tramo:</label>
                           <div className="benefits-grid">
                                <label className={cn("benefit-card", legData.aplicaHotel && "selected")}><input type="checkbox" checked={legData.aplicaHotel} onChange={(e) => setLegData(p => ({...p, aplicaHotel: e.target.checked}))} hidden /><span className="benefit-icon">🏨</span><span className="benefit-name">Hospedaje</span></label>
                                <label className={cn("benefit-card", legData.aplicaAlimentacion && "selected")}><input type="checkbox" checked={legData.aplicaAlimentacion} onChange={(e) => setLegData(p => ({...p, aplicaAlimentacion: e.target.checked}))} hidden /><span className="benefit-icon">🍽️</span><span className="benefit-name">Alimentación</span></label>
                                <label className={cn("benefit-card", legData.aplicaTransporte && "selected")}><input type="checkbox" checked={legData.aplicaTransporte} onChange={(e) => setLegData(p => ({...p, aplicaTransporte: e.target.checked}))} hidden /><span className="benefit-icon">🚌</span><span className="benefit-name">T. Intermunicipal</span></label>
                                <label className={cn("benefit-card", legData.aplicaViaticoSinPernotar && "selected")}><input type="checkbox" checked={legData.aplicaViaticoSinPernotar} onChange={(e) => setLegData(p => ({...p, aplicaViaticoSinPernotar: e.target.checked}))} hidden /><span className="benefit-icon">💰</span><span className="benefit-name">Sin Pernotar</span></label>
                           </div>
                        </div>
                         <div className="summary-card-pro">
                            <h4 className="summary-title">Resumen del Tramo</h4>
                            <div className="summary-details">
                                <div className="summary-item"><span>Días de estancia:</span><strong>{dias}</strong></div>
                                {legData.aplicaAlimentacion && <div className="summary-item"><span>Alimentación (N-1):</span><strong>{formatCurrency(resumenAlimentacion)}</strong></div>}
                                {legData.aplicaTransporte && <div className="summary-item"><span>Transporte (50%):</span><strong>{formatCurrency(resumenTransporte)}</strong></div>}
                                {legData.aplicaHotel && <div className="summary-item"><span>Hospedaje:</span><strong>{formatCurrency(resumenPernoctado)}</strong></div>}
                                {legData.aplicaViaticoSinPernotar && <div className="summary-item"><span>Viático Sin Pernotar:</span><strong>{formatCurrency(resumenSinPernotar)}</strong></div>}
                            </div>
                            <div className="summary-total"><span>Total Estimado:</span><strong>{formatCurrency(totalEstimadoTramo)}</strong></div>
                        </div>
                    </div>
                     <div className="modal-footer-pro">
                        <button type="button" className="btn-cancelar-pro" onClick={() => setIsModalOpen(false)}>Cancelar</button>
                        <button type="button" className="btn-guardar-pro" onClick={handleConfirmLeg}>{editingLegIndex !== null ? 'Actualizar Tramo' : 'Agregar al Itinerario'}</button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    )
};


const Step3 = ({ prevStep }: { prevStep: () => void }) => {
    const { control, watch } = useFormContext<ViaticosData>();
    return (
        <div className="main-wrapper">
            <div className="stepper">
                <div className="step done"><div className="step-circle">1</div>Configuración</div>
                <div className="step done"><div className="step-circle">2</div>Itinerario y Costos</div>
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

export function ViaticosForm({ initialData, onSubmit, readOnly = false, isLoading = false, plantaPersonal = [], allViaticosData = [] }: ViaticosFormProps) {
    const [step, setStep] = useState(0);
    const { toast } = useToast();
    
    const form = useForm<ViaticosData>({ resolver: zodResolver(ViaticosDataSchema), defaultValues: defaultFormValues, mode: 'onChange' });
    const { trigger, handleSubmit: handleHookSubmit, getValues, setValue, reset, control, watch } = form;
    
    useEffect(() => {
        const loadInitialData = async () => {
          let loadedProfileData: Partial<ViaticosData> = {};
      
          if (initialData && Object.keys(initialData).length > 0) {
            loadedProfileData = {
              ...initialData,
              fecha: initialData.fecha ? new Date(initialData.fecha) : new Date(),
            };
          } else {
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
        };
      
        loadInitialData();
      }, [initialData, form, plantaPersonal, allViaticosData]);
    

    const handleFinalSubmit = async (data: ViaticosData) => { if (!readOnly && onSubmit) await onSubmit(data); };
    
    const stepsFields: (keyof ViaticosData)[][] = [
        ['nombreTrabajador', 'documentoIdentidad', 'cargo', 'dependencia', 'nombreSuperior', 'cargoSuperior', 'descripcion', 'items.0.destino', 'items.0.fechaSalida', 'items.0.fechaRetorno'],
        ['items', 'valorEnLetras'],
        ['firmaSolicitanteNombre', 'firmaSolicitanteFirma']
    ];
  
    const changeStep = async (newStep: number) => {
        if (newStep > step) {
            const fieldsToValidate: (keyof ViaticosData)[] = ['descripcion', 'items.0.destino'];
            const isValid = await trigger(fieldsToValidate as any, { shouldFocus: true });
            
            if (!isValid) {
                toast({ title: "Formulario Incompleto", description: "La actividad a realizar y el municipio de destino son obligatorios para continuar.", variant: "destructive" });
                return;
            }
        }
        setStep(newStep);
    };
    
    return (
        <FormProvider {...form}>
            <form onSubmit={handleHookSubmit(handleFinalSubmit)} className="flex-grow flex flex-col">
                
                    {step === 0 && <Step1 nextStep={() => changeStep(1)} allViaticosData={allViaticosData} />}
                    {step === 1 && <Step2 allViaticosData={allViaticosData} prevStep={() => changeStep(0)} nextStep={() => changeStep(2)} />}
                    {step === 2 && <Step3 prevStep={() => changeStep(1)} />}
                
            </form>
        </FormProvider>
    );
}
      
    

    

    

