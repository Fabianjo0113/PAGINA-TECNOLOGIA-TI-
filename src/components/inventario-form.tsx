
"use client";

import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { InventarioEquipoSchema, type InventarioEquipoData, equipoTipos, equipoMarcas, equipoEstados, sistemaOperativoOptions, processorOptions, memoryOptions, DispositivoAdicionalSchema } from '@/lib/schema';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from "@/hooks/use-toast";
import { saveInventarioEquipo, updateInventarioEquipo, getInventarioEquipos as fetchInventarioEquipos } from '@/lib/actions/inventory';
import { Loader2, Save, PlusCircle, Trash2, QrCode } from 'lucide-react';
import { regions } from '@/lib/regional-data';
import { DatePicker } from '@/components/ui/date-picker';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { regionalData } from '@/lib/nomenclatura-data';
import { dependenciaOptions } from '@/lib/options';

interface InventarioFormProps {
    initialData?: Partial<InventarioEquipoData> & { id?: string };
    onSuccess: () => void;
    readOnly?: boolean;
}

const deviceModelsByType: Record<string, string[]> = {
    'MONITOR': ['DELL E1914HF', 'HP V194', 'LENOVO T22I-10', 'SAMSUNG LS19A330NH', 'DELL P2419H', 'DELL E2220H'],
    'IMPRESORA': ['EPSON L3110', 'EPSON L5190', 'KYOCERA M2040DN', 'HP LASERJET M111W', 'EPSON L3210', 'KYOCERA P2040DN'],
    'ESCANER': ['CANON DR-C225II', 'EPSON DS-1630', 'HP SCANJET PRO 2500'],
    'TELÉFONO IP': ['GRANDSTREAM GXP1610', 'GRANDSTREAM GRP2601', 'YEALINK T31G'],
};


export function InventarioForm({ initialData, onSuccess, readOnly = false }: InventarioFormProps) {
    const { toast } = useToast();
    const [isLoading, setIsLoading] = React.useState(false);
    const [isFechaCompraOpen, setIsFechaCompraOpen] = React.useState(false);
    const [isFechaGarantiaOpen, setIsFechaGarantiaOpen] = React.useState(false);
    
    const [allModels, setAllModels] = useState<Record<string, string[]>>({});
    const [showOtherModelInput, setShowOtherModelInput] = useState(false);
    const [otherModelValue, setOtherModelValue] = useState('');

    const [showOtherModelInputs, setShowOtherModelInputs] = useState<Record<number, boolean>>({});
    const [otherModelValues, setOtherModelValues] = useState<Record<number, string>>({});


    const isEditing = !!initialData?.id;

    const form = useForm<InventarioEquipoData>({
        resolver: zodResolver(InventarioEquipoSchema),
        defaultValues: {
            tipo: '',
            marca: '',
            modelo: '',
            serial: '',
            placa: '',
            nombreEquipo: '',
            usuarioAsignado: '',
            cedula: '',
            regional: '',
            ubicacion: '',
            area: '',
            estado: '',
            fechaCompra: undefined,
            fechaGarantia: undefined,
            memoria: '',
            sistemaOperativo: '',
            processorType: '',
            dispositivosAdicionales: [],
            observaciones: '',
            ultimoLogin: '',
            ultimoArranque: '',
            ultimoEscaneo: '',
            fechaInstalacion: '',
            notas: '',
            ip: '',
            ...initialData,
            fechaCompra: initialData?.fechaCompra ? new Date(initialData.fechaCompra) : undefined,
            fechaGarantia: initialData?.fechaGarantia ? new Date(initialData.fechaGarantia) : undefined,
        },
    });

     useEffect(() => {
        async function fetchModels() {
            if (!readOnly) {
                const equipos = await fetchInventarioEquipos();
                const groupedModels: Record<string, Set<string>> = {};

                equipos.forEach(equipo => {
                    if (equipo.tipo && equipo.modelo) {
                        const tipoKey = equipo.tipo.toUpperCase();
                        if (!groupedModels[tipoKey]) {
                            groupedModels[tipoKey] = new Set();
                        }
                        groupedModels[tipoKey].add(equipo.modelo);
                    }
                });

                const finalModels: Record<string, string[]> = {};
                for (const tipo in groupedModels) {
                    finalModels[tipo] = Array.from(groupedModels[tipo]).sort();
                }
                setAllModels(finalModels);
            }
        }
        fetchModels();
    }, [readOnly]);

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "dispositivosAdicionales",
    });
    
    useEffect(() => {
        form.reset({
            tipo: '',
            marca: '',
            modelo: '',
            serial: '',
            placa: '',
            nombreEquipo: '',
            usuarioAsignado: '',
            cedula: '',
            regional: '',
            ubicacion: '',
            area: '',
            estado: '',
            fechaCompra: undefined,
            fechaGarantia: undefined,
            memoria: '',
            sistemaOperativo: '',
            processorType: '',
            dispositivosAdicionales: [],
            observaciones: '',
            ultimoLogin: '',
            ultimoArranque: '',
            ultimoEscaneo: '',
            fechaInstalacion: '',
            notas: '',
            ip: '',
            ...initialData,
            fechaCompra: initialData?.fechaCompra ? new Date(initialData.fechaCompra) : undefined,
            fechaGarantia: initialData?.fechaGarantia ? new Date(initialData.fechaGarantia) : undefined,
        });
    }, [initialData, form]);

    const handleModelChange = (value: string, fieldName: `modelo` | `dispositivosAdicionales.${number}.modelo`) => {
        const isAdditional = fieldName.includes('dispositivosAdicionales');
        const index = isAdditional ? parseInt(fieldName.split('.')[1], 10) : -1;

        if (value === 'otra') {
            if (isAdditional) {
                setShowOtherModelInputs(prev => ({ ...prev, [index]: true }));
            } else {
                setShowOtherModelInput(true);
            }
            form.setValue(fieldName, '');
        } else {
            if (isAdditional) {
                setShowOtherModelInputs(prev => ({ ...prev, [index]: false }));
            } else {
                setShowOtherModelInput(false);
            }
            form.setValue(fieldName, value);
        }
    };
    
    const handleAddNewModel = (index: number = -1) => {
        const isAdditional = index > -1;
        const newModel = (isAdditional ? otherModelValues[index] : otherModelValue)?.trim();
        const deviceType = form.watch(isAdditional ? `dispositivosAdicionales.${index}.tipo` : 'tipo')?.toUpperCase() as keyof typeof deviceModelsByType;

        if (newModel && deviceType) {
            setAllModels(prev => {
                const currentModels = prev[deviceType] || [];
                if (!currentModels.includes(newModel)) {
                    return { ...prev, [deviceType]: [...currentModels, newModel].sort() };
                }
                return prev;
            });
            form.setValue(isAdditional ? `dispositivosAdicionales.${index}.modelo` : 'modelo', newModel, { shouldValidate: true });
            
            if (isAdditional) {
                setShowOtherModelInputs(prev => ({ ...prev, [index]: false }));
                setOtherModelValues(prev => ({ ...prev, [index]: '' }));
            } else {
                setShowOtherModelInput(false);
                setOtherModelValue('');
            }
            
            toast({
                title: "Modelo Agregado",
                description: `"${newModel}" ha sido seleccionado y añadido a la lista.`,
            });
        }
    };


    const onSubmit = async (data: InventarioEquipoData) => {
        setIsLoading(true);
        
        const result = isEditing 
            ? await updateInventarioEquipo(initialData!.id!, data)
            : await saveInventarioEquipo(data);

        if (result.success || result.id) {
            toast({
                title: `Equipo ${isEditing ? 'Actualizado' : 'Registrado'}`,
                description: result.message || `El equipo ha sido ${isEditing ? 'actualizado' : 'registrado'} con éxito.`,
            });
            onSuccess();
        } else {
            toast({
                title: "Error",
                description: result.error || `No se pudo ${isEditing ? 'actualizar' : 'registrar'} el equipo`,
                variant: "destructive",
            });
        }
        setIsLoading(false);
    };
    
    const regionOptions = useMemo(() => 
        regions.filter(r => r.slug !== 'general').flatMap(region =>
            region.subRegions 
                ? region.subRegions.map(sub => ({ label: sub.name, value: sub.name }))
                : { label: region.name, value: region.name }
        ), 
    []);

    const municipioOptions = useMemo(() => {
        const uniqueMunicipios = [...new Set(regionalData.map(item => item.municipio.trim()))];
        return uniqueMunicipios.sort().map(m => ({ label: m, value: m }));
    }, []);

    const mainDeviceType = form.watch('tipo')?.toUpperCase() || '';
    const availableMainModels = allModels[mainDeviceType] || [];

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <Card>
                    <CardHeader><CardTitle>Información del Equipo Principal</CardTitle></CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <FormField control={form.control} name="tipo" render={({ field }) => ( <FormItem><FormLabel>Tipo de Equipo</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{equipoTipos.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
                        <FormField control={form.control} name="marca" render={({ field }) => ( <FormItem><FormLabel>Marca</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{equipoMarcas.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
                         <FormField control={form.control} name="modelo" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Modelo</FormLabel>
                                <Select onValueChange={(value) => handleModelChange(value, 'modelo')} value={field.value} disabled={readOnly || showOtherModelInput}>
                                    <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar modelo..." /></SelectTrigger></FormControl>
                                    <SelectContent>
                                        {availableMainModels.map(model => <SelectItem key={model} value={model}>{model}</SelectItem>)}
                                        <SelectItem value="otra">Otro...</SelectItem>
                                    </SelectContent>
                                </Select>
                                {showOtherModelInput && !readOnly && (
                                    <div className="flex items-center gap-2 mt-2">
                                        <Input value={otherModelValue} onChange={(e) => setOtherModelValue(e.target.value)} placeholder="Especifique el nuevo modelo" autoFocus />
                                        <Button type="button" size="icon" variant="outline" onClick={() => handleAddNewModel()}>
                                            <PlusCircle className="h-4 w-4" />
                                        </Button>
                                    </div>
                                )}
                                <FormMessage />
                            </FormItem>
                         )}/>
                        <FormField control={form.control} name="serial" render={({ field }) => ( <FormItem><FormLabel>Serial</FormLabel><div className="flex items-center gap-2"><FormControl><Input {...field} disabled={readOnly} /></FormControl><Button type="button" variant="outline" size="icon" disabled={readOnly}><QrCode className="h-4 w-4"/></Button></div><FormMessage /></FormItem> )}/>
                        <FormField control={form.control} name="nombreEquipo" render={({ field }) => ( <FormItem className="lg:col-span-2"><FormLabel>Nombre del Equipo</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem> )} />
                        <FormField control={form.control} name="placa" render={({ field }) => ( <FormItem className="lg:col-span-2"><FormLabel>Placa</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem> )} />
                    </CardContent>
                </Card>

                 <Card>
                    <CardHeader><CardTitle>Asignación y Ubicación</CardTitle></CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <FormField control={form.control} name="usuarioAsignado" render={({ field }) => ( <FormItem><FormLabel>Usuario Asignado</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem> )}/>
                        <FormField control={form.control} name="cedula" render={({ field }) => ( <FormItem><FormLabel>Cédula</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem> )}/>
                        <FormField control={form.control} name="ubicacion" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Ubicación (Sede/Municipio)</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value} disabled={readOnly}>
                                    <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl>
                                    <SelectContent>
                                        {municipioOptions.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )} />
                        <FormField control={form.control} name="regional" render={({ field }) => ( <FormItem><FormLabel>Regional</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{regionOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
                        <FormField control={form.control} name="area" render={({ field }) => (
                            <FormItem className="lg:col-span-4">
                            <FormLabel>Área</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value} disabled={readOnly}>
                                <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Seleccionar área..." />
                                </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                {dependenciaOptions.map((option) => (
                                    <SelectItem key={option.value} value={option.value}>
                                    {option.label}
                                    </SelectItem>
                                ))}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                            </FormItem>
                        )} />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader><CardTitle>Especificaciones y Estado</CardTitle></CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <FormField control={form.control} name="estado" render={({ field }) => ( <FormItem><FormLabel>Estado del Equipo</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{equipoEstados.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
                        <FormField control={form.control} name="sistemaOperativo" render={({ field }) => ( <FormItem><FormLabel>Sistema Operativo</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{sistemaOperativoOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
                        <FormField control={form.control} name="processorType" render={({ field }) => ( <FormItem><FormLabel>Procesador</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{processorOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
                        <FormField control={form.control} name="memoria" render={({ field }) => ( <FormItem><FormLabel>Memoria RAM</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{memoryOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
                        <FormField control={form.control} name="fechaCompra" render={({ field }) => ( <FormItem><FormLabel>Fecha de Compra</FormLabel><DatePicker date={field.value || undefined} setDate={field.onChange} isOpen={isFechaCompraOpen} setIsOpen={setIsFechaCompraOpen} disabled={readOnly} /><FormMessage /></FormItem> )} />
                        <FormField control={form.control} name="fechaGarantia" render={({ field }) => ( <FormItem><FormLabel>Vencimiento de Garantía</FormLabel><DatePicker date={field.value || undefined} setDate={field.onChange} isOpen={isFechaGarantiaOpen} setIsOpen={setIsFechaGarantiaOpen} disabled={readOnly} /><FormMessage /></FormItem> )} />
                        <FormField control={form.control} name="ip" render={({ field }) => ( <FormItem className="lg:col-span-2"><FormLabel>Dirección IP</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem> )} />
                    </CardContent>
                </Card>
                
                <Card>
                    <CardHeader>
                        <CardTitle>Dispositivos Adicionales</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                         {fields.map((field, index) => {
                            const deviceType = form.watch(`dispositivosAdicionales.${index}.tipo`)?.toUpperCase() as keyof typeof deviceModelsByType;
                            const availableModels = allModels[deviceType] || [];
                            const showOther = showOtherModelInputs[index];

                            return (
                                <div key={field.id} className="border p-4 rounded-md space-y-2 relative">
                                    {!readOnly && (
                                        <Button type="button" variant="ghost" size="icon" className="absolute top-1 right-1 h-7 w-7" onClick={() => remove(index)}>
                                            <Trash2 className="h-4 w-4 text-destructive"/>
                                        </Button>
                                    )}
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                        <FormField control={form.control} name={`dispositivosAdicionales.${index}.tipo`} render={({ field }) => ( <FormItem><FormLabel>Tipo</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{["Monitor", "Impresora", "Escaner", "Teléfono IP", "Otro"].map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select></FormItem> )}/>
                                        <FormField control={form.control} name={`dispositivosAdicionales.${index}.marca`} render={({ field }) => ( <FormItem><FormLabel>Marca</FormLabel><FormControl><Input {...field} disabled={readOnly}/></FormControl></FormItem> )}/>
                                        <FormField control={form.control} name={`dispositivosAdicionales.${index}.modelo`} render={({ field: modeloField }) => (
                                            <FormItem>
                                                <FormLabel>Modelo</FormLabel>
                                                <Select onValueChange={(value) => handleModelChange(value, `dispositivosAdicionales.${index}.modelo`)} value={modeloField.value} disabled={readOnly || showOther}>
                                                    <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar modelo..." /></SelectTrigger></FormControl>
                                                    <SelectContent>
                                                        {availableModels.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                                                        <SelectItem value="otra">Otro...</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                {showOther && !readOnly && (
                                                    <div className="flex items-center gap-2 mt-2">
                                                        <Input 
                                                            value={otherModelValues[index] || ''} 
                                                            onChange={(e) => setOtherModelValues(prev => ({...prev, [index]: e.target.value}))} 
                                                            placeholder="Nuevo modelo" 
                                                        />
                                                        <Button type="button" size="icon" variant="outline" onClick={() => handleAddNewModel(index)}>
                                                            <PlusCircle className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                )}
                                            </FormItem>
                                        )}/>
                                        <FormField control={form.control} name={`dispositivosAdicionales.${index}.serial`} render={({ field }) => ( <FormItem><FormLabel>Serial</FormLabel><FormControl><Input {...field} disabled={readOnly}/></FormControl></FormItem> )}/>
                                        <FormField control={form.control} name={`dispositivosAdicionales.${index}.placa`} render={({ field }) => ( <FormItem><FormLabel>Placa</FormLabel><FormControl><Input {...field} disabled={readOnly}/></FormControl></FormItem> )}/>
                                    </div>
                                </div>
                             )
                         })}
                         {!readOnly && <Button type="button" variant="outline" size="sm" onClick={() => append({ tipo: 'Monitor', marca: '', modelo: '', serial: '', placa: '' })}><PlusCircle className="mr-2 h-4 w-4" /> Agregar Dispositivo</Button>}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader><CardTitle>Información Adicional y Notas</CardTitle></CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                         <FormField control={form.control} name="ultimoLogin" render={({ field }) => ( <FormItem><FormLabel>Último Login</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl></FormItem> )}/>
                         <FormField control={form.control} name="ultimoArranque" render={({ field }) => ( <FormItem><FormLabel>Último Arranque</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl></FormItem> )}/>
                         <FormField control={form.control} name="ultimoEscaneo" render={({ field }) => ( <FormItem><FormLabel>Último Escaneo</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl></FormItem> )}/>
                         <FormField control={form.control} name="fechaInstalacion" render={({ field }) => ( <FormItem><FormLabel>Fecha Instalación</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl></FormItem> )}/>
                        <FormField control={form.control} name="observaciones" render={({ field }) => ( <FormItem className="lg:col-span-2"><FormLabel>Observaciones</FormLabel><FormControl><Textarea {...field} disabled={readOnly} /></FormControl></FormItem> )}/>
                        <FormField control={form.control} name="notas" render={({ field }) => ( <FormItem className="lg:col-span-2"><FormLabel>Notas</FormLabel><FormControl><Textarea {...field} disabled={readOnly} /></FormControl></FormItem> )}/>
                    </CardContent>
                </Card>
                
                {!readOnly && (
                    <div className="flex justify-end pt-4">
                        <Button type="submit" disabled={isLoading}>
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                            {isEditing ? 'Guardar Cambios' : 'Registrar Equipo'}
                        </Button>
                    </div>
                )}
            </form>
        </Form>
    );
}
