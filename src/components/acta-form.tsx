
"use client";

import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { useForm, Controller, UseFormReturn, useFieldArray, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ActaDataSchema, type ActaData, hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, EquiposEnum, ComponentesEnum, sanitizeTaskKey } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Eye, Save, Trash2, CalendarIcon, PlusCircle, Loader2, Search, Check, X, Pencil, FileSignature } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from "@/hooks/use-toast";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue, SelectLabel } from "@/components/ui/select";
import { findLatestActaBySerial, findInventarioByCedula, getInventarioEquipos, findLatestActaByCedula } from '@/lib/actions';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SignatureField } from './signature-field';
import { MantenimientoPreview } from './acta/mantenimiento-preview';
import { regionalData } from '@/lib/nomenclatura-data';


interface ActaFormProps {
  initialData?: Partial<ActaData>;
  readOnly?: boolean;
  onSaveDraft?: (data: ActaData, status: 'Borrador') => Promise<void>;
  onFinalize?: (data: ActaData, status: 'Finalizado') => Promise<void>;
  isLoading?: boolean;
  userNameForSignature?: string;
}

const TaskTableComponent = ({ 
  tasks, 
  form,
  fieldNamePrefix,
  readOnly,
}: { 
  tasks: string[], 
  form: UseFormReturn<ActaData>, 
  fieldNamePrefix: keyof ActaData,
  readOnly?: boolean,
}) => {
  return (
    <FormProvider {...form}>
      <div className="space-y-2">
        {tasks.map((task) => {
          const taskKey = sanitizeTaskKey(task) as any;
          const aplicaPath = `${fieldNamePrefix}.${taskKey}.aplica` as const;
          const noAplicaPath = `${fieldNamePrefix}.${taskKey}.noAplica` as const;

          return (
            <div key={task} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-2 border rounded-md hover:bg-muted/50">
              <p className="flex-1 text-sm text-foreground mb-2 sm:mb-0">{task}</p>
              <div className="flex gap-4 sm:gap-6 shrink-0">
                <FormField
                  control={form.control}
                  name={aplicaPath}
                  render={({ field }) => (
                    <FormItem className="flex items-center space-x-2 space-y-0">
                      <FormLabel className="text-xs font-normal" htmlFor={`aplica-${taskKey}`}>Aplica</FormLabel>
                      <FormControl>
                        {readOnly ? (
                            <div className="font-bold">{field.value && 'X'}</div>
                          ) : (
                            <Checkbox
                              id={`aplica-${taskKey}`}
                              checked={field.value}
                              onCheckedChange={(checked) => {
                                field.onChange(checked);
                                if (checked) {
                                  form.setValue(noAplicaPath, false);
                                }
                              }}
                            />
                          )}
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name={noAplicaPath}
                  render={({ field }) => (
                    <FormItem className="flex items-center space-x-2 space-y-0">
                      <FormLabel className="text-xs font-normal" htmlFor={`noAplica-${taskKey}`}>No Aplica</FormLabel>
                      <FormControl>
                        {readOnly ? (
                            <div className="font-bold">{field.value && 'X'}</div>
                          ) : (
                            <Checkbox
                              id={`noAplica-${taskKey}`}
                              checked={field.value}
                              onCheckedChange={(checked) => {
                                field.onChange(checked);
                                if (checked) {
                                  form.setValue(aplicaPath, false);
                                }
                              }}
                            />
                          )}
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </div>
          );
        })}
      </div>
    </FormProvider>
  );
};

const defaultFormValues: Partial<ActaData> = {
  equipos: []
};

export function ActaForm({ initialData, readOnly = false, onSaveDraft, onFinalize, isLoading = false, userNameForSignature }: ActaFormProps) {
  const form = useForm<ActaData>({
    resolver: zodResolver(ActaDataSchema),
    defaultValues: defaultFormValues,
  });
  const { toast } = useToast();
  
  const { fields, append, remove, replace } = useFieldArray({
    control: form.control,
    name: "equipos",
  });
  const [selectedEquipo, setSelectedEquipo] = useState<typeof EquiposEnum[number] | ''>('');
  const [isSearching, setIsSearching] = useState(false);

  // States for dynamic models
  const [modelsByType, setModelsByType] = useState<Record<string, string[]>>({});
  const [showOtherModelInput, setShowOtherModelInput] = useState<Record<number, boolean>>({});
  const [otherModelValue, setOtherModelValue] = useState<Record<number, string>>({});


  const { watch, setValue, getValues } = form;
  const nombreUsuario = watch('nombreUsuario');
  const router = useRouter();

  const municipioOptions = useMemo(() => {
    const uniqueMunicipios = [...new Set(regionalData.map(item => item.municipio.trim()))];
    return uniqueMunicipios.sort().map(m => ({ label: m, value: m }));
  }, []);

  useEffect(() => {
    async function fetchModels() {
        if (readOnly) return;
        try {
            const equipos = await getInventarioEquipos();
            const groupedModels: Record<string, Set<string>> = {};

            const processDevice = (tipo?: string, modelo?: string) => {
                if (tipo && modelo) {
                    const tipoKey = tipo.toUpperCase();
                    if (!groupedModels[tipoKey]) {
                        groupedModels[tipoKey] = new Set();
                    }
                    groupedModels[tipoKey].add(modelo);
                }
            };

            equipos.forEach(equipo => {
                processDevice(equipo.tipo, equipo.modelo);
                equipo.dispositivosAdicionales?.forEach(dispositivo => {
                    processDevice(dispositivo.tipo, dispositivo.modelo);
                });
            });

            const finalModels: Record<string, string[]> = {};
            for (const tipo in groupedModels) {
                finalModels[tipo] = Array.from(groupedModels[tipo]).sort();
            }
            setModelsByType(finalModels);

        } catch (error) {
            console.error("Failed to fetch inventory for models:", error);
            toast({ title: "Error", description: "No se pudieron cargar los modelos de equipos existentes.", variant: "destructive" });
        }
    }
    fetchModels();
  }, [readOnly, toast]);


  useEffect(() => {
    if(!readOnly) {
      setValue('firmaRecibiNombre', nombreUsuario || '', { shouldValidate: true });
      if (userNameForSignature) {
        setValue('firmaEntregaNombre', userNameForSignature, { shouldValidate: true });
      }
    }
  }, [nombreUsuario, userNameForSignature, setValue, readOnly]);

  const handleSearchByCedula = async () => {
    const cedula = getValues('cedula');
    if (!cedula || cedula.trim() === '') {
        toast({
            title: "Cédula Vacía",
            description: "Por favor, ingrese un número de cédula para buscar.",
            variant: "destructive",
        });
        return;
    }

    setIsSearching(true);
    try {
        const latestActa = await findLatestActaByCedula(cedula);
        if (latestActa) {
            form.reset(latestActa); // Carga todos los datos del acta anterior
            replace(latestActa.equipos || []);
            toast({ title: "Acta Anterior Encontrada", description: `Se cargaron los datos del acta ${latestActa.consecutivo}.` });
        } else {
            const inventarioItem = await findInventarioByCedula(cedula);
            if (inventarioItem) {
                form.setValue('nombreUsuario', inventarioItem.usuarioAsignado || '', { shouldValidate: true });
                form.setValue('cedula', inventarioItem.cedula || '', { shouldValidate: true });
                form.setValue('cargo', inventarioItem.cargo || '', { shouldValidate: true });
                form.setValue('sede', inventarioItem.ubicacion || '', { shouldValidate: true });
                
                const equiposACargar = [
                  { tipo: inventarioItem.tipo?.toUpperCase(), modelo: inventarioItem.modelo, serial: inventarioItem.serial, placa: inventarioItem.placa },
                  ...(inventarioItem.dispositivosAdicionales || []).map(p => ({
                      tipo: p.tipo?.toUpperCase(),
                      modelo: p.modelo,
                      serial: p.serial,
                      placa: p.placa
                  }))
                ].filter(e => e.tipo && EquiposEnum.includes(e.tipo as any));

                replace(equiposACargar as any);

                toast({ title: "Datos de Inventario Encontrados", description: `Se cargaron los datos para ${inventarioItem.usuarioAsignado}.` });
            } else {
                toast({ title: "No se encontraron datos", description: "No se encontró ningún registro previo con esa cédula.", variant: "default" });
            }
        }
    } catch (error) {
        console.error("Error searching by cedula:", error);
        toast({ title: "Error de Búsqueda", description: "Ocurrió un error al buscar.", variant: "destructive" });
    } finally {
        setIsSearching(false);
    }
  };


  const handleSearchBySerial = async (index: number) => {
    const serial = form.getValues(`equipos.${index}.serial`);
    if (!serial || serial.trim() === '') {
        toast({
            title: "Serial Vacío",
            description: "Por favor, ingrese un número de serial para buscar.",
            variant: "destructive",
        });
        return;
    }

    setIsSearching(true);
    try {
        const acta = await findLatestActaBySerial(serial);
        if (acta) {
            form.setValue('nombreUsuario', acta.nombreUsuario || '', { shouldValidate: true });
            form.setValue('cedula', acta.cedula || '', { shouldValidate: true });
            form.setValue('semestre', acta.semestre || '', { shouldValidate: true });
            form.setValue('cargo', acta.cargo || '', { shouldValidate: true });
            form.setValue('nivel', acta.nivel || '', { shouldValidate: true });
            form.setValue('sede', acta.sede || '', { shouldValidate: true });
            form.setValue('piso', acta.piso || '', { shouldValidate: true });
            form.setValue('tel', acta.tel || '', { shouldValidate: true });

            if (acta.equipos && acta.equipos.length > 0) { replace(acta.equipos); }
            if (acta.componentes) { form.setValue('componentes', acta.componentes, { shouldValidate: true }); }

            toast({ title: "Datos Encontrados", description: `Se cargaron los datos completos del acta ${acta.consecutivo}.` });
        } else {
            const inventarioItem = await findInventarioBySerial(serial);
            if (inventarioItem) {
                form.setValue('nombreUsuario', inventarioItem.usuarioAsignado || '', { shouldValidate: true });
                form.setValue('cedula', inventarioItem.cedula || '', { shouldValidate: true });
                form.setValue('cargo', inventarioItem.cargo || '', { shouldValidate: true });
                form.setValue('sede', inventarioItem.ubicacion || '', { shouldValidate: true });
                 toast({ title: "Datos de Inventario Encontrados", description: `Se cargaron los datos del inventario para ${inventarioItem.usuarioAsignado}.` });
            } else {
                toast({ title: "No se encontraron datos", description: "No se encontró ningún acta o equipo en inventario con ese serial.", variant: "default" });
            }
        }
    } catch (error) {
        console.error("Error searching by serial:", error);
        toast({ title: "Error de Búsqueda", description: "Ocurrió un error al buscar el serial.", variant: "destructive" });
    } finally {
        setIsSearching(false);
    }
  };
  
  useEffect(() => {
    const mergedData = { ...defaultFormValues, ...initialData };
    mergedData.equipos = Array.isArray(initialData?.equipos) ? initialData.equipos : [];
    form.reset(mergedData);

    if (!readOnly && userNameForSignature) {
      form.setValue('firmaEntregaNombre', userNameForSignature, { shouldValidate: true });
    }
  }, [initialData, form, readOnly, userNameForSignature]);
  
  const handleModelChange = (index: number, value: string) => {
    setShowOtherModelInput(prev => ({ ...prev, [index]: value === 'otra' }));
    if (value !== 'otra') {
      form.setValue(`equipos.${index}.modelo`, value);
    } else {
      form.setValue(`equipos.${index}.modelo`, '');
    }
  };
  
  const handleAddNewModel = (index: number) => {
    const newModel = otherModelValue[index]?.trim();
    const deviceType = form.watch(`equipos.${index}.tipo`);
    if (newModel && deviceType) {
        setModelsByType(prev => {
            const currentModels = prev[deviceType] || [];
            if (!currentModels.includes(newModel)) {
                return { ...prev, [deviceType]: [...currentModels, newModel].sort() };
            }
            return prev;
        });
        form.setValue(`equipos.${index}.modelo`, newModel, { shouldValidate: true });
        setShowOtherModelInput(prev => ({ ...prev, [index]: false }));
        setOtherModelValue(prev => ({ ...prev, [index]: '' }));
    }
  };


  // Readonly View
  if (readOnly) {
    const currentActaData = form.getValues() as ActaData;
    // Ensure dates are valid before passing to preview
    const previewData = {
        ...currentActaData,
        fechaMantenimiento: currentActaData.fechaMantenimiento ? new Date(currentActaData.fechaMantenimiento).toISOString() : null,
    };
    return <MantenimientoPreview acta={previewData as ActaData} />;
  }

  
  return (
    <FormProvider {...form}>
      <form className="space-y-6">
        <Card>
          <CardHeader>
             {readOnly ? null : (
                   <CardTitle>Información del Usuario</CardTitle>
                )}
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:col-span-2">
                <FormField control={form.control} name="fechaMantenimiento" render={({ field }) => (
                  <FormItem><FormLabel>Fecha Mant.</FormLabel>
                    {readOnly ? (<p className="text-sm pt-2">{field.value ? format(new Date(field.value), "PPP", { locale: es }) : 'N/A'}</p>) : (
                        <Popover><PopoverTrigger asChild><FormControl><Button variant={"outline"} className={cn("w-full justify-start text-left font-normal",!field.value && "text-muted-foreground")}>{field.value ? format(new Date(field.value), "PPP", { locale: es }) : <span>Seleccionar</span>}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" /></Button></FormControl></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={field.value ? new Date(field.value) : undefined} onSelect={field.onChange} initialFocus locale={es}/></PopoverContent></Popover>
                    )}
                  <FormMessage /></FormItem>
                )} />
                 <FormField control={form.control} name="semestre" render={({ field }) => (
                  <FormItem><FormLabel>Semestre</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}<FormMessage /></FormItem>
                )} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:col-span-2">
                 <FormField control={form.control} name="nombreUsuario" render={({ field }) => (
                  <FormItem><FormLabel>Nombre del Usuario</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}<FormMessage /></FormItem>
                )} />
                 <FormField control={form.control} name="cedula" render={({ field }) => (
                  <FormItem><FormLabel>Cédula</FormLabel>
                     {readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : 
                      <div className="flex items-center gap-2">
                        <FormControl><Input {...field} value={field.value || ''} onKeyDown={e => e.key === 'Enter' && handleSearchByCedula()} /></FormControl>
                        <Button type="button" variant="outline" size="icon" onClick={handleSearchByCedula} disabled={isSearching}>
                          {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                        </Button>
                      </div>
                      }
                  <FormMessage /></FormItem>
                )} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:col-span-2">
                  <FormField control={form.control} name="cargo" render={({ field }) => (
                    <FormItem><FormLabel>Cargo</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}<FormMessage /></FormItem>
                  )} />
                   <FormField control={form.control} name="nivel" render={({ field }) => (
                    <FormItem><FormLabel>Nivel</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}<FormMessage /></FormItem>
                  )} />
              </div>
               <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:col-span-2">
                   <FormField control={form.control} name="tel" render={({ field }) => (
                    <FormItem className="lg:col-span-1"><FormLabel>Teléfono</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}<FormMessage /></FormItem>
                  )} />
                   <FormField control={form.control} name="sede" render={({ field }) => (
                    <FormItem className="lg:col-span-1">
                      <FormLabel>Sede</FormLabel>
                      {readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> :
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Seleccionar sede..." />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {municipioOptions.map(option => (
                              <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      }
                      <FormMessage />
                    </FormItem>
                  )} />
                   <FormField control={form.control} name="piso" render={({ field }) => (
                    <FormItem className="lg:col-span-1"><FormLabel>Piso</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}<FormMessage /></FormItem>
                  )} />
              </div>
          </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle>Información de Equipos</CardTitle>
                <CardDescription>Agregue todos los equipos y dispositivos asociados a este mantenimiento.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {!readOnly && (
                    <div className="flex flex-wrap items-center gap-2">
                        <Select onValueChange={(value: typeof EquiposEnum[number]) => setSelectedEquipo(value)} value={selectedEquipo}>
                            <SelectTrigger className="w-full sm:w-[280px]"><SelectValue placeholder="Seleccione un tipo de equipo para agregar" /></SelectTrigger>
                            <SelectContent><SelectGroup><SelectLabel>Tipos de Equipo</SelectLabel>{EquiposEnum.map(equipo => (<SelectItem key={equipo} value={equipo}>{equipo.replace(/_/g, ' ')}</SelectItem>))}</SelectGroup></SelectContent>
                        </Select>
                        <Button type="button" onClick={() => { if (selectedEquipo) { append({ tipo: selectedEquipo, modelo: '', serial: '', placa: '' }); } }} disabled={!selectedEquipo}><PlusCircle className="mr-2 h-4 w-4" /> Agregar</Button>
                    </div>
                )}
                {fields.map((field, index) => {
                    const tipoEquipo = watch(`equipos.${index}.tipo`);
                    const availableModels = modelsByType[tipoEquipo?.toUpperCase() as keyof typeof modelsByType] || [];

                    return (
                        <div key={field.id} className="border p-4 rounded-lg bg-muted/50 relative">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                <FormField control={form.control} name={`equipos.${index}.tipo`} render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Tipo</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value} disabled={readOnly}>
                                            <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar tipo..." /></SelectTrigger></FormControl>
                                            <SelectContent>{EquiposEnum.map(tipo => (<SelectItem key={tipo} value={tipo}>{tipo.replace(/_/g, ' ')}</SelectItem>))}</SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}/>
                                <FormField control={form.control} name={`equipos.${index}.modelo`} render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Modelo</FormLabel>
                                        {readOnly ? (
                                            <p className="text-sm pt-2">{field.value || 'N/A'}</p>
                                        ) : (
                                            <>
                                                <Select onValueChange={(value) => handleModelChange(index, value)} value={field.value} disabled={showOtherModelInput[index]}>
                                                    <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar modelo..." /></SelectTrigger></FormControl>
                                                    <SelectContent>
                                                        {availableModels.map(model => <SelectItem key={model} value={model}>{model}</SelectItem>)}
                                                        <SelectItem value="otra">Otro...</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                {showOtherModelInput[index] && (
                                                    <div className="flex items-center gap-2 mt-2">
                                                        <Input value={otherModelValue[index] || ''} onChange={(e) => setOtherModelValue(prev => ({...prev, [index]: e.target.value}))} placeholder="Nuevo modelo" />
                                                        <Button type="button" size="icon" variant="outline" onClick={() => handleAddNewModel(index)}>
                                                            <PlusCircle className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                )}
                                            </>
                                        )}
                                    </FormItem>
                                )}/>
                                <FormField control={form.control} name={`equipos.${index}.serial`} render={({ field: formField }) => (
                                    <FormItem><FormLabel>Serial</FormLabel>
                                      {readOnly ? <p className="text-sm pt-2">{formField.value || 'N/A'}</p> : (
                                        <div className="flex items-center gap-2">
                                            <FormControl><Input {...formField} value={formField.value || ''} disabled={isSearching} onKeyDown={e => e.key === 'Enter' && handleSearchBySerial(index)}/></FormControl>
                                            <Button type="button" variant="outline" size="icon" onClick={() => handleSearchBySerial(index)} disabled={isSearching}>{isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}</Button>
                                        </div>
                                      )}
                                    </FormItem>
                                )}/>
                                <FormField control={form.control} name={`equipos.${index}.placa`} render={({ field }) => (<FormItem><FormLabel>Placa</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}</FormItem>)}/>
                            </div>
                            {!readOnly && <Button type="button" variant="ghost" size="icon" className="absolute top-2 right-2 h-7 w-7 text-destructive" onClick={() => remove(index)}><Trash2 className="h-4 w-4" /></Button>}
                        </div>
                    );
                })}
            </CardContent>
        </Card>

        <Card>
            <CardHeader><CardTitle>Componentes y Novedades</CardTitle></CardHeader>
            <CardContent>
                <div className="space-y-2 mb-4"><FormLabel>Componentes</FormLabel>
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 p-4 border rounded-lg">
                        {ComponentesEnum.map(comp => (
                            <FormField key={comp} control={form.control} name={`componentes.${comp}` as any} render={({ field }) => (
                                <FormItem className="flex items-center gap-2">
                                    <FormControl>
                                        {readOnly ? (
                                            <div className="font-bold">{field.value && 'X'}</div>
                                        ) : (
                                            <Checkbox checked={!!field.value} onCheckedChange={field.onChange} />
                                        )}
                                    </FormControl>
                                    <FormLabel className="font-normal">{comp}</FormLabel>
                                </FormItem>
                            )}/>
                        ))}
                    </div>
                </div>
                 <FormField control={form.control} name="novedadEncontrada" render={({ field }) => (
                    <FormItem><FormLabel>Novedad Encontrada</FormLabel>{readOnly ? <p className="text-sm pt-2 whitespace-pre-wrap">{field.value || 'N/A'}</p> : <FormControl><Textarea {...field} rows={3} value={field.value || ''} /></FormControl>}<FormMessage /></FormItem>
                )} />
            </CardContent>
        </Card>

        <Card>
            <CardHeader><CardTitle>Checklist de Tareas de Mantenimiento</CardTitle></CardHeader>
            <CardContent>
                 <Tabs defaultValue="hardware">
                    <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 h-auto">
                        <TabsTrigger value="hardware">Hardware/Software</TabsTrigger>
                        <TabsTrigger value="conectividad">Conectividad</TabsTrigger>
                        <TabsTrigger value="capacitacion">Capacitación</TabsTrigger>
                        <TabsTrigger value="evidencias">Evidencias</TabsTrigger>
                    </TabsList>
                    <TabsContent value="hardware"><TaskTableComponent tasks={hardwareSoftwareTasksList} form={form} fieldNamePrefix="hardwareSoftwareTasks" readOnly={readOnly}/></TabsContent>
                    <TabsContent value="conectividad"><TaskTableComponent tasks={conectividadTasksList} form={form} fieldNamePrefix="conectividadTasks" readOnly={readOnly}/></TabsContent>
                    <TabsContent value="capacitacion"><TaskTableComponent tasks={capacitacionTasksList} form={form} fieldNamePrefix="capacitacionTasks" readOnly={readOnly}/></TabsContent>
                    <TabsContent value="evidencias"><TaskTableComponent tasks={evidenciasTasksList} form={form} fieldNamePrefix="evidenciasTasks" readOnly={readOnly}/></TabsContent>
                </Tabs>
            </CardContent>
        </Card>
        
        <Card>
            <CardHeader>
                <CardTitle>Observaciones y Firmas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <FormField control={form.control} name="observaciones" render={({ field }) => (
                    <FormItem className="flex-grow flex flex-col">
                        <FormLabel>Observaciones adicionales</FormLabel>
                            {readOnly ? <p className="text-sm pt-2 whitespace-pre-wrap flex-grow">{field.value || 'N/A'}</p> :
                            <FormControl><Textarea {...field} rows={4} className="flex-grow resize-none" value={field.value || ''} /></FormControl>
                            }
                        <FormMessage />
                    </FormItem>
                )} />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
                    <SignatureField
                        label="Recibí a conformidad:"
                        nameField={form.register('firmaRecibiNombre')}
                        ccField={null}
                        signatureFieldName="firmaRecibiFirma"
                        isReadOnly={readOnly}
                        initialSignature={initialData?.firmaRecibiFirma}
                    />
                    <SignatureField
                        label="Entregué a conformidad:"
                        nameField={form.register('firmaEntregaNombre')}
                        ccField={null}
                        signatureFieldName="firmaEntregaFirma"
                        isReadOnly={readOnly}
                        initialSignature={initialData?.firmaEntregaFirma}
                    />
                </div>
            </CardContent>
        </Card>

        {!readOnly && (
            <CardFooter className="flex justify-end gap-2 mt-6 print-hide">
                <Button type="button" variant="outline" onClick={() => form.reset(defaultFormValues)}>
                    <X className="mr-2 h-4 w-4" /> Cancelar
                </Button>
                {onSaveDraft && (
                    <Button type="button" variant="secondary" onClick={form.handleSubmit(data => onSaveDraft(data, 'Borrador'))} disabled={isLoading}>
                        {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Guardando...</> : <><Save className="mr-2 h-4 w-4"/>Guardar Borrador</>}
                    </Button>
                )}
                {onFinalize && (
                        <Button type="button" onClick={form.handleSubmit(data => onFinalize(data, 'Finalizado'))} disabled={isLoading}>
                        {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Finalizando...</> : <><FileSignature className="mr-2 h-4 w-4"/>Guardar y Finalizar</>}
                    </Button>
                )}
            </CardFooter>
        )}
      </form>
    </FormProvider>
  );
}

