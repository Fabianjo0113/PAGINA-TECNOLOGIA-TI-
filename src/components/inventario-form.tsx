
"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { useForm, useFieldArray, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { InventarioEquipoSchema, type InventarioEquipoData } from '@/lib/schema';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from "@/hooks/use-toast";
import { saveInventarioEquipo, updateInventarioEquipo, getInventarioEquipos as fetchInventarioEquipos } from '@/lib/actions/inventory';
import { Loader2, Save, PlusCircle, Trash2, ArrowLeft, ArrowRight, Edit, Settings } from 'lucide-react';
import { regions } from '@/lib/regional-data';
import { DatePicker } from '@/components/ui/date-picker';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { regionalData } from '@/lib/nomenclatura-data';
import { dependenciaOptions } from '@/lib/options';
import { ScrollArea } from './ui/scroll-area';
import { equipoTipos, equipoMarcas, equipoEstados, sistemaOperativoOptions, processorOptions, memoryOptions } from '@/lib/schema';
import { Progress } from './ui/progress';
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from './ui/dialog';

interface InventarioFormProps {
    initialData?: Partial<InventarioEquipoData> & { id?: string };
    onSuccess: () => void;
    readOnly?: boolean;
    onModeChange?: (mode: 'view' | 'edit' | 'add') => void;
}

const Step1 = ({ form, readOnly }: { form: any, readOnly: boolean }) => (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Información del Equipo Principal</CardTitle>
            {!readOnly && (
                <Dialog>
                    <DialogTrigger asChild>
                        <Button type="button" variant="outline" size="sm">
                            <Settings className="mr-2 h-4 w-4" />
                            Gestionar Catálogo
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl">
                        {/* CatalogManager component would be rendered here */}
                        <DialogHeader>
                          <DialogTitle>Gestionar Catálogo</DialogTitle>
                          <DialogDescription>
                            Aquí podrás añadir, editar o eliminar tipos, marcas y modelos de equipos. Esta función está en desarrollo.
                          </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <DialogClose asChild>
                                <Button>Cerrar</Button>
                            </DialogClose>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <FormField control={form.control} name="nombreEquipo" render={({ field }) => ( <FormItem className="lg:col-span-2"><FormLabel>Nombre del Equipo</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem> )} />
            <FormField control={form.control} name="placa" render={({ field }) => ( <FormItem><FormLabel>Placa</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem> )} />
            <FormField control={form.control} name="serial" render={({ field }) => ( <FormItem><FormLabel>Serial</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem> )} />
            <FormField control={form.control} name="tipo" render={({ field }) => ( <FormItem><FormLabel>Tipo de Equipo</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{equipoTipos.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
            <FormField control={form.control} name="marca" render={({ field }) => ( <FormItem><FormLabel>Marca</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{equipoMarcas.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
            <FormField control={form.control} name="modelo" render={({ field }) => ( <FormItem className="lg:col-span-2"><FormLabel>Modelo</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem> )} />
        </CardContent>
    </Card>
);

const Step2 = ({ form, readOnly }: { form: any, readOnly: boolean }) => {
    const municipioOptions = useMemo(() => [...new Set(regionalData.map(item => item.municipio.trim()))].sort().map(m => ({ label: m, value: m })), []);
    const regionOptions = useMemo(() => regions.filter(r => r.slug !== 'general').flatMap(region => region.subRegions ? region.subRegions.map(sub => ({ label: sub.name, value: sub.name })) : { label: region.name, value: region.name }), []);
    return(
        <Card>
            <CardHeader><CardTitle>Asignación y Ubicación</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <FormField control={form.control} name="usuarioAsignado" render={({ field }) => ( <FormItem className="lg:col-span-2"><FormLabel>Usuario Asignado</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem> )}/>
                <FormField control={form.control} name="cedula" render={({ field }) => ( <FormItem><FormLabel>Cédula</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem> )}/>
                <FormField control={form.control} name="regional" render={({ field }) => ( <FormItem><FormLabel>Regional</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{regionOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
                <FormField control={form.control} name="ubicacion" render={({ field }) => (<FormItem><FormLabel>Ubicación (Sede/Municipio)</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent><ScrollArea className="h-[200px]">{municipioOptions.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</ScrollArea></SelectContent></Select><FormMessage /></FormItem>)} />
                <FormField control={form.control} name="area" render={({ field }) => (<FormItem><FormLabel>Área</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{dependenciaOptions.map((option) => (<SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>))}</SelectContent></Select><FormMessage /></FormItem>)}/>
            </CardContent>
        </Card>
    );
};

const Step3 = ({ form, readOnly }: { form: any, readOnly: boolean }) => (
    <div className="space-y-4">
        <Card>
            <CardHeader><CardTitle>Especificaciones y Notas</CardTitle></CardHeader>
            <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <FormField control={form.control} name="estado" render={({ field }) => ( <FormItem><FormLabel>Estado</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{equipoEstados.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
                    <FormField control={form.control} name="sistemaOperativo" render={({ field }) => ( <FormItem><FormLabel>Sistema Operativo</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{sistemaOperativoOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
                    <FormField control={form.control} name="processorType" render={({ field }) => ( <FormItem><FormLabel>Procesador</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{processorOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
                    <FormField control={form.control} name="memoria" render={({ field }) => ( <FormItem><FormLabel>Memoria RAM</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{memoryOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
                    <FormField control={form.control} name="fechaCompra" render={({ field }) => ( <FormItem><FormLabel>Fecha de Compra</FormLabel><DatePicker date={field.value || undefined} setDate={field.onChange} disabled={readOnly} /><FormMessage /></FormItem> )} />
                    <FormField control={form.control} name="fechaGarantia" render={({ field }) => ( <FormItem><FormLabel>Vencimiento de Garantía</FormLabel><DatePicker date={field.value || undefined} setDate={field.onChange} disabled={readOnly} /><FormMessage /></FormItem> )} />
                    <FormField control={form.control} name="ip" render={({ field }) => ( <FormItem className="lg:col-span-2"><FormLabel>Dirección IP</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem> )} />
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="observaciones" render={({ field }) => ( <FormItem><FormLabel>Observaciones</FormLabel><FormControl><Textarea {...field} disabled={readOnly} /></FormControl></FormItem> )}/>
                    <FormField control={form.control} name="notas" render={({ field }) => ( <FormItem><FormLabel>Notas</FormLabel><FormControl><Textarea {...field} disabled={readOnly} /></FormControl></FormItem> )}/>
                </div>
            </CardContent>
        </Card>
    </div>
);


export function InventarioForm({ initialData, onSuccess, readOnly = false, onModeChange }: InventarioFormProps) {
    const { toast } = useToast();
    const [isLoading, setIsLoading] = React.useState(false);
    const [step, setStep] = useState(0);

    const isEditing = !!initialData?.id;

    const form = useForm<InventarioEquipoData>({
        resolver: zodResolver(InventarioEquipoSchema),
        defaultValues: {},
    });
    
    useEffect(() => {
        const defaultValues = {
            tipo: '', marca: '', modelo: '', serial: '', placa: '', nombreEquipo: '',
            usuarioAsignado: '', cedula: '', regional: '', ubicacion: '', area: '',
            estado: 'Activo', fechaCompra: undefined, fechaGarantia: undefined, memoria: '',
            sistemaOperativo: '', processorType: '', dispositivosAdicionales: [],
            observaciones: '', ultimoLogin: '', ultimoArranque: '', ultimoEscaneo: '',
            fechaInstalacion: '', notas: '', ip: '',
            ...initialData,
            fechaCompra: initialData?.fechaCompra ? new Date(initialData.fechaCompra) : undefined,
            fechaGarantia: initialData?.fechaGarantia ? new Date(initialData.fechaGarantia) : undefined,
        };
        form.reset(defaultValues as any);
    }, [initialData, form]);

    const onSubmit = async (data: InventarioEquipoData) => {
        setIsLoading(true);
        const result = isEditing 
            ? await updateInventarioEquipo(initialData!.id!, data)
            : await saveInventarioEquipo(data);

        if (result.success || result.id) {
            toast({ title: `Equipo ${isEditing ? 'Actualizado' : 'Registrado'}`, description: result.message || `El equipo ha sido ${isEditing ? 'actualizado' : 'registrado'} con éxito.` });
            onSuccess();
        } else {
            toast({ title: "Error", description: result.error || `No se pudo ${isEditing ? 'actualizar' : 'registrar'} el equipo`, variant: "destructive" });
        }
        setIsLoading(false);
    };

    const stepsFields: (keyof InventarioEquipoData)[][] = [
        ['nombreEquipo', 'tipo', 'marca', 'serial', 'placa'],
        ['usuarioAsignado', 'cedula', 'regional', 'ubicacion', 'area'],
        ['estado', 'sistemaOperativo', 'processorType', 'memoria', 'fechaCompra', 'fechaGarantia', 'ip', 'observaciones', 'notas']
    ];

    const nextStep = async () => {
        const fieldsToValidate = stepsFields[step];
        const isValid = await form.trigger(fieldsToValidate as any, { shouldFocus: true });
        if (isValid) {
            setStep((prev) => Math.min(prev + 1, 2));
        }
    };
    const prevStep = () => setStep((prev) => Math.max(prev - 1, 0));

    return (
        <FormProvider {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <Progress value={(step + 1) / 3 * 100} className="w-full h-2" />
                <div className="mt-4">
                    {step === 0 && <Step1 form={form} readOnly={readOnly} />}
                    {step === 1 && <Step2 form={form} readOnly={readOnly} />}
                    {step === 2 && <Step3 form={form} readOnly={readOnly} />}
                </div>

                <div className="flex justify-between pt-4">
                    <Button type="button" variant="outline" onClick={prevStep} disabled={step === 0}>
                        <ArrowLeft className="mr-2 h-4 w-4" /> Anterior
                    </Button>
                    {step < 2 ? (
                        <Button type="button" onClick={nextStep}>
                            Siguiente <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                    ) : (
                        <>
                            {readOnly ? (
                                <Button type="button" onClick={() => onModeChange?.('edit')}>
                                    <Edit className="mr-2 h-4 w-4" /> Editar Equipo
                                </Button>
                            ) : (
                                <Button type="submit" disabled={isLoading}>
                                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                                    {isEditing ? 'Guardar Cambios' : 'Registrar Equipo'}
                                </Button>
                            )}
                        </>
                    )}
                </div>
            </form>
        </FormProvider>
    );
}
