
"use client";

import React, { useRef, useState, useEffect, useCallback } from 'react';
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
import { Eye, Save, Trash2, CalendarIcon, PlusCircle, Loader2, Search, Check, X, Pencil } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from "@/hooks/use-toast";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { findLatestActaBySerial, findInventarioByCedula } from '@/lib/actions';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SignatureField } from './signature-field';


interface ActaFormProps {
  initialData?: Partial<ActaData>;
  readOnly?: boolean;
  onSubmit?: (data: ActaData) => Promise<void>;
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

export function ActaForm({ initialData, readOnly = false, onSubmit, isLoading = false, userNameForSignature }: ActaFormProps) {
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

  const { watch, setValue, getValues } = form;
  const nombreUsuario = watch('nombreUsuario');
  const router = useRouter();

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

            toast({ title: "Datos Encontrados", description: `Se cargaron los datos del inventario para ${inventarioItem.usuarioAsignado}.` });
        } else {
            toast({ title: "No se encontraron datos", description: "No se encontró ningún equipo principal en el inventario con esa cédula.", variant: "default" });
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
            toast({ title: "No se encontraron datos", description: "No se encontró ningún acta anterior con ese número de serial.", variant: "default" });
        }
    } catch (error) {
        console.error("Error searching by serial:", error);
        toast({ title: "Error de Búsqueda", description: "Ocurrió un error al buscar el serial.", variant: "destructive" });
    } finally {
        setIsSearching(false);
    }
  };

  const handleFormSubmit = async (formDataFromHook: ActaData) => {
    if (onSubmit) { 
      await onSubmit(formDataFromHook);
    } else {
      console.warn("ActaForm: onSubmit prop was not provided.");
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
  
  // Readonly View
  if (readOnly) {
    const data = initialData || {};
    const equipos = Array.isArray(data.equipos) ? data.equipos : [];
    return (
        <FormProvider {...form}>
            <Card className="border-0 shadow-none">
                <CardHeader className="bg-blue-800 text-white rounded-t-lg p-4">
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle className="text-2xl">{data.nombreUsuario || 'N/A'}</CardTitle>
                            <CardDescription className="text-blue-200">C.C: {data.cedula || 'N/A'}</CardDescription>
                        </div>
                        <div className="text-right">
                            <p className="text-lg font-bold">{data.consecutivo}</p>
                            <p className="text-xs text-blue-200">{data.fechaMantenimiento ? format(new Date(data.fechaMantenimiento), "PPP", { locale: es }) : 'N/A'}</p>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-4 space-y-4">
                    {/* Datos del Usuario y Ubicación */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm border-b pb-4">
                        <div><p className="font-semibold text-gray-500">Cargo</p><p>{data.cargo || 'N/A'}</p></div>
                        <div><p className="font-semibold text-gray-500">Nivel</p><p>{data.nivel || 'N/A'}</p></div>
                        <div><p className="font-semibold text-gray-500">Sede</p><p>{data.sede || 'N/A'}</p></div>
                        <div><p className="font-semibold text-gray-500">Piso</p><p>{data.piso || 'N/A'}</p></div>
                    </div>
                    
                    {/* Información de Equipos y Componentes */}
                    <div>
                        <h3 className="text-lg font-semibold border-b pb-2 mb-4">Información de Equipos y Componentes</h3>
                        <div className="space-y-2">
                            {equipos.map((equipo, index) => (
                                <div key={index} className="p-2 border rounded-md text-xs">
                                    <p className="font-bold">{equipo.tipo}</p>
                                    <p><span className="text-muted-foreground">Modelo:</span> {equipo.modelo || 'N/A'}, <span className="text-muted-foreground">Serial:</span> {equipo.serial || 'N/A'}, <span className="text-muted-foreground">Placa:</span> {equipo.placa || 'N/A'}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Checklist */}
                    <div>
                        <h3 className="text-lg font-semibold border-b pb-2 mb-4">Checklist de Tareas</h3>
                        <Tabs defaultValue="hardware" className="w-full">
                            <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 h-auto">
                                <TabsTrigger value="hardware">Hardware/Software</TabsTrigger>
                                <TabsTrigger value="conectividad">Conectividad</TabsTrigger>
                                <TabsTrigger value="capacitacion">Capacitación</TabsTrigger>
                                <TabsTrigger value="evidencias">Evidencias</TabsTrigger>
                            </TabsList>
                            <TabsContent value="hardware"><TaskTableComponent tasks={hardwareSoftwareTasksList} form={form} fieldNamePrefix="hardwareSoftwareTasks" readOnly={true}/></TabsContent>
                            <TabsContent value="conectividad"><TaskTableComponent tasks={conectividadTasksList} form={form} fieldNamePrefix="conectividadTasks" readOnly={true}/></TabsContent>
                            <TabsContent value="capacitacion"><TaskTableComponent tasks={capacitacionTasksList} form={form} fieldNamePrefix="capacitacionTasks" readOnly={true}/></TabsContent>
                            <TabsContent value="evidencias"><TaskTableComponent tasks={evidenciasTasksList} form={form} fieldNamePrefix="evidenciasTasks" readOnly={true}/></TabsContent>
                        </Tabs>
                    </div>
                    {/* Firmas y Observaciones */}
                    <div>
                        <h3 className="text-lg font-semibold border-b pb-2 mb-4">Observaciones y Firmas</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-4">
                                <p className="text-sm"><span className="font-semibold text-gray-500">Observaciones:</span><br/>{data.observaciones || 'Sin observaciones.'}</p>
                                <p className="text-sm"><span className="font-semibold text-gray-500">Novedad Encontrada:</span><br/>{data.novedadEncontrada || 'Sin novedades.'}</p>
                            </div>
                            <div className="space-y-4">
                                <SignatureField label="Recibí a conformidad:" nameField={null} signatureField={null} setSignatureValue={()=>{}} isReadOnly={true} initialSignature={data?.firmaRecibiFirma} />
                                <SignatureField label="Entregué a conformidad:" nameField={null} signatureField={null} setSignatureValue={()=>{}} isReadOnly={true} initialSignature={data?.firmaEntregaFirma} />
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </FormProvider>
    );
  }

  
  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6">
        <Card>
          <CardHeader>
             {readOnly ? (
                  <div className="relative -m-6 mb-0">
                    <img src="https://i.ibb.co/DZ4D1TL/ECABEZADO.png" alt="Encabezado" className="w-full h-auto" />
                    <p className="text-center font-bold text-xs bg-gray-100 border-y border-gray-300 py-1">
                        FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS
                    </p>
                  </div>
                ) : (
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
                    <FormItem className="lg:col-span-1"><FormLabel>Sede</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}<FormMessage /></FormItem>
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
                {fields.map((field, index) => (
                    <div key={field.id} className="border p-4 rounded-lg bg-muted/50 relative">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <FormField control={form.control} name={`equipos.${index}.tipo`} render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Tipo</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value} disabled={readOnly}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Seleccionar tipo..." />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {EquiposEnum.map(tipo => (
                                                <SelectItem key={tipo} value={tipo}>{tipo.replace(/_/g, ' ')}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}/>
                            <FormField control={form.control} name={`equipos.${index}.modelo`} render={({ field }) => (<FormItem><FormLabel>Modelo</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}</FormItem>)}/>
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
                ))}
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
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex flex-col">
                    <FormField control={form.control} name="observaciones" render={({ field }) => (
                        <FormItem className="flex-grow flex flex-col">
                            <FormLabel>Observaciones adicionales</FormLabel>
                             {readOnly ? <p className="text-sm pt-2 whitespace-pre-wrap flex-grow">{field.value || 'N/A'}</p> :
                                <FormControl><Textarea {...field} rows={4} className="flex-grow resize-none" value={field.value || ''} /></FormControl>
                             }
                            <FormMessage />
                        </FormItem>
                    )} />
                </div>
                <div className="space-y-4">
                     <SignatureField
                        label="Recibí a conformidad:"
                        nameField={form.register('firmaRecibiNombre')}
                        ccField={null}
                        signatureField={form.control.getFieldState('firmaRecibiFirma')}
                        setSignatureValue={(value) => form.setValue('firmaRecibiFirma', value)}
                        isReadOnly={readOnly}
                        initialSignature={initialData?.firmaRecibiFirma}
                    />
                    <SignatureField
                        label="Entregué a conformidad:"
                        nameField={form.register('firmaEntregaNombre')}
                        ccField={null}
                        signatureField={form.control.getFieldState('firmaEntregaFirma')}
                        setSignatureValue={(value) => form.setValue('firmaEntregaFirma', value)}
                        isReadOnly={readOnly}
                        initialSignature={initialData?.firmaEntregaFirma}
                    />
                </div>
            </CardContent>
             {readOnly && (
                <CardFooter className="mt-4">
                     <img src="https://i.ibb.co/QvCJdFVB/Presentaci-n1we.png" alt="Pie de página" className="w-full h-auto object-contain" />
                </CardFooter>
            )}
        </Card>

        {!readOnly && (
          <div className="flex justify-end mt-6 print-hide">
              <div className="fixed bottom-0 right-0 p-4 bg-background/80 backdrop-blur-sm border-t border-l rounded-tl-lg shadow-lg z-50 flex items-center gap-2">
                   <Button type="button" variant="outline" size="lg" onClick={() => form.reset(defaultFormValues)}>
                      <X className="mr-2 h-4 w-4" /> Cancelar
                  </Button>
                  <Button type="submit" disabled={isLoading} size="lg">
                      {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Guardando...</> : <><Save className="mr-2 h-4 w-4" /> Guardar Acta</>}
                  </Button>
              </div>
          </div>
        )}
      </form>
    </FormProvider>
  );
}

    