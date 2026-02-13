
"use client";

import React, { useState, useEffect } from 'react';
import { useForm, FormProvider, useFormContext, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { EntregaRetiroActaDataSchema, type EntregaRetiroActaData, TipoActaSchema } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Progress } from '@/components/ui/progress';
import { Loader2, ArrowLeft, ArrowRight, Save, Search, FileSignature } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import StepsTop from '@/components/ui/StepsTop';
import { Label } from './ui/label';
import { Input } from './ui/input';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { DatePicker } from './ui/date-picker';
import { Checkbox } from './ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';
import { SignatureField } from './signature-field';
import { findPersonalByCedula } from '@/lib/actions/planta-personal';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from './ui/alert-dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from './ui/form';

// --- Step 1 Component ---
const Step1 = () => {
    const { control, setValue } = useFormContext<EntregaRetiroActaData>();
    const [cedulaToSearch, setCedulaToSearch] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const { toast } = useToast();

    const handleSearch = async () => {
        if (!cedulaToSearch) return;
        setIsSearching(true);
        const result = await findPersonalByCedula(cedulaToSearch);
        setIsSearching(false);
        if (result) {
            setValue('nombreUsuario', `${result.nombres || ''} ${result.apellidos || ''}`.trim());
            setValue('responsable', `${result.nombres || ''} ${result.apellidos || ''}`.trim());
            setValue('ubicacion', result.nombre_centro_costo || "");
            setValue('cedulaUsuario', result.identificacion || cedulaToSearch);
            toast({ title: 'Usuario Encontrado', description: `Se han precargado los datos de ${result.nombres}.` });
        } else {
            toast({ title: "No encontrado", description: "No se encontró ningún usuario con ese documento en la planta de personal.", variant: 'destructive'});
        }
    };
    
    return (
        <Card>
            <CardHeader><CardTitle>Paso 1: Información General</CardTitle></CardHeader>
            <CardContent className="space-y-4">
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
                    <div className="lg:col-span-1">
                        <Label>Cédula del Usuario</Label>
                        <div className="flex gap-2">
                            <Input value={cedulaToSearch} onChange={(e) => setCedulaToSearch(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSearch(); }}}/>
                            <Button type="button" size="icon" onClick={handleSearch} disabled={isSearching}><Search className="h-4 w-4"/></Button>
                        </div>
                    </div>
                    <FormField control={control} name="nombreUsuario" render={({ field }) => (<FormItem className="lg:col-span-2"><FormLabel>Nombre del Usuario</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage/></FormItem>)}/>
                    <FormField control={control} name="responsable" render={({ field }) => (<FormItem className="lg:col-span-3"><FormLabel>Responsable</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage/></FormItem>)}/>
                    <FormField control={control} name="ubicacion" render={({ field }) => (<FormItem><FormLabel>Ubicación/Área</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage/></FormItem>)}/>
                    <FormField control={control} name="sede" render={({ field }) => (<FormItem><FormLabel>Sede</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage/></FormItem>)}/>
                    <FormField control={control} name="piso" render={({ field }) => (<FormItem><FormLabel>Piso</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage/></FormItem>)}/>
                    <FormField control={control} name="puesto" render={({ field }) => (<FormItem><FormLabel>Puesto</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage/></FormItem>)}/>
                    <FormField control={control} name="idUsuarioRed" render={({ field }) => (<FormItem><FormLabel>ID Usuario en Red</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage/></FormItem>)}/>
                    <FormField control={control} name="nombreEquipo" render={({ field }) => (<FormItem><FormLabel>Nombre del Equipo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage/></FormItem>)}/>
                    <FormField control={control} name="tel" render={({ field }) => (<FormItem><FormLabel>Teléfono</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage/></FormItem>)}/>
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FormField control={control} name="tipoActa" render={({ field }) => (
                      <FormItem><FormLabel>Tipo de Acta</FormLabel><FormControl><RadioGroup onValueChange={field.onChange} value={field.value} className="flex items-center space-x-4 pt-2">
                        <FormItem><FormControl><RadioGroupItem value="ENTREGA" /></FormControl><FormLabel className="font-normal">Entrega</FormLabel></FormItem>
                        <FormItem><FormControl><RadioGroupItem value="RETIRO" /></FormControl><FormLabel className="font-normal">Retiro</FormLabel></FormItem>
                      </RadioGroup></FormControl><FormMessage/></FormItem>
                    )} />
                    <FormField control={control} name="noCasoZonatic" render={({ field }) => (<FormItem><FormLabel>Nº Caso Zonatic</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage/></FormItem>)}/>
                    <FormField control={control} name="fecha" render={({ field }) => (<FormItem><FormLabel>Fecha</FormLabel><DatePicker date={field.value ? new Date(field.value) : undefined} setDate={(d) => field.onChange(d?.toISOString().split('T')[0])}/></FormItem>)}/>
                </div>
            </CardContent>
        </Card>
    );
};

const Step2 = () => {
    const { control, watch, setValue } = useFormContext<EntregaRetiroActaData>();
    const tipoActa = watch('tipoActa');

    return (
        <div className="space-y-4">
            <Card>
                <CardHeader><CardTitle className="text-base">Equipo principal</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormField control={control} name="equipo.portatil.placa" render={({ field }) => (<FormItem><FormLabel>Placa</FormLabel><FormControl><Input {...field}/></FormControl></FormItem>)} />
                    <FormField control={control} name="equipo.portatil.marca" render={({ field }) => (<FormItem><FormLabel>Marca</FormLabel><FormControl><Input {...field}/></FormControl></FormItem>)} />
                    <FormField control={control} name="equipo.portatil.sn" render={({ field }) => (<FormItem><FormLabel>Serial (S/N)</FormLabel><FormControl><Input {...field}/></FormControl></FormItem>)} />
                    <FormField control={control} name="equipo.portatil.modelo" render={({ field }) => (<FormItem><FormLabel>Modelo</FormLabel><FormControl><Input {...field}/></FormControl></FormItem>)} />
                </CardContent>
            </Card>

            {tipoActa === 'ENTREGA' && (
                <Card>
                    <CardHeader><CardTitle className="text-base">Periféricos asignados</CardTitle></CardHeader>
                    <CardContent className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        {['Mouse', 'Teclado', 'Monitor', 'Base', 'Guaya', 'Maletín'].map(x => (
                            <FormField key={x} control={control} name={`equipo.perifericos.asignados`} render={({ field }) => (
                                <FormItem className="flex items-center space-x-2"><FormControl><Checkbox
                                    checked={field.value?.includes(x)}
                                    onCheckedChange={(checked) => {
                                        return checked ? field.onChange([...(field.value || []), x]) : field.onChange((field.value || []).filter(v => v !== x))
                                    }}
                                /></FormControl><FormLabel>{x}</FormLabel></FormItem>
                            )} />
                        ))}
                    </CardContent>
                </Card>
            )}

            {tipoActa === 'RETIRO' && (
                 <>
                    <Card>
                        <CardHeader><CardTitle className="text-base">Checklist de devolución</CardTitle></CardHeader>
                        <CardContent className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        {['mouse','teclado','cargador','maletin','base','guaya'].map(k=>(
                            <FormField key={k} control={control} name={`retiro.devolucion.${k}`} render={({ field }) => (
                                <FormItem className="flex items-center space-x-2"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl><FormLabel className="capitalize">{k}</FormLabel></FormItem>
                            )} />
                        ))}
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader><CardTitle className="text-base">Estado del equipo</CardTitle></CardHeader>
                        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField control={control} name="retiro.condicion" render={({ field }) => (
                                <FormItem><FormLabel>Condición</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent><SelectItem value="Operativo">Operativo</SelectItem><SelectItem value="Con fallas">Con fallas</SelectItem><SelectItem value="Irreparable">Irreparable</SelectItem></SelectContent></Select></FormItem>
                            )} />
                             <FormField control={control} name="retiro.backup" render={({ field }) => (
                                <FormItem><FormLabel>Backup realizado</FormLabel><Select onValueChange={(v) => field.onChange(v === 'true')} value={String(field.value)}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent><SelectItem value="true">Sí</SelectItem><SelectItem value="false">No</SelectItem></SelectContent></Select></FormItem>
                            )} />
                             <FormField control={control} name="retiro.observacionesTecnico" render={({ field }) => (
                                <FormItem className="md:col-span-2"><FormLabel>Observaciones de técnico</FormLabel><FormControl><Textarea {...field} /></FormControl></FormItem>
                            )} />
                        </CardContent>
                    </Card>
                 </>
            )}
        </div>
    )
};

const Step3 = () => {
    const { control, watch } = useFormContext<EntregaRetiroActaData>();
    const tipoActa = watch('tipoActa');

    return (
        <div className="space-y-4">
            <Card>
                <CardHeader><CardTitle className="text-base">Observaciones y Software</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                     <FormField control={control} name="observacionesActa" render={({ field }) => (<FormItem><FormLabel>Observaciones Generales</FormLabel><FormControl><Textarea {...field} placeholder="Condiciones, novedades, etc."/></FormControl></FormItem>)} />
                     {tipoActa !== 'RETIRO' && (
                        <FormField control={control} name="softwareInstalado" render={({ field }) => (
                            <FormItem><FormLabel>Software Instalado</FormLabel><FormControl><Input {...field} onChange={e => field.onChange(e.target.value.split(',').map(s => s.trim()))} placeholder="Separado por comas: Office, SAP..." /></FormControl></FormItem>
                        )} />
                     )}
                </CardContent>
            </Card>
             <Card>
                <CardHeader><CardTitle className="text-base">Firmas</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <SignatureField label="Entregado Por:" nameFieldName="entregadoPorNombre" signatureFieldName="entregadoPorFirma" control={control} />
                    <SignatureField label="Recibido Por:" nameFieldName="recibidoPorNombre" signatureFieldName="recibidoPorFirma" control={control} />
                </CardContent>
            </Card>
        </div>
    );
};

export function EntregaRetiroForm({ initialData, readOnly = false, onSubmit, isLoading = false, isEditing = false }: { initialData?: Partial<EntregaRetiroActaData>, readOnly?: boolean, onSubmit: (data: EntregaRetiroActaData) => void, isLoading?: boolean, isEditing?: boolean }) {
    const [step, setStep] = useState(0);
    const { toast } = useToast();

    const form = useForm<EntregaRetiroActaData>({
        resolver: zodResolver(EntregaRetiroActaDataSchema),
        defaultValues: {
            ...initialData,
            fecha: initialData?.fecha ? new Date(initialData.fecha).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
        },
    });

    useEffect(() => {
        form.reset({
            ...initialData,
            fecha: initialData?.fecha ? new Date(initialData.fecha).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
        });
    }, [initialData, form]);

    const handleFormSubmit = (data: EntregaRetiroActaData) => {
        onSubmit(data);
    };

    const nextStep = () => setStep(s => Math.min(s + 1, 2));
    const prevStep = () => setStep(s => Math.max(s - 1, 0));

    return (
        <FormProvider {...form}>
            <form onSubmit={form.handleSubmit(handleFormSubmit)}>
                <StepsTop paso={(step + 1) as 1 | 2 | 3} setPaso={(p) => setStep(p - 1)} />

                <div className="min-h-[400px]">
                    {step === 0 && <Step1 />}
                    {step === 1 && <Step2 />}
                    {step === 2 && <Step3 />}
                </div>

                <CardFooter className="flex justify-between mt-4 p-0">
                    <Button type="button" variant="outline" onClick={prevStep} disabled={step === 0}>
                        <ArrowLeft className="mr-2 h-4 w-4"/> Atrás
                    </Button>
                    {step < 2 ? (
                        <Button type="button" onClick={nextStep}>
                            Continuar <ArrowRight className="ml-2 h-4 w-4"/>
                        </Button>
                    ) : (
                        <Button type="submit" disabled={isLoading}>
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Save className="mr-2 h-4 w-4"/>}
                            {isEditing ? 'Actualizar Acta' : 'Finalizar y Guardar'}
                        </Button>
                    )}
                </CardFooter>
            </form>
        </FormProvider>
    );
}

