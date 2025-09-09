
"use client";

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useForm, Controller, UseFormReturn, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ActaDataSchema, type ActaData, hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, EquiposEnum, ComponentesEnum, sanitizeTaskKey } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Eye, Save, Trash2, CalendarIcon, PlusCircle, Loader2, Search, Check, Upload, Pencil } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from "@/hooks/use-toast";
import Image from 'next/image';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { findLatestActaBySerial } from '@/app/actions';
import type { SignatureCanvasRef } from '@/components/signature-canvas';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import SignatureCanvas from '@/components/signature-canvas';

interface ActaFormProps {
  initialData?: Partial<ActaData>;
  onSubmit?: (data: ActaData) => Promise<void>;
  isLoading?: boolean;
  userNameForSignature?: string;
}

const TaskTableComponent = ({ 
  tasks, 
  form,
  fieldNamePrefix,
}: { 
  tasks: string[], 
  form: UseFormReturn<ActaData>, 
  fieldNamePrefix: keyof ActaData,
}) => {
  return (
    <div className="overflow-x-auto border rounded-lg">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Descripción</th>
            <th scope="col" className="px-4 py-2 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Aplica</th>
            <th scope="col" className="px-4 py-2 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">No Aplica</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {tasks.map((task) => {
            const taskKey = sanitizeTaskKey(task) as any;
            const aplicaPath = `${fieldNamePrefix}.${taskKey}.aplica` as const;
            const noAplicaPath = `${fieldNamePrefix}.${taskKey}.noAplica` as const;

            return (
              <tr key={task}>
                <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">{task}</td>
                <td className="px-4 py-2 text-center">
                  <FormField
                    control={form.control}
                    name={aplicaPath}
                    render={({ field }) => (
                      <FormItem className="flex items-center justify-center">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={(checked) => {
                              field.onChange(checked);
                              if (checked) {
                                form.setValue(noAplicaPath, false);
                              }
                            }}
                            aria-label={`Aplica ${task}`}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </td>
                <td className="px-4 py-2 text-center">
                  <FormField
                    control={form.control}
                    name={noAplicaPath}
                    render={({ field }) => (
                      <FormItem className="flex items-center justify-center">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={(checked) => {
                              field.onChange(checked);
                              if (checked) {
                                form.setValue(aplicaPath, false);
                              }
                            }}
                            aria-label={`No aplica ${task}`}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};


const SignatureFieldWithDialog = ({
  label,
  nameField,
  signatureField,
}: {
  label: string,
  nameField: any,
  signatureField: any,
}) => {
    const signatureCanvasRef = useRef<SignatureCanvasRef>(null);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    
    const handleSaveSignature = () => {
        const dataUrl = signatureCanvasRef.current?.toDataURL();
        if (dataUrl) {
            signatureField.onChange(dataUrl);
        }
        setIsDialogOpen(false);
    };

    const handleClear = () => {
        signatureField.onChange('');
    };
    
    return (
        <div className="space-y-2">
            <FormField control={nameField.control} name={nameField.name} render={({ field }) => (
                <FormItem>
                    <FormLabel>{label}</FormLabel>
                    <FormControl><Input placeholder="Nombre Completo" {...field} /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            
            <Label>Firma</Label>
            <div className="border rounded-md p-2 min-h-[100px] flex items-center justify-center bg-muted">
                {signatureField.value ? (
                    <div className="relative">
                        <Image src={signatureField.value} alt="Firma" width={200} height={100} className="object-contain" />
                        <Button type="button" variant="destructive" size="icon" className="absolute -top-2 -right-2 h-6 w-6 rounded-full" onClick={handleClear}><Trash2 className="h-3 w-3" /></Button>
                         <Button type="button" variant="outline" size="icon" className="absolute -bottom-2 -right-2 h-6 w-6 rounded-full" onClick={() => setIsDialogOpen(true)}><Pencil className="h-3 w-3" /></Button>
                    </div>
                ) : (
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(true)}>
                        Dibujar Firma
                    </Button>
                )}
            </div>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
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

const defaultFormValues = ActaDataSchema.parse({});

export function ActaForm({ initialData, onSubmit, isLoading = false, userNameForSignature }: ActaFormProps) {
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

  const { watch, setValue, getValues } = form;
  const nombreUsuario = watch('nombreUsuario');

  useEffect(() => {
    setValue('firmaRecibiNombre', nombreUsuario || '', { shouldValidate: true });
    if (userNameForSignature) {
      setValue('firmaEntregaNombre', userNameForSignature, { shouldValidate: true });
    }
  }, [nombreUsuario, userNameForSignature, setValue]);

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

    if (userNameForSignature) {
      form.setValue('firmaEntregaNombre', userNameForSignature, { shouldValidate: true });
    }
  }, [initialData, form, userNameForSignature]);
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Información del Usuario</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <FormField
              control={form.control}
              name="fechaMantenimiento"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Fecha Mant.</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value ? (
                            format(new Date(field.value), "PPP", { locale: es })
                          ) : (
                            <span>Seleccionar</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={field.value ? new Date(field.value) : undefined}
                        onSelect={field.onChange}
                        initialFocus
                        locale={es}
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="semestre"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Semestre</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="sm:col-span-2">
              <FormField
                control={form.control}
                name="nombreUsuario"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre del Usuario</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="cedula"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cédula</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="cargo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cargo</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="nivel"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nivel</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="tel"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Teléfono</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="sede"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Sede</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="piso"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Piso</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle>Información de Equipos</CardTitle>
                <CardDescription>Agregue todos los equipos y dispositivos asociados a este mantenimiento.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                    <Select onValueChange={(value: typeof EquiposEnum[number]) => setSelectedEquipo(value)} value={selectedEquipo}>
                        <SelectTrigger className="w-full sm:w-[280px]"><SelectValue placeholder="Seleccione un tipo de equipo para agregar" /></SelectTrigger>
                        <SelectContent><SelectGroup><SelectLabel>Tipos de Equipo</SelectLabel>{EquiposEnum.map(equipo => (<SelectItem key={equipo} value={equipo}>{equipo.replace(/_/g, ' ')}</SelectItem>))}</SelectGroup></SelectContent>
                    </Select>
                    <Button type="button" onClick={() => { if (selectedEquipo) { append({ tipo: selectedEquipo, modelo: '', serial: '', placa: '' }); } }} disabled={!selectedEquipo}><PlusCircle className="mr-2 h-4 w-4" /> Agregar</Button>
                </div>
                {fields.map((field, index) => (
                    <div key={field.id} className="border p-4 rounded-lg bg-muted/50 relative">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <FormField control={form.control} name={`equipos.${index}.tipo`} render={({ field }) => (<FormItem><FormLabel>Tipo</FormLabel><Input {...field} disabled /></FormItem>)}/>
                            <FormField control={form.control} name={`equipos.${index}.modelo`} render={({ field }) => (<FormItem><FormLabel>Modelo</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)}/>
                            <FormField control={form.control} name={`equipos.${index}.serial`} render={({ field: formField }) => (
                                <FormItem><FormLabel>Serial</FormLabel>
                                    <div className="flex items-center gap-2">
                                        <FormControl><Input {...formField} disabled={isSearchingSerial} /></FormControl>
                                        <Button type="button" variant="outline" size="icon" onClick={() => handleSearchBySerial(index)} disabled={isSearchingSerial}>{isSearchingSerial ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}</Button>
                                    </div>
                                </FormItem>
                            )}/>
                            <FormField control={form.control} name={`equipos.${index}.placa`} render={({ field }) => (<FormItem><FormLabel>Placa</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)}/>
                        </div>
                        <Button type="button" variant="ghost" size="icon" className="absolute top-2 right-2 h-7 w-7 text-destructive" onClick={() => remove(index)}><Trash2 className="h-4 w-4" /></Button>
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
                                <FormItem className="flex items-center gap-2"><FormControl><Checkbox checked={!!field.value} onCheckedChange={field.onChange}/></FormControl><FormLabel className="font-normal">{comp}</FormLabel></FormItem>
                            )}/>
                        ))}
                    </div>
                </div>
                 <FormField control={form.control} name="novedadEncontrada" render={({ field }) => (
                    <FormItem><FormLabel>Novedad Encontrada</FormLabel><FormControl><Textarea {...field} rows={3} /></FormControl><FormMessage /></FormItem>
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
                    <TabsContent value="hardware"><TaskTableComponent tasks={hardwareSoftwareTasksList} form={form} fieldNamePrefix="hardwareSoftwareTasks" /></TabsContent>
                    <TabsContent value="conectividad"><TaskTableComponent tasks={conectividadTasksList} form={form} fieldNamePrefix="conectividadTasks" /></TabsContent>
                    <TabsContent value="capacitacion"><TaskTableComponent tasks={capacitacionTasksList} form={form} fieldNamePrefix="capacitacionTasks" /></TabsContent>
                    <TabsContent value="evidencias"><TaskTableComponent tasks={evidenciasTasksList} form={form} fieldNamePrefix="evidenciasTasks" /></TabsContent>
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
                            <FormControl>
                                <Textarea {...field} rows={4} className="flex-grow resize-none" />
                            </FormControl>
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
                        />
                    )}/>
                     <FormField control={form.control} name="firmaEntregaFirma" render={({ field }) => (
                        <SignatureFieldWithDialog 
                            label="Entregué a conformidad:"
                            nameField={{ control: form.control, name: 'firmaEntregaNombre' }}
                            signatureField={field}
                        />
                    )}/>
                </div>
            </CardContent>
        </Card>

        <div className="flex justify-end mt-6 print-hide">
            <div className="fixed bottom-0 right-0 p-4 bg-background/80 backdrop-blur-sm border-t border-l rounded-tl-lg shadow-lg z-50">
                <Button type="submit" disabled={isLoading} size="lg">
                    {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Guardando...</> : <><Save className="mr-2 h-4 w-4" /> Guardar Acta</>}
                </Button>
            </div>
        </div>
      </form>
    </Form>
  );
}
