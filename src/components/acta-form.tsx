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
import { findLatestActaBySerial, findInventarioByCedula } from '@/app/actions';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SignatureField } from './signature-field';
import { MantenimientoPreview } from './acta/mantenimiento-preview';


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
```

### 4. Page to Create a New Act (`src/app/crear-acta/page.tsx`)

This page renders the `<ActaForm>` component for creating a new maintenance act from scratch or by searching for existing equipment.

```typescript
"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { ActaForm } from '@/components/acta-form';
import { type ActaData, hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, ComponentesEnum, sanitizeTaskKey, EquiposEnum } from '@/lib/schema';
import { saveActa, findInventarioByCedula } from '@/app/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter, useSearchParams } from 'next/navigation';
import { auth } from '@/lib/firebase';
import type { User } from 'firebase/auth';
import CreateActaLoading from './loading';
import type { InventarioEquipoData } from '@/lib/schema';

function CreateActaPageContent() {
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [isLoading, setIsLoading] = useState(false);
  const [isDataLoading, setIsDataLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [initialData, setInitialData] = useState<Partial<ActaData> | null>(null);

  useEffect(() => {
    const cedulaParam = searchParams.get('cedula');

    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      setCurrentUser(user);

      let dataForForm: Partial<ActaData> = {};

      if (cedulaParam) {
        dataForForm.cedula = cedulaParam;
        
        const mainInventoryItem = await findInventarioByCedula(cedulaParam);
        
        if (mainInventoryItem) {
            toast({
                title: "Equipo Encontrado en Inventario",
                description: `Cargando datos para el equipo de ${mainInventoryItem.usuarioAsignado}.`,
            });
            
             const allEquipos = [{
                tipo: (mainInventoryItem.tipo?.toUpperCase() || ''),
                modelo: mainInventoryItem.modelo || '',
                serial: mainInventoryItem.serial || '',
                placa: mainInventoryItem.placa || '',
            }];

            if (mainInventoryItem.dispositivosAdicionales && mainInventoryItem.dispositivosAdicionales.length > 0) {
                mainInventoryItem.dispositivosAdicionales.forEach(p => {
                    allEquipos.push({
                        tipo: p.tipo?.toUpperCase() || '',
                        modelo: p.modelo || '',
                        serial: p.serial || '',
                        placa: p.placa || '',
                    });
                });
            }

            const prefilledHardwareTasks = Object.fromEntries(hardwareSoftwareTasksList.map(task => [sanitizeTaskKey(task), { aplica: true, noAplica: false }]));
            const prefilledConectividadTasks = Object.fromEntries(conectividadTasksList.map(task => [sanitizeTaskKey(task), { aplica: true, noAplica: false }]));
            const prefilledCapacitacionTasks = Object.fromEntries(capacitacionTasksList.map(task => [sanitizeTaskKey(task), { aplica: true, noAplica: false }]));
            const prefilledEvidenciasTasks = Object.fromEntries(evidenciasTasksList.map(task => [sanitizeTaskKey(task), { aplica: true, noAplica: false }]));
            const prefilledComponentes = Object.fromEntries(ComponentesEnum.map(comp => [comp, true]));


            dataForForm = {
                ...dataForForm,
                nombreUsuario: mainInventoryItem.usuarioAsignado,
                cargo: mainInventoryItem.cargo,
                sede: mainInventoryItem.ubicacion,
                regional: mainInventoryItem.regional,
                tel: user?.phoneNumber || '',
                equipos: allEquipos as any,
                componentes: prefilledComponentes,
                hardwareSoftwareTasks: prefilledHardwareTasks,
                conectividadTasks: prefilledConectividadTasks,
                capacitacionTasks: prefilledCapacitacionTasks,
                evidenciasTasks: prefilledEvidenciasTasks,
                firmaRecibiNombre: mainInventoryItem.usuarioAsignado,
                firmaEntregaNombre: user?.displayName || '',
            };
        } else {
             toast({
                title: "Equipo no encontrado",
                description: "No se encontró un equipo principal para esta cédula en el inventario. Cargando formulario vacío.",
                variant: "default"
            });
        }
      }
      
      setInitialData(dataForForm);
      setIsDataLoading(false);
    });

    return () => unsubscribe();
  }, [searchParams, toast]);

  const handleSubmit = async (data: ActaData) => {
    if (!auth.currentUser) {
      toast({
        title: "Error de Autenticación",
        description: "No estás autenticado o tu sesión ha expirado.",
        variant: "destructive",
      });
      return;
    }
    
    setIsLoading(true);
    const result = await saveActa(data);
    setIsLoading(false);

    if (result.id) {
      toast({
        title: "Acta Guardada",
        description: `El acta ha sido guardada con consecutivo: ${result.consecutivoPlaceholder || 'N/A'}`,
      });
      router.push(`/actas/${result.id}`);
    } else {
      toast({
        title: "Error al Guardar",
        description: result.error || "No se pudo guardar el acta.",
        variant: "destructive",
      });
      if (result.issues) { console.error("Validation Issues:", result.issues); }
      if (result.error) { console.error("Detailed error from saveActa:", result.error); }
    }
  };

  if (isDataLoading) {
    return <CreateActaLoading />;
  }

  return (
    <div className="space-y-6">
      <header className="bg-[#003366] text-white p-4 rounded-lg shadow-md -mt-4">
        <h1 className="text-2xl font-bold">Nueva Acta de Mantenimiento</h1>
        <p className="text-sm text-gray-300">Dirección Tecnología de la Información</p>
      </header>
      <ActaForm 
        onSubmit={handleSubmit} 
        isLoading={isLoading} 
        userNameForSignature={currentUser?.displayName || ''} 
        initialData={initialData || undefined}
      />
    </div>
  );
}

export default function CreateActaPage() {
  return (
    <Suspense fallback={<CreateActaLoading />}>
      <CreateActaPageContent />
    </Suspense>
  );
}
```

### 5. Other Related Files

*   **`src/app/actas/historial/page.tsx`**: Displays a filterable list of all created maintenance acts.
*   **`src/app/actas/[id]/page.tsx`**: Shows the detailed, read-only view of a specific act.
*   **`src/app/actas/[id]/edit/page.tsx`**: A special page that loads data from an existing act to pre-fill a new form, allowing for quick creation of a new record based on a previous one.
*   **`src/app/inventario/page.tsx`**: Contains the "Cronograma de Mantenimiento" (Maintenance Schedule) tab, which is populated by the server action `scheduleNextMaintenance` after an act is created.

This set of files provides the full functionality for the maintenance module. Let me know if you'd like a deep dive into any other specific file