
"use client";

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useForm, Controller, UseFormReturn, useFieldArray, useFormContext } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ActaDataSchema, type ActaData, hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, EquiposEnum, ComponentesEnum, sanitizeTaskKey } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Eye, Save, Trash2, CalendarIcon, PlusCircle, Loader2, Search, Check, Upload, Pencil, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import SignatureCanvas, { type SignatureCanvasRef } from '@/components/signature-canvas';
import { useToast } from "@/hooks/use-toast";
import Image from 'next/image';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { findLatestActaBySerial } from '@/lib/actions';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";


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
    <div className="space-y-2">
      {tasks.map((task) => {
        const taskKey = sanitizeTaskKey(task) as any;
        const aplicaPath = `${fieldNamePrefix}.${taskKey}.aplica` as const;
        const noAplicaPath = `${fieldNamePrefix}.${taskKey}.noAplica` as const;

        return (
          <div key={task} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-2 border rounded-md hover:bg-muted/50">
            <p className="flex-1 text-sm text-gray-900 mb-2 sm:mb-0">{task}</p>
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
  );
};

const SignatureFieldWithDialog = ({
  label,
  nameField,
  signatureField,
  triggerValidation,
  isReadOnly,
}: {
  label: string,
  nameField: any,
  signatureField: any,
  triggerValidation: () => void,
  isReadOnly?: boolean,
}) => {
    const signatureCanvasRef = useRef<SignatureCanvasRef>(null);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const { formState: { errors } } = useFormContext();
    
    const handleSaveSignature = () => {
        const dataUrl = signatureCanvasRef.current?.toDataURL();
        if (dataUrl) {
            signatureField.onChange(dataUrl);
            triggerValidation(); // Force validation after update
        }
        setIsDialogOpen(false);
    };

    const handleClear = () => {
        signatureField.onChange('');
        triggerValidation();
    };
    
    return (
        <div className="space-y-2">
            <FormField control={nameField.control} name={nameField.name} render={({ field }) => (
                <FormItem>
                    <FormLabel>{label}</FormLabel>
                    {isReadOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> :
                        <FormControl><Input placeholder="Nombre Completo" {...field} value={field.value || ''} /></FormControl>
                    }
                    <FormMessage />
                </FormItem>
            )} />
            
            <Label>Firma</Label>
            <div className="border rounded-md p-2 min-h-[100px] flex items-center justify-center bg-muted">
                {signatureField.value ? (
                    <div className="relative">
                        <Image src={signatureField.value} alt="Firma" width={200} height={100} className="object-contain" />
                        {!isReadOnly && <Button type="button" variant="destructive" size="icon" className="absolute -top-2 -right-2 h-6 w-6 rounded-full" onClick={handleClear}><Trash2 className="h-3 w-3" /></Button>}
                        {!isReadOnly && <Button type="button" variant="outline" size="icon" className="absolute -bottom-2 -right-2 h-6 w-6 rounded-full" onClick={() => setIsDialogOpen(true)}><Pencil className="h-3 w-3" /></Button>}
                    </div>
                ) : isReadOnly ? <p className="text-xs text-muted-foreground p-1">No hay firma.</p> : (
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(true)}>
                        Dibujar Firma
                    </Button>
                )}
            </div>
             <FormMessage>{errors[signatureField.name]?.message as React.ReactNode}</FormMessage>

            <Dialog open={!isReadOnly && isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Dibujar Firma</DialogTitle>
                        <DialogDescription>Dibuja en el recuadro de abajo.</DialogDescription>
                    </DialogHeader>
                    <div className="py-4"><SignatureCanvas ref={signatureCanvasRef} className="w-full h-[200px] bg-white rounded-md border"/></div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => signatureCanvasRef.current?.clear()}>Limpiar</Button>
                        <DialogClose asChild><Button type="button" onClick={handleSaveSignature}>Guardar Firma</Button></DialogClose>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
};

const defaultFormValues: ActaData = {
  fechaMantenimiento: new Date().toISOString(),
  nombreUsuario: '',
  cedula: '',
  semestre: '',
  cargo: '',
  nivel: '',
  sede: '',
  piso: '',
  tel: '',
  equipos: [],
  componentes: Object.fromEntries(
    ComponentesEnum.map(key => [key, true])
  ) as Record<ComponenteKey, boolean>,
  novedadEncontrada: '',
  hardwareSoftwareTasks: Object.fromEntries(
    hardwareSoftwareTasksList.map(task => [sanitizeTaskKey(task), { aplica: true, noAplica: false }])
  ),
  conectividadTasks: Object.fromEntries(
    conectividadTasksList.map(task => [sanitizeTaskKey(task), { aplica: true, noAplica: false }])
  ),
  capacitacionTasks: Object.fromEntries(
    capacitacionTasksList.map(task => [sanitizeTaskKey(task), { aplica: true, noAplica: false }])
  ),
  evidenciasTasks: Object.fromEntries(
    evidenciasTasksList.map(task => [sanitizeTaskKey(task), { aplica: true, noAplica: false }])
  ),
  observaciones: '',
  firmaRecibiNombre: '',
  firmaRecibiFirma: '',
  firmaEntregaNombre: '',
  firmaEntregaFirma: '',
  encuestaCompletada: false,
};


export function ActaForm({ initialData, readOnly = false, onSubmit, isLoading = false, userNameForSignature }: ActaFormProps) {
  const form = useForm<ActaData>({
    resolver: zodResolver(ActaDataSchema),
    defaultValues: initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues,
  });
  const { toast } = useToast();
  
  const { fields, append, remove, replace } = useFieldArray({
    control: form.control,
    name: "equipos",
  });
  const [selectedEquipo, setSelectedEquipo] = useState<typeof EquiposEnum[number] | ''>('');
  const [isSearchingSerial, setIsSearchingSerial] = useState(false);

  const { watch, setValue, getValues, trigger } = form;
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

    setIsSearchingSerial(true);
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
        setIsSearchingSerial(false);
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
    form.reset(initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues);

    if (!readOnly && userNameForSignature) {
      form.setValue('firmaEntregaNombre', userNameForSignature, { shouldValidate: true });
    }
  }, [initialData, form, readOnly, userNameForSignature]);
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6">
        <Card>
          <CardHeader>
             {readOnly ? (
                  <div className="relative -m-6 mb-0">
                    <Image src="https://i.ibb.co/DZ4D1TL/ECABEZADO.png" alt="Encabezado" width={1200} height={137} className="w-full h-auto" />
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
                  <FormItem><FormLabel>Semestre</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} /></FormControl>}<FormMessage /></FormItem>
                )} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:col-span-2">
                 <FormField control={form.control} name="nombreUsuario" render={({ field }) => (
                  <FormItem><FormLabel>Nombre del Usuario</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} /></FormControl>}<FormMessage /></FormItem>
                )} />
                 <FormField control={form.control} name="cedula" render={({ field }) => (
                  <FormItem><FormLabel>Cédula</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} /></FormControl>}<FormMessage /></FormItem>
                )} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:col-span-2">
                  <FormField control={form.control} name="cargo" render={({ field }) => (
                    <FormItem><FormLabel>Cargo</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} /></FormControl>}<FormMessage /></FormItem>
                  )} />
                   <FormField control={form.control} name="nivel" render={({ field }) => (
                    <FormItem><FormLabel>Nivel</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} /></FormControl>}<FormMessage /></FormItem>
                  )} />
              </div>
               <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:col-span-2">
                   <FormField control={form.control} name="tel" render={({ field }) => (
                    <FormItem className="lg:col-span-1"><FormLabel>Teléfono</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} /></FormControl>}<FormMessage /></FormItem>
                  )} />
                   <FormField control={form.control} name="sede" render={({ field }) => (
                    <FormItem className="lg:col-span-1"><FormLabel>Sede</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} /></FormControl>}<FormMessage /></FormItem>
                  )} />
                   <FormField control={form.control} name="piso" render={({ field }) => (
                    <FormItem className="lg:col-span-1"><FormLabel>Piso</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} /></FormControl>}<FormMessage /></FormItem>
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
                            <FormField control={form.control} name={`equipos.${index}.tipo`} render={({ field }) => (<FormItem><FormLabel>Tipo</FormLabel><Input {...field} disabled /></FormItem>)}/>
                            <FormField control={form.control} name={`equipos.${index}.modelo`} render={({ field }) => (<FormItem><FormLabel>Modelo</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} /></FormControl>}</FormItem>)}/>
                            <FormField control={form.control} name={`equipos.${index}.serial`} render={({ field: formField }) => (
                                <FormItem><FormLabel>Serial</FormLabel>
                                  {readOnly ? <p className="text-sm pt-2">{formField.value || 'N/A'}</p> : (
                                    <div className="flex items-center gap-2">
                                        <FormControl><Input {...formField} disabled={isSearchingSerial} /></FormControl>
                                        <Button type="button" variant="outline" size="icon" onClick={() => handleSearchBySerial(index)} disabled={isSearchingSerial}>{isSearchingSerial ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}</Button>
                                    </div>
                                  )}
                                </FormItem>
                            )}/>
                            <FormField control={form.control} name={`equipos.${index}.placa`} render={({ field }) => (<FormItem><FormLabel>Placa</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : <FormControl><Input {...field} /></FormControl>}</FormItem>)}/>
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
                    <FormItem><FormLabel>Novedad Encontrada</FormLabel>{readOnly ? <p className="text-sm pt-2 whitespace-pre-wrap">{field.value || 'N/A'}</p> : <FormControl><Textarea {...field} rows={3} /></FormControl>}<FormMessage /></FormItem>
                )} />
            </CardContent>
        </Card>

        <Card>
            <CardHeader><CardTitle>Checklist de Tareas de Mantenimiento</CardTitle></CardHeader>
            <CardContent>
                 <Tabs defaultValue="hardware">
                    <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 mb-4">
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
                                <FormControl><Textarea {...field} rows={4} className="flex-grow resize-none" /></FormControl>
                             }
                            <FormMessage />
                        </FormItem>
                    )} />
                </div>
                <div className="space-y-4">
                     <FormField control={form.control} name="firmaRecibiFirma" render={({ field }) => (
                        <SignatureFieldWithDialog 
                            label="Recibí a conformidad:"
                            nameField={{ control: form.control, name: 'firmaRecibiNombre' }}
                            signatureField={field}
                            triggerValidation={() => trigger('firmaRecibiFirma')}
                            isReadOnly={readOnly}
                        />
                    )}/>
                     <FormField control={form.control} name="firmaEntregaFirma" render={({ field }) => (
                        <SignatureFieldWithDialog 
                            label="Entregué a conformidad:"
                            nameField={{ control: form.control, name: 'firmaEntregaNombre' }}
                            signatureField={field}
                            triggerValidation={() => trigger('firmaEntregaFirma')}
                            isReadOnly={readOnly}
                        />
                    )}/>
                </div>
            </CardContent>
             {readOnly && (
                <CardFooter className="mt-4">
                     <Image src="https://i.ibb.co/QvCJdFVB/Presentaci-n1we.png" alt="Pie de página" layout="responsive" width={1200} height={60} className="w-full object-contain" />
                </CardFooter>
            )}
        </Card>

        {!readOnly && (
          <div className="flex justify-end mt-6 print-hide">
              <div className="fixed bottom-0 right-0 p-4 bg-background/80 backdrop-blur-sm border-t border-l rounded-tl-lg shadow-lg z-50 flex items-center gap-2">
                   <Button type="button" variant="outline" size="lg" onClick={() => router.back()}>
                      <X className="mr-2 h-4 w-4" /> Cancelar
                  </Button>
                  <Button type="submit" disabled={isLoading || !form.formState.isValid} size="lg">
                      {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Guardando...</> : <><Save className="mr-2 h-4 w-4" /> Guardar Acta</>}
                  </Button>
              </div>
          </div>
        )}
      </form>
    </Form>
  );
}
