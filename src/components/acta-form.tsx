
"use client";

import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { useForm, Controller, UseFormReturn, useFieldArray, FormProvider, useFormContext } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ActaDataSchema, type ActaData, hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, sanitizeTaskKey, equipoMarcas } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Eye, Save, Trash2, CalendarIcon, PlusCircle, Loader2, Search, Check, X, Pencil, FileSignature, ArrowRight, ArrowLeft } from 'lucide-react';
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
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import { Progress } from './ui/progress';

interface ActaFormProps {
  initialData?: Partial<ActaData>;
  readOnly?: boolean;
  onSaveDraft?: (data: ActaData, status: 'Borrador') => Promise<void>;
  onFinalize?: (data: ActaData, status: 'Finalizado') => Promise<void>;
  isLoading?: boolean;
  userNameForSignature?: string;
  actaId?: string; // Add actaId to handle updates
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

const Step1 = ({ form, handleSearchByCedula, handleSearchBySerial, isSearching, modelsByType, setModelsByType, tiposDeEquipo, setTiposDeEquipo }: { form: UseFormReturn<ActaData>, handleSearchByCedula: () => void, handleSearchBySerial: (index: number) => void, isSearching: boolean, modelsByType: Record<string, string[]>, setModelsByType: React.Dispatch<React.SetStateAction<Record<string, string[]>>>, tiposDeEquipo: string[], setTiposDeEquipo: React.Dispatch<React.SetStateAction<string[]>> }) => {
    const { control, watch, setValue, getValues } = form;
    const { fields, append, remove } = useFieldArray({ control, name: "equipos" });
    const [selectedEquipo, setSelectedEquipo] = useState<string>('');
    
    const [showNewModelInput, setShowNewModelInput] = useState<Record<number, boolean>>({});
    const [newModelValue, setNewModelValue] = useState<Record<number, string>>({});

    const [showNewTipoInput, setShowNewTipoInput] = useState<Record<number, boolean>>({});
    const [newTipoValue, setNewTipoValue] = useState<Record<number, string>>({});

    const municipioOptions = useMemo(() => {
        const uniqueMunicipios = [...new Set(regionalData.map(item => item.municipio.trim()))];
        return uniqueMunicipios.sort().map(m => ({ label: m, value: m }));
    }, []);

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          handleSearchByCedula();
        }
    };
    
    const handleAddNewModel = (index: number) => {
      const model = newModelValue[index]?.trim().toUpperCase();
      const deviceType = getValues(`equipos.${index}.tipo`)?.toUpperCase() || '';
      if (model && deviceType) {
        setModelsByType(prev => {
          const currentModels = prev[deviceType] || [];
          if (!currentModels.includes(model)) {
            return { ...prev, [deviceType]: [...currentModels, model].sort() };
          }
          return prev;
        });
        setValue(`equipos.${index}.modelo`, model, { shouldValidate: true });
        setShowNewModelInput(prev => ({...prev, [index]: false}));
        setNewModelValue(prev => ({...prev, [index]: ''}));
      }
    };

    const handleAddNewTipo = (index: number) => {
        const nuevoTipo = newTipoValue[index]?.trim().toUpperCase();
        if (nuevoTipo && !tiposDeEquipo.includes(nuevoTipo)) {
            const newTipos = [...tiposDeEquipo, nuevoTipo].sort();
            setTiposDeEquipo(newTipos);
            setValue(`equipos.${index}.tipo`, nuevoTipo, { shouldValidate: true });
        } else if (nuevoTipo) {
            setValue(`equipos.${index}.tipo`, nuevoTipo, { shouldValidate: true });
        }
        setShowNewTipoInput(prev => ({ ...prev, [index]: false }));
        setNewTipoValue(prev => ({ ...prev, [index]: '' }));
    };

    const handleModelChange = (value: string, fieldName: `equipos.${number}.modelo`, index: number) => {
      if (value === 'otra') {
        setShowNewModelInput(prev => ({...prev, [index]: true}));
        setValue(fieldName, '');
      } else {
        setShowNewModelInput(prev => ({...prev, [index]: false}));
        setValue(fieldName, value, { shouldValidate: true });
      }
    };
  
    return (
      <div className="space-y-6">
        <Card>
            <CardHeader><CardTitle>Información del Usuario</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <FormField control={control} name="fechaMantenimiento" render={({ field }) => ( <FormItem><FormLabel>Fecha Mant.</FormLabel><Popover><PopoverTrigger asChild><FormControl><Button variant={"outline"} className={cn("w-full justify-start text-left font-normal",!field.value && "text-muted-foreground")}>{field.value ? format(new Date(field.value), "PPP", { locale: es }) : <span>Seleccionar</span>}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" /></Button></FormControl></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={field.value ? new Date(field.value) : undefined} onSelect={field.onChange} initialFocus locale={es}/></PopoverContent></Popover><FormMessage /></FormItem> )} />
                <FormField control={control} name="semestre" render={({ field }) => ( <FormItem><FormLabel>Semestre</FormLabel><FormControl><Input {...field} value={field.value || ''} /></FormControl><FormMessage /></FormItem> )} />
                <FormField control={control} name="nombreUsuario" render={({ field }) => ( <FormItem><FormLabel>Nombre del Usuario</FormLabel><FormControl><Input {...field} value={field.value || ''} /></FormControl><FormMessage /></FormItem> )} />
                <FormField control={control} name="cedula" render={({ field }) => ( <FormItem><FormLabel>Cédula</FormLabel><div className="flex items-center gap-2"><FormControl><Input {...field} value={field.value || ''} onKeyDown={handleKeyDown} /></FormControl><Button type="button" variant="outline" size="icon" onClick={handleSearchByCedula} disabled={isSearching}>{isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}</Button></div><FormMessage /></FormItem> )} />
                <FormField control={control} name="cargo" render={({ field }) => ( <FormItem><FormLabel>Cargo</FormLabel><FormControl><Input {...field} value={field.value || ''} /></FormControl><FormMessage /></FormItem> )} />
                <FormField control={control} name="nivel" render={({ field }) => ( <FormItem><FormLabel>Nivel</FormLabel><FormControl><Input {...field} value={field.value || ''} /></FormControl><FormMessage /></FormItem> )} />
                <FormField control={control} name="tel" render={({ field }) => ( <FormItem><FormLabel>Teléfono</FormLabel><FormControl><Input {...field} value={field.value || ''} /></FormControl><FormMessage /></FormItem> )} />
                <FormField control={control} name="sede" render={({ field }) => (
                    <FormItem><FormLabel>Sede</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar sede..." /></SelectTrigger></FormControl>
                            <SelectContent>{municipioOptions.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                )} />
                <FormField control={control} name="piso" render={({ field }) => ( <FormItem className="lg:col-span-4"><FormLabel>Piso</FormLabel><FormControl><Input {...field} value={field.value || ''} /></FormControl><FormMessage /></FormItem> )} />
            </CardContent>
        </Card>
        <Card>
            <CardHeader><CardTitle>Información de Equipos</CardTitle></CardHeader>
            <CardContent>
                <div className="flex flex-wrap items-center gap-2 mb-4">
                     <Select onValueChange={(value) => setSelectedEquipo(value as any)} value={selectedEquipo}>
                        <SelectTrigger className="w-full sm:w-[280px]"><SelectValue placeholder="Seleccione un tipo de equipo para agregar" /></SelectTrigger>
                        <SelectContent><SelectGroup><SelectLabel>Tipos de Equipo</SelectLabel>{tiposDeEquipo.map(equipo => (<SelectItem key={equipo} value={equipo}>{equipo}</SelectItem>))}</SelectGroup></SelectContent>
                    </Select>
                    <Button type="button" onClick={() => { if (selectedEquipo) { append({ tipo: selectedEquipo, marca: '', modelo: '', serial: '', placa: '' }); } }} disabled={!selectedEquipo}><PlusCircle className="mr-2 h-4 w-4" /> Agregar</Button>
                </div>
                <div className="space-y-4">
                    {fields.map((field, index) => {
                        const tipoEquipo = watch(`equipos.${index}.tipo`);
                        const availableModels = tipoEquipo ? modelsByType[tipoEquipo.toUpperCase()] || [] : [];
                        return (
                            <div key={field.id} className="border p-4 rounded-lg bg-muted/50 relative">
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                                     <FormField
                                        control={control} name={`equipos.${index}.tipo`} render={({ field: tipoField }) => (
                                        <FormItem>
                                            <FormLabel>Tipo</FormLabel>
                                                <div className="flex items-center gap-1">
                                                    <Select onValueChange={(value) => {
                                                        if(value === 'OTRO') setShowNewTipoInput(prev => ({ ...prev, [index]: true })); else { setShowNewTipoInput(prev => ({ ...prev, [index]: false})); tipoField.onChange(value); }
                                                    }} value={tipoField.value}>
                                                        <FormControl><SelectTrigger disabled={showNewTipoInput[index]}><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl>
                                                        <SelectContent>
                                                            <SelectItem value="OTRO">Otro...</SelectItem>
                                                            {tiposDeEquipo.map(tipo => (<SelectItem key={tipo} value={tipo}>{tipo}</SelectItem>))}
                                                        </SelectContent>
                                                    </Select>
                                                     <Button type="button" size="icon" variant="ghost" onClick={() => setShowNewTipoInput(prev => ({...prev, [index]: !prev[index]}))}>
                                                        {showNewTipoInput[index] ? <X className="h-4 w-4"/> : <PlusCircle className="h-4 w-4"/>}
                                                    </Button>
                                                </div>
                                                {showNewTipoInput[index] && (
                                                    <div className="flex items-center gap-1 mt-2">
                                                        <Input value={newTipoValue[index] || ''} onChange={(e) => setNewTipoValue(prev => ({...prev, [index]: e.target.value}))} placeholder="Nuevo tipo" autoFocus />
                                                        <Button type="button" size="icon" variant="ghost" onClick={() => handleAddNewTipo(index)}><Save className="h-4 w-4"/></Button>
                                                    </div>
                                                )}
                                            <FormMessage />
                                        </FormItem>
                                    )}/>
                                    <FormField control={control} name={`equipos.${index}.marca`} render={({ field }) => ( <FormItem><FormLabel>Marca</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{equipoMarcas.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
                                    <FormField control={control} name={`equipos.${index}.modelo`} render={({ field: modeloField }) => (
                                        <FormItem>
                                            <FormLabel>Modelo</FormLabel>
                                            <div className="flex items-center gap-1">
                                                <Select onValueChange={(value) => handleModelChange(value, `equipos.${index}.modelo`, index)} value={modeloField.value} disabled={showNewModelInput[index]}>
                                                    <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar modelo..." /></SelectTrigger></FormControl>
                                                    <SelectContent>
                                                        <SelectItem value="otra">Otro...</SelectItem>
                                                        {availableModels.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                                                    </SelectContent>
                                                </Select>
                                                <Button type="button" size="icon" variant="ghost" onClick={() => setShowNewModelInput(prev => ({...prev, [index]: !prev[index]}))}>
                                                     {showNewModelInput[index] ? <X className="h-4 w-4"/> : <PlusCircle className="h-4 w-4"/>}
                                                </Button>
                                            </div>
                                             {showNewModelInput[index] && (
                                                <div className="flex items-center gap-1 mt-2">
                                                    <Input value={newModelValue[index] || ''} onChange={(e) => setNewModelValue(prev => ({...prev, [index]: e.target.value}))} placeholder="Nuevo modelo" autoFocus />
                                                    <Button type="button" size="icon" variant="ghost" onClick={() => handleAddNewModel(index)}><Save className="h-4 w-4"/></Button>
                                                </div>
                                            )}
                                            <FormMessage />
                                        </FormItem>
                                    )}/>
                                    <FormField control={control} name={`equipos.${index}.serial`} render={({ field: formField }) => ( <FormItem><FormLabel>Serial</FormLabel><div className="flex items-center gap-2"><FormControl><Input {...formField} value={formField.value || ''} disabled={isSearching} onKeyDown={e => e.key === 'Enter' && handleSearchBySerial(index)}/></FormControl><Button type="button" variant="outline" size="icon" onClick={() => handleSearchBySerial(index)} disabled={isSearching}>{isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}</Button></div></FormItem> )}/>
                                    <FormField control={control} name={`equipos.${index}.placa`} render={({ field }) => (<FormItem><FormLabel>Placa</FormLabel><FormControl><Input {...field} value={field.value || ''} /></FormControl></FormItem>)}/>
                                </div>
                                <Button type="button" variant="ghost" size="icon" className="absolute top-2 right-2 h-7 w-7 text-destructive" onClick={() => remove(index)}><Trash2 className="h-4 w-4" /></Button>
                            </div>
                        );
                    })}
                </div>
            </CardContent>
        </Card>
      </div>
    );
};

const Step2 = ({ form, readOnly }: { form: UseFormReturn<ActaData>, readOnly?: boolean }) => {
    const { control } = form;
    return (
        <Card>
            <CardHeader><CardTitle>Paso 2: Checklists de Tareas</CardTitle></CardHeader>
            <CardContent>
                <Tabs defaultValue="hardware">
                    <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 h-auto">
                        <TabsTrigger value="hardware">Hardware/Software</TabsTrigger>
                        <TabsTrigger value="conectividad">Conectividad</TabsTrigger>
                        <TabsTrigger value="capacitacion">Capacitación</TabsTrigger>
                        <TabsTrigger value="evidencias">Evidencias</TabsTrigger>
                    </TabsList>
                    <TabsContent value="hardware" className="mt-4"><TaskTableComponent tasks={hardwareSoftwareTasksList} form={form} fieldNamePrefix="hardwareSoftwareTasks" readOnly={readOnly}/></TabsContent>
                    <TabsContent value="conectividad" className="mt-4"><TaskTableComponent tasks={conectividadTasksList} form={form} fieldNamePrefix="conectividadTasks" readOnly={readOnly}/></TabsContent>
                    <TabsContent value="capacitacion" className="mt-4"><TaskTableComponent tasks={capacitacionTasksList} form={form} fieldNamePrefix="capacitacionTasks" readOnly={readOnly}/></TabsContent>
                    <TabsContent value="evidencias" className="mt-4"><TaskTableComponent tasks={evidenciasTasksList} form={form} fieldNamePrefix="evidenciasTasks" readOnly={readOnly}/></TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    );
}

const Step3 = ({ readOnly, control }: { readOnly?: boolean, control: UseFormReturn<ActaData>['control'] }) => {
    const { getValues } = useFormContext<ActaData>();
    return (
        <div className="space-y-6">
            <Card>
                <CardHeader><CardTitle>Paso 3: Observaciones y Firmas</CardTitle></CardHeader>
                <CardContent>
                    <FormField control={control} name="observaciones" render={({ field }) => (<FormItem><FormLabel>Observaciones</FormLabel><FormControl><Textarea {...field} rows={5} placeholder="Añadir observaciones..." readOnly={readOnly} /></FormControl><FormMessage /></FormItem>)} />
                </CardContent>
            </Card>
            <Card>
                <CardHeader><CardTitle>Firmas de Conformidad</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <SignatureField
                        label="Recibí a conformidad:"
                        nameField={null}
                        ccField={null}
                        signatureFieldName="firmaRecibiFirma"
                        isReadOnly={readOnly}
                        control={control}
                        initialSignature={getValues('firmaRecibiFirma')}
                    />
                    <SignatureField
                        label="Entregué a conformidad:"
                        nameField={null}
                        ccField={null}
                        signatureFieldName="firmaEntregaFirma"
                        isReadOnly={readOnly}
                        control={control}
                        initialSignature={getValues('firmaEntregaFirma')}
                    />
                </CardContent>
            </Card>
        </div>
    );
};

export function ActaForm({ initialData, readOnly = false, onSaveDraft, onFinalize, isLoading = false, userNameForSignature, actaId }: ActaFormProps) {
  const form = useForm<ActaData>({
    resolver: zodResolver(ActaDataSchema),
    defaultValues: defaultFormValues,
    mode: 'onChange',
  });
  const { toast } = useToast();
  
  const [step, setStep] = useState(0);
  const [isSearching, setIsSearching] = useState(false);
  const [modelsByType, setModelsByType] = useState<Record<string, string[]>>({});
  const [tiposDeEquipo, setTiposDeEquipo] = useState<string[]>([]);
  
  const { watch, setValue, getValues, trigger, reset } = form;
  const { fields, append, remove, replace } = useFieldArray({
    control: form.control,
    name: "equipos",
  });
  const nombreUsuario = watch('nombreUsuario');
  
  const stepsFields: (keyof ActaData)[][] = [
      ['nombreUsuario', 'cedula', 'cargo', 'sede', 'equipos'],
      ['hardwareSoftwareTasks', 'conectividadTasks', 'capacitacionTasks', 'evidenciasTasks'],
      ['observaciones', 'firmaRecibiNombre', 'firmaEntregaNombre', 'firmaRecibiFirma', 'firmaEntregaFirma']
  ];

  const nextStep = async () => {
      const fieldsToValidate = stepsFields[step];
      const isValid = await trigger(fieldsToValidate as any, { shouldFocus: true });
      if (isValid) {
          setStep((prev) => Math.min(prev + 1, 2));
      }
  };
  const prevStep = () => setStep((prev) => Math.max(prev - 1, 0));

    const normalizeAndUnique = (arr: string[]) => {
        const cleaned = arr.map(item => item ? item.trim().toUpperCase() : '');
        return [...new Set(cleaned.filter(Boolean))].sort();
    };

    useEffect(() => {
        async function fetchModelsAndTypes() {
            if (readOnly) return;
            try {
                const equipos = await getInventarioEquipos();
                const groupedModels: Record<string, Set<string>> = {};
                const typesSet = new Set<string>();

                equipos.forEach(equipo => {
                    const processDevice = (tipo?: string, modelo?: string) => {
                        if (tipo) {
                            const normalizedTipo = tipo.trim().toUpperCase();
                            typesSet.add(normalizedTipo);
                            if (modelo) {
                                if (!groupedModels[normalizedTipo]) {
                                    groupedModels[normalizedTipo] = new Set();
                                }
                                groupedModels[normalizedTipo].add(modelo.trim().toUpperCase());
                            }
                        }
                    };
                    processDevice(equipo.tipo, equipo.modelo);
                });

                const finalModels: Record<string, string[]> = {};
                for (const tipo in groupedModels) {
                    finalModels[tipo] = Array.from(groupedModels[tipo]).sort();
                }

                setModelsByType(finalModels);
                setTiposDeEquipo(normalizeAndUnique(Array.from(typesSet)));

            } catch (error) {
                console.error("Failed to fetch inventory data:", error);
                toast({ title: "Error", description: "No se pudieron cargar los datos de inventario.", variant: "destructive" });
            }
        }
        fetchModelsAndTypes();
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
            reset(latestActa);
            replace(latestActa.equipos || []);
            toast({ title: "Acta Anterior Encontrada", description: `Se cargaron los datos del acta ${latestActa.consecutivo}.` });
        } else {
            const inventarioItem = await findInventarioByCedula(cedula);
            if (inventarioItem) {
                setValue('nombreUsuario', inventarioItem.usuarioAsignado || '', { shouldValidate: true });
                setValue('cedula', inventarioItem.cedula || '', { shouldValidate: true });
                setValue('cargo', inventarioItem.cargo || '', { shouldValidate: true });
                setValue('sede', inventarioItem.ubicacion || '', { shouldValidate: true });
                
                const equiposACargar = [
                  { tipo: inventarioItem.tipo?.toUpperCase(), modelo: inventarioItem.modelo, serial: inventarioItem.serial, placa: inventarioItem.placa },
                  ...(inventarioItem.dispositivosAdicionales || []).map(p => ({
                      tipo: p.tipo?.toUpperCase(),
                      modelo: p.modelo,
                      serial: p.serial,
                      placa: p.placa
                  }))
                ].filter(e => e.tipo && tiposDeEquipo.includes(e.tipo as any));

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
    const serial = getValues(`equipos.${index}.serial`);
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
            setValue('nombreUsuario', acta.nombreUsuario || '', { shouldValidate: true });
            setValue('cedula', acta.cedula || '', { shouldValidate: true });
            setValue('semestre', acta.semestre || '', { shouldValidate: true });
            setValue('cargo', acta.cargo || '', { shouldValidate: true });
            setValue('nivel', acta.nivel || '', { shouldValidate: true });
            setValue('sede', acta.sede || '', { shouldValidate: true });
            setValue('piso', acta.piso || '', { shouldValidate: true });
            setValue('tel', acta.tel || '', { shouldValidate: true });

            if (acta.equipos && acta.equipos.length > 0) { replace(acta.equipos); }
            if (acta.componentes) { setValue('componentes', acta.componentes, { shouldValidate: true }); }

            toast({ title: "Datos Encontrados", description: `Se cargaron los datos completos del acta ${acta.consecutivo}.` });
        } else {
            const inventarioItem = await findInventarioBySerial(serial);
            if (inventarioItem) {
                setValue('nombreUsuario', inventarioItem.usuarioAsignado || '', { shouldValidate: true });
                setValue('cedula', inventarioItem.cedula || '', { shouldValidate: true });
                setValue('cargo', inventarioItem.cargo || '', { shouldValidate: true });
                setValue('sede', inventarioItem.ubicacion || '', { shouldValidate: true });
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
    const defaultData = {
        ...defaultFormValues,
        ...initialData,
        equipos: Array.isArray(initialData?.equipos) ? initialData.equipos : [],
    };
    reset(defaultData);

    if (!readOnly && userNameForSignature) {
        setValue('firmaEntregaNombre', userNameForSignature, { shouldValidate: true });
    }
  }, [initialData, readOnly, userNameForSignature, reset, setValue]);

  if (readOnly) {
    const currentActaData = getValues() as ActaData;
    const previewData = { ...currentActaData, fechaMantenimiento: currentActaData.fechaMantenimiento ? new Date(currentActaData.fechaMantenimiento).toISOString() : null, };
    return <MantenimientoPreview acta={previewData as ActaData} />;
  }
  
  return (
    <FormProvider {...form}>
      <form className="space-y-4">
        <Progress value={(step + 1) / 3 * 100} className="w-full h-2" />

        <div className="mt-6">
          {step === 0 && <Step1 form={form} handleSearchByCedula={handleSearchByCedula} handleSearchBySerial={handleSearchBySerial} isSearching={isSearching} modelsByType={modelsByType} setModelsByType={setModelsByType} tiposDeEquipo={tiposDeEquipo} setTiposDeEquipo={setTiposDeEquipo} />}
          {step === 1 && <Step2 form={form} readOnly={readOnly} />}
          {step === 2 && <Step3 readOnly={readOnly} control={form.control} />}
        </div>
        
        <div className="flex justify-between mt-8">
            <Button type="button" variant="outline" onClick={prevStep} disabled={step === 0}>
                <ArrowLeft className="mr-2 h-4 w-4"/>
                Anterior
            </Button>
            {step < 2 && (
                <Button type="button" onClick={nextStep}>
                    Siguiente <ArrowRight className="ml-2 h-4 w-4"/>
                </Button>
            )}
            {step === 2 && !readOnly && (
                <div className="flex justify-end gap-2">
                    {onSaveDraft && (
                        <Button type="button" onClick={form.handleSubmit(data => onSaveDraft(data, 'Borrador'))} disabled={isLoading}>
                            {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Guardando...</> : <><Save className="mr-2 h-4 w-4"/>Guardar Borrador</>}
                        </Button>
                    )}
                    {onFinalize && (
                        <Button type="button" onClick={form.handleSubmit(data => onFinalize(data, 'Finalizado'))} disabled={isLoading}>
                            {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Finalizando...</> : <><FileSignature className="mr-2 h-4 w-4"/>Guardar y Finalizar</>}
                        </Button>
                    )}
                </div>
            )}
        </div>
      </form>
    </FormProvider>
  );
}

