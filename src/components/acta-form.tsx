
"use client";

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useForm, Controller, UseFormReturn, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ActaDataSchema, type ActaData, hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, EquiposEnum, ComponentesEnum, sanitizeTaskKey } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Eye, Save, Trash2, CalendarIcon, PlusCircle, Loader2, Search, Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import SignatureCanvas, { type SignatureCanvasRef } from '@/components/sign-ease/signature-canvas';
import { useToast } from "@/hooks/use-toast";
import Image from 'next/image';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { findLatestActaBySerial } from '@/app/actions';


interface ActaFormProps {
  initialData?: Partial<ActaData>;
  readOnly?: boolean;
  onSubmit?: (data: ActaData) => Promise<void>;
  isLoading?: boolean;
  userNameForSignature?: string;
}

const TaskTableComponent = ({ 
  title, 
  tasks, 
  form,
  fieldNamePrefix,
  readOnly 
}: { 
  title: string, 
  tasks: string[], 
  form: UseFormReturn<ActaData>, 
  fieldNamePrefix: keyof ActaData,
  readOnly?: boolean
}) => {
  return (
    <section className={cn("border p-3 md:p-4 rounded-md shadow-sm prevent-split", readOnly ? 'bg-transparent' : 'bg-white')}>
      {title && <h2 className={cn("text-center font-semibold p-1.5 mb-2 rounded-sm text-sm", readOnly ? 'bg-transparent text-black' : 'bg-gray-200')}>{title}</h2>}
      <div className="overflow-x-auto">
        <Table className="min-w-full">
          <TableHeader>
            <TableRow className={cn("[&_th]:p-1 [&_th]:h-8", readOnly ? 'bg-transparent' : 'bg-gray-100')}>
              <TableHead className="border text-xs">Descripción</TableHead>
              <TableHead className="w-[70px] border text-center text-xs">APLICA</TableHead>
              <TableHead className="w-[70px] border text-center text-xs">NO APLICA</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tasks.map((task) => {
              const taskKey = sanitizeTaskKey(task) as any;
              return (
                <TableRow key={task} className="[&_td]:p-1 [&_td]:h-9">
                  <TableCell className="font-medium border text-xs">{task}</TableCell>
                  <TableCell className="border text-center">
                    <FormField
                      control={form.control}
                      name={`${fieldNamePrefix}.${taskKey}.aplica` as any}
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-center space-x-0">
                          {readOnly ? (
                            field.value && <Check className="h-4 w-4 text-primary" />
                          ) : (
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                aria-label={`Aplica ${task}`}
                              />
                            </FormControl>
                          )}
                        </FormItem>
                      )}
                    />
                  </TableCell>
                  <TableCell className="border text-center">
                    <FormField
                      control={form.control}
                      name={`${fieldNamePrefix}.${taskKey}.noAplica` as any}
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-center space-x-0">
                           {readOnly ? (
                            field.value && <Check className="h-4 w-4 text-primary" />
                          ) : (
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                aria-label={`No aplica ${task}`}
                              />
                            </FormControl>
                          )}
                        </FormItem>
                      )}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </section>
  );
};

// Generate a fully defaulted object once
const defaultFormValues = ActaDataSchema.parse({});

export function ActaForm({ initialData, readOnly = false, onSubmit, isLoading = false, userNameForSignature }: ActaFormProps) {
  const form = useForm<ActaData>({
    resolver: zodResolver(ActaDataSchema),
    defaultValues: initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues,
  });
  const router = useRouter();
  const { toast } = useToast();

  const recibiSignatureCanvasRef = useRef<SignatureCanvasRef>(null);
  const entregaSignatureCanvasRef = useRef<SignatureCanvasRef>(null);
  
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "equipos",
  });
  const [selectedEquipo, setSelectedEquipo] = useState<typeof EquiposEnum[number] | ''>('');
  const [isSearchingSerial, setIsSearchingSerial] = useState(false);

  const { watch, setValue } = form;
  const nombreUsuario = watch('nombreUsuario');

  useEffect(() => {
    if (!readOnly) {
      setValue('firmaRecibiNombre', nombreUsuario || '', { shouldValidate: true });
    }
  }, [nombreUsuario, setValue, readOnly]);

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

            const equipoData = acta.equipos?.find(e => e.serial?.trim().toLowerCase() === serial.trim().toLowerCase());
            
            form.setValue(`equipos.${index}.modelo`, equipoData?.modelo || '', { shouldValidate: true });
            form.setValue(`equipos.${index}.placa`, equipoData?.placa || '', { shouldValidate: true });


            toast({
                title: "Datos Encontrados",
                description: `Se cargaron los datos del acta ${acta.consecutivo} para el usuario ${acta.nombreUsuario}.`,
            });
        } else {
            toast({
                title: "No se encontraron datos",
                description: "No se encontró ningún acta anterior con ese número de serial.",
                variant: "default",
            });
        }
    } catch (error) {
        console.error("Error searching by serial:", error);
        toast({
            title: "Error de Búsqueda",
            description: "Ocurrió un error al buscar el serial.",
            variant: "destructive",
        });
    } finally {
        setIsSearchingSerial(false);
    }
  };

  const handleFormSubmit = async (formDataFromHook: ActaData) => {
    const fullFormData = { ...formDataFromHook };

    if (!readOnly) {
      const recibiSignatureDataUrl = recibiSignatureCanvasRef.current?.toDataURL();
      fullFormData.firmaRecibiFirma = recibiSignatureDataUrl || initialData?.firmaRecibiFirma || '';

      const entregaSignatureDataUrl = entregaSignatureCanvasRef.current?.toDataURL();
      fullFormData.firmaEntregaFirma = entregaSignatureDataUrl || initialData?.firmaEntregaFirma || '';
    }
    
    if (onSubmit) { 
      await onSubmit(fullFormData);
    } else if (readOnly) {
      // console.log("ActaForm: In readOnly mode, onSubmit prop was not provided. No action taken as expected.");
    } else {
      console.warn("ActaForm: onSubmit prop was not provided, and form is not in readOnly mode. Form submission will do nothing.");
    }
  };

  const autoGrowTextarea = (element: HTMLTextAreaElement | null) => {
    if (element) {
      element.style.height = 'auto'; 
      element.style.height = `${element.scrollHeight}px`;
    }
  };

  useEffect(() => {
    form.reset(initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues);

    if (!readOnly && userNameForSignature) {
      form.setValue('firmaEntregaNombre', userNameForSignature, { shouldValidate: true });
    }

    const timer = setTimeout(() => {
        const novedadTextarea = document.getElementById('novedadEncontradaTextarea') as HTMLTextAreaElement;
        autoGrowTextarea(novedadTextarea);
      
        const observacionesTextarea = document.getElementById('observacionesTextarea') as HTMLTextAreaElement;
        autoGrowTextarea(observacionesTextarea);
    }, 0); 

    return () => clearTimeout(timer);

  }, [initialData, form, readOnly, userNameForSignature]);

  const handleRecibiClear = () => {
    recibiSignatureCanvasRef.current?.clear();
  };

  const handleEntregaClear = () => {
    entregaSignatureCanvasRef.current?.clear();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleFormSubmit)}>
        <div className="min-h-screen bg-gray-50 p-2 sm:p-4 md:p-8 flex justify-center">
          <Card
            id="acta-form-card"
            className="w-full max-w-5xl shadow-2xl rounded-lg"
            style={readOnly ? {
              backgroundImage: `url('https://i.ibb.co/nNdyhTGF/Imagen1.png')`,
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
              backgroundSize: 'contain',
              backgroundColor: 'white',
            } : {}}
          >
            <CardHeader id="acta-form-header" className="p-0 rounded-t-lg border-b">
              <div className="w-full">
                <Image 
                  src="https://i.ibb.co/JWCVcrS8/ECABEZADO.png" 
                  alt="Encabezado Acta de Mantenimiento" 
                  width={1200}
                  height={150}
                  className="w-full h-auto object-contain rounded-t-lg"
                  priority
                />
              </div>
              {readOnly && initialData?.consecutivo && (
                <div className="text-center py-2 bg-gray-50">
                  <span className="text-lg font-bold text-blue-700">
                    Consecutivo N°: {initialData.consecutivo}
                  </span>
                </div>
              )}
            </CardHeader>
            <CardContent className="p-3 md:p-6 space-y-3">
              <section className={cn("border p-3 md:p-4 rounded-md shadow-sm", readOnly ? "bg-transparent" : "bg-white")}>
                <div className="grid grid-cols-1 md:grid-cols-7 gap-x-4 gap-y-0.5 items-center">
                  <FormField
                    control={form.control}
                    name="fechaMantenimiento"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2 flex items-center gap-2 space-y-0">
                        <FormLabel className="font-semibold text-sm shrink-0">FECHA</FormLabel>
                        <div className="w-full space-y-1">
                          {readOnly ? (
                             <p className="h-7 text-xs flex items-center p-2 bg-gray-50 border rounded-md w-full">
                              {field.value ? format(new Date(field.value), "dd 'de' MMMM 'de' yyyy", { locale: es }) : 'N/A'}
                            </p>
                          ) : (
                            <Popover>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    variant={"outline"}
                                    className={cn(
                                      "w-full pl-3 text-left font-normal h-7 text-xs bg-gray-50 border",
                                      !field.value && "text-muted-foreground"
                                    )}
                                  >
                                    {field.value ? (
                                      format(new Date(field.value), "dd 'de' MMMM 'de' yyyy", { locale: es })
                                    ) : (
                                      <span>Seleccione una fecha</span>
                                    )}
                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                  mode="single"
                                  selected={field.value ? new Date(field.value) : undefined}
                                  onSelect={field.onChange}
                                  initialFocus
                                  locale={es}
                                />
                              </PopoverContent>
                            </Popover>
                          )}
                          <FormMessage />
                        </div>
                      </FormItem>
                    )}
                  />
                  <FormField control={form.control} name="nombreUsuario" render={({ field }) => (
                    <FormItem className="md:col-span-3 flex items-center gap-2 space-y-0">
                       <FormLabel className="text-xs text-gray-600 shrink-0">Nombre de Usuario:</FormLabel>
                       <div className="w-full space-y-1">
                          {readOnly ? <p className="h-7 text-xs flex items-center">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} className="h-7 text-xs"/></FormControl>}
                          <FormMessage />
                       </div>
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="cedula" render={({ field }) => (
                    <FormItem className="md:col-span-2 flex items-center gap-2 space-y-0">
                      <FormLabel className="text-xs text-gray-600 shrink-0">Cedula:</FormLabel>
                      <div className="w-full space-y-1">
                        {readOnly ? <p className="h-7 text-xs flex items-center">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} className="h-7 text-xs"/></FormControl>}
                        <FormMessage />
                      </div>
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="semestre" render={({ field }) => (
                    <FormItem className="md:col-span-2 flex items-center gap-2 space-y-0">
                      <FormLabel className="text-xs text-gray-600 shrink-0">Semestre:</FormLabel>
                      {readOnly ? <p className="h-7 text-xs flex items-center">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} className="h-7 text-xs w-full"/></FormControl>}
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="cargo" render={({ field }) => (
                    <FormItem className="md:col-span-3 flex items-center gap-2 space-y-0">
                      <FormLabel className="text-xs text-gray-600 shrink-0">Cargo:</FormLabel>
                       {readOnly ? <p className="h-7 text-xs flex items-center">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} className="h-7 text-xs w-full"/></FormControl>}
                    </FormItem>
                  )} />
                   <FormField control={form.control} name="nivel" render={({ field }) => (
                     <FormItem className="md:col-span-2 flex items-center gap-2 space-y-0">
                      <FormLabel className="text-xs text-gray-600 shrink-0">Nivel:</FormLabel>
                      {readOnly ? <p className="h-7 text-xs flex items-center">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} className="h-7 text-xs w-full"/></FormControl>}
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="sede" render={({ field }) => (
                    <FormItem className="md:col-span-3 flex items-center gap-2 space-y-0">
                      <FormLabel className="text-xs text-gray-600 shrink-0">Sede:</FormLabel>
                      {readOnly ? <p className="h-7 text-xs flex items-center">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} className="h-7 text-xs w-full"/></FormControl>}
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="piso" render={({ field }) => (
                    <FormItem className="md:col-span-2 flex items-center gap-2 space-y-0">
                      <FormLabel className="text-xs text-gray-600 shrink-0">Piso:</FormLabel>
                      {readOnly ? <p className="h-7 text-xs flex items-center">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} className="h-7 text-xs w-full"/></FormControl>}
                    </FormItem>
                  )} />
                   <FormField control={form.control} name="tel" render={({ field }) => (
                    <FormItem className="md:col-span-2 flex items-center gap-2 space-y-0">
                      <FormLabel className="text-xs text-gray-600 shrink-0">Tel:</FormLabel>
                      {readOnly ? <p className="h-7 text-xs flex items-center">{field.value || 'N/A'}</p> : <FormControl><Input {...field} value={field.value || ''} className="h-7 text-xs w-full"/></FormControl>}
                    </FormItem>
                  )} />
                </div>
              </section>

              <div className="print-break-before">
                <section className={cn("border p-3 md:p-4 rounded-md shadow-sm", readOnly ? "bg-transparent" : "bg-white")}>
                  <h2 className={cn("text-center font-semibold p-1.5 mb-2 rounded-sm text-sm", readOnly ? "bg-transparent text-black" : "bg-gray-200")}>Datos del Equipo y dispositivos</h2>
                  
                  {!readOnly && (
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                          <Select onValueChange={(value: typeof EquiposEnum[number]) => setSelectedEquipo(value)} value={selectedEquipo}>
                              <SelectTrigger className="w-full sm:w-[280px] h-8 text-xs">
                                  <SelectValue placeholder="Seleccione un tipo de equipo" />
                              </SelectTrigger>
                              <SelectContent>
                                  <SelectGroup>
                                  <SelectLabel>Tipos de Equipo</SelectLabel>
                                  {EquiposEnum.map(equipo => (
                                      <SelectItem key={equipo} value={equipo}>
                                      {equipo.replace(/_/g, ' ')}
                                      </SelectItem>
                                  ))}
                                  </SelectGroup>
                              </SelectContent>
                          </Select>
                          <Button
                              type="button"
                              onClick={() => {
                                  if (selectedEquipo) {
                                      append({ tipo: selectedEquipo, modelo: '', serial: '', placa: '' });
                                  }
                              }}
                              disabled={!selectedEquipo}
                              className="h-8 text-xs"
                          >
                              <PlusCircle className="mr-2 h-4 w-4" />
                              Agregar
                          </Button>
                      </div>
                  )}

                  <div className="overflow-x-auto">
                      <Table className="min-w-full">
                          <TableHeader>
                              <TableRow className={cn("[&_th]:p-1 [&_th]:h-8", readOnly ? "bg-transparent" : "bg-gray-100")}>
                                  <TableHead className="w-[150px] border text-xs">Tipo</TableHead>
                                  <TableHead className="border text-xs">Modelo</TableHead>
                                  <TableHead className="border text-xs">Serial</TableHead>
                                  <TableHead className="border text-xs">Placa</TableHead>
                                  {!readOnly && <TableHead className="w-[50px] border text-xs text-center">Acción</TableHead>}
                              </TableRow>
                          </TableHeader>
                          <TableBody>
                              {fields.map((field, index) => (
                                  <TableRow key={field.id} className="[&_td]:p-1 [&_td]:h-9">
                                      <TableCell className={cn("font-medium border text-xs", readOnly ? "bg-transparent" : "bg-gray-50")}>{field.tipo.replace(/_/g, ' ')}</TableCell>
                                      <TableCell className="border">
                                          {readOnly ? <span className="text-xs px-2">{form.getValues(`equipos.${index}.modelo`) || 'N/A'}</span> : 
                                              <FormField control={form.control} name={`equipos.${index}.modelo`} render={({ field: formField }) => (
                                                  <FormItem><FormControl><Input {...formField} value={formField.value || ''} placeholder="Modelo" className="h-7 text-xs"/></FormControl></FormItem> )} />
                                          }
                                      </TableCell>
                                      <TableCell className="border">
                                          {readOnly ? <span className="text-xs px-2">{form.getValues(`equipos.${index}.serial`) || 'N/A'}</span> :
                                              <div className="flex items-center gap-1">
                                                  <FormField control={form.control} name={`equipos.${index}.serial`} render={({ field: formField }) => (
                                                      <FormItem className="flex-grow">
                                                          <FormControl><Input {...formField} value={formField.value || ''} placeholder="Serial" disabled={isSearchingSerial} className="h-7 text-xs"/></FormControl>
                                                      </FormItem> 
                                                  )} />
                                                  <Button
                                                      type="button"
                                                      variant="outline"
                                                      size="icon"
                                                      className="h-7 w-7 shrink-0"
                                                      onClick={() => handleSearchBySerial(index)}
                                                      disabled={isSearchingSerial}
                                                      title="Buscar datos por serial"
                                                  >
                                                      {isSearchingSerial ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                                                  </Button>
                                              </div>
                                          }
                                      </TableCell>
                                      <TableCell className="border">
                                          {readOnly ? <span className="text-xs px-2">{form.getValues(`equipos.${index}.placa`) || 'N/A'}</span> :
                                              <FormField control={form.control} name={`equipos.${index}.placa`} render={({ field: formField }) => (
                                                  <FormItem><FormControl><Input {...formField} value={formField.value || ''} placeholder="Placa" className="h-7 text-xs"/></FormControl></FormItem> )} />
                                          }
                                      </TableCell>
                                      {!readOnly && (
                                          <TableCell className="border text-center">
                                              <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} className="h-7 w-7">
                                                  <Trash2 className="h-4 w-4 text-destructive" />
                                              </Button>
                                          </TableCell>
                                      )}
                                  </TableRow>
                              ))}
                              {fields.length === 0 && (
                                  <TableRow>
                                      <TableCell colSpan={readOnly ? 4 : 5} className="text-center text-muted-foreground h-24">
                                          No se han agregado equipos.
                                      </TableCell>
                                  </TableRow>
                              )}
                          </TableBody>
                      </Table>
                  </div>
                </section>
                
                <section id="componentes-section" className={cn("border p-3 md:p-4 rounded-md shadow-sm prevent-split", readOnly ? "bg-transparent" : "bg-white")}>
                    <h2 id="componentes-title" className={cn("text-center font-semibold p-1.5 mb-2 rounded-sm text-sm", readOnly ? "bg-transparent text-black" : "bg-gray-200")}>Componentes</h2>
                    <div className="flex flex-wrap gap-x-4 gap-y-2 p-2 items-center justify-start">
                      {ComponentesEnum.map(comp => (
                        <FormField
                          key={comp}
                          control={form.control}
                          name={`componentes.${comp}` as any}
                          render={({ field }) => (
                            readOnly ? (
                              <div className="flex flex-row items-center space-x-1.5 space-y-0">
                                <div className={`flex items-center justify-center h-4 w-4 shrink-0 rounded-sm border border-primary ${field.value ? 'bg-primary text-primary-foreground' : ''}`}>
                                  {field.value && <Check className="h-4 w-4" />}
                                </div>
                                <label className="text-xs font-normal text-gray-700 leading-none">
                                  {comp}
                                </label>
                              </div>
                            ) : (
                              <FormItem className="flex flex-row items-center space-x-1.5 space-y-0">
                                <FormControl>
                                  <Checkbox
                                    checked={!!field.value}
                                    onCheckedChange={field.onChange}
                                    id={`componente-${comp}`}
                                    aria-label={comp}
                                  />
                                </FormControl>
                                <FormLabel htmlFor={`componente-${comp}`} className="text-xs font-normal text-gray-700 leading-none cursor-pointer">
                                  {comp}
                                </FormLabel>
                              </FormItem>
                            )
                          )}
                        />
                      ))}
                    </div>
                </section>
                
                <FormField control={form.control} name="novedadEncontrada" render={({ field }) => (
                  <FormItem className={cn("border p-3 md:p-4 rounded-md shadow-sm prevent-split", readOnly ? "bg-transparent" : "bg-white")}>
                    <FormLabel htmlFor="novedadEncontradaTextarea" className={cn("font-semibold text-sm block p-1.5 rounded-sm", readOnly ? "bg-transparent text-black" : "bg-gray-200")}>NOVEDAD ENCONTRADA</FormLabel>
                      {readOnly ? (
                      <div className="mt-1 text-xs min-h-[36px] p-2 whitespace-pre-wrap">{field.value || 'N/A'}</div>
                    ) : (
                      <FormControl>
                        <Textarea 
                          id="novedadEncontradaTextarea" 
                          {...field} 
                          value={field.value || ''} 
                          className="mt-1 text-xs min-h-[36px] resize-none" 
                          onInput={(e) => autoGrowTextarea(e.currentTarget as HTMLTextAreaElement)}
                          ref={(e) => {
                            field.ref(e);
                            if (e && readOnly && field.value) { setTimeout(() => autoGrowTextarea(e), 0);}
                          }}
                        />
                      </FormControl>
                    )}
                  </FormItem>
                )} />
              </div>

              <div className="print-break-before">
                <div className="space-y-3">
                    <TaskTableComponent title="HARDWARE - SOFTWARE" tasks={hardwareSoftwareTasksList} form={form} fieldNamePrefix="hardwareSoftwareTasks" readOnly={readOnly} />
                    <TaskTableComponent title="CONECTIVIDAD - DATACENTER" tasks={conectividadTasksList} form={form} fieldNamePrefix="conectividadTasks" readOnly={readOnly} />
                    <TaskTableComponent title="CAPACITACION Y ORIENTACION" tasks={capacitacionTasksList} form={form} fieldNamePrefix="capacitacionTasks" readOnly={readOnly} />
                    <TaskTableComponent title="EVIDENCIAS" tasks={evidenciasTasksList} form={form} fieldNamePrefix="evidenciasTasks" readOnly={readOnly} />
                </div>
              </div>
              
              <div className="print-break-before">
                <div className="space-y-3">
                  <div className="prevent-split">
                    <FormField control={form.control} name="observaciones" render={({ field }) => (
                      <FormItem className={cn("border p-3 md:p-4 rounded-md shadow-sm", readOnly ? "bg-transparent" : "bg-white")}>
                        <FormLabel htmlFor="observacionesTextarea" className={cn("font-semibold text-sm block p-1.5 rounded-sm", readOnly ? "bg-transparent text-black" : "bg-gray-200")}>OBSERVACIONES</FormLabel>
                        {readOnly ? (
                          <div className="mt-1 text-xs min-h-[36px] p-2 whitespace-pre-wrap">{field.value || 'N/A'}</div>
                        ) : (
                          <FormControl>
                            <Textarea 
                              id="observacionesTextarea" 
                              {...field} 
                              value={field.value || ''} 
                              className="mt-1 text-xs min-h-[36px] resize-none"
                              onInput={(e) => autoGrowTextarea(e.currentTarget as HTMLTextAreaElement)}
                              ref={(e) => {
                                field.ref(e);
                                if (e && readOnly && field.value) { setTimeout(() => autoGrowTextarea(e), 0); }
                              }}
                            />
                          </FormControl>
                        )}
                      </FormItem>
                    )} />
                  </div>

                  <section className={cn("border p-3 md:p-4 rounded-md shadow-sm prevent-split", readOnly ? "bg-transparent" : "bg-white")}>
                    <div className="space-y-2">
                      {/* Recibí a conformidad Row */}
                      <div className="grid grid-cols-[150px_1fr_1fr] items-stretch gap-2">
                        <div className={cn("p-2 rounded-md font-semibold text-sm flex items-center justify-center", readOnly ? "bg-transparent" : "bg-gray-100")}>
                          <span className="text-center">Recibí a conformidad:</span>
                        </div>
                        
                        <div className="border rounded-md p-1">
                          <FormField control={form.control} name="firmaRecibiNombre" render={({ field }) => (
                              <FormItem className="h-full">
                                  {readOnly ? <p className="h-full text-xs p-2">{field.value || 'N/A'}</p> :
                                    <FormControl className="h-full">
                                        <Input placeholder="Nombre Completo" {...field} value={field.value || ''} className="h-full text-xs w-full border-0 focus-visible:ring-0 focus-visible:ring-offset-0 bg-transparent"/>
                                    </FormControl>
                                  }
                              </FormItem>
                          )} />
                        </div>

                        <div className="border rounded-md p-1 flex flex-col items-center justify-center">
                          {readOnly ? (
                              initialData?.firmaRecibiFirma ? (
                              <Image src={initialData.firmaRecibiFirma} alt="Firma Recibí" width={280} height={100} className="object-contain bg-white max-h-full" />
                              ) : <p className="text-xs text-muted-foreground p-2">No hay firma.</p>
                          ) : (
                              <div className="space-y-1">
                                  <SignatureCanvas 
                                      ref={recibiSignatureCanvasRef} 
                                      width={300} 
                                      height={100}
                                      className="rounded-md"
                                      initialDataURL={initialData?.firmaRecibiFirma}
                                  />
                                  <div className="flex justify-center gap-2">
                                      <Button type="button" variant="outline" size="sm" onClick={handleRecibiClear}>
                                      <Trash2 className="mr-1 h-3 w-3" /> Limpiar
                                      </Button>
                                  </div>
                              </div>
                          )}
                        </div>
                      </div>

                      {/* Entrega a conformidad Row */}
                      <div className="grid grid-cols-[150px_1fr_1fr] items-stretch gap-2">
                          <div className={cn("p-2 rounded-md font-semibold text-sm flex items-center justify-center", readOnly ? "bg-transparent" : "bg-gray-100")}>
                              <span className="text-center">Entrega a conformidad:</span>
                          </div>
                          
                          <div className="border rounded-md p-1">
                              <FormField control={form.control} name="firmaEntregaNombre" render={({ field }) => (
                                  <FormItem className="h-full">
                                    {readOnly ? <p className="h-full text-xs p-2">{field.value || 'N/A'}</p> :
                                      <FormControl className="h-full">
                                          <Input placeholder="Nombre Completo" {...field} value={field.value || ''} className="h-full text-xs w-full border-0 focus-visible:ring-0 focus-visible:ring-offset-0 bg-transparent"/>
                                      </FormControl>
                                    }
                                  </FormItem>
                              )} />
                          </div>
                          
                          <div className="border rounded-md p-1 flex flex-col items-center justify-center">
                              {readOnly ? (
                                  initialData?.firmaEntregaFirma ? (
                                  <Image src={initialData.firmaEntregaFirma} alt="Firma Entrega" width={280} height={100} className="object-contain bg-white max-h-full" />
                                  ) : <p className="text-xs text-muted-foreground p-2">No hay firma.</p>
                              ) : (
                                  <div className="space-y-1">
                                      <SignatureCanvas 
                                          ref={entregaSignatureCanvasRef} 
                                          width={300} 
                                          height={100}
                                          className="rounded-md"
                                          initialDataURL={initialData?.firmaEntregaFirma}
                                      />
                                      <div className="flex justify-center gap-2">
                                          <Button type="button" variant="outline" size="sm" onClick={handleEntregaClear}>
                                          <Trash2 className="mr-1 h-3 w-3" /> Limpiar
                                          </Button>
                                      </div>
                                  </div>
                              )}
                          </div>
                      </div>
                    </div>
                  </section>
                </div>
              </div>
              
              {!readOnly && onSubmit && (
                <div className="flex justify-center items-center gap-4 mt-6 print-hide">
                  <Button type="button" variant="outline" onClick={() => router.push('/actas')} >
                     <Eye className="mr-2 h-4 w-4" /> Consulta de Actas
                  </Button>
                  <Button type="submit" disabled={isLoading}>
                    {isLoading ? 'Guardando...' : <><Save className="mr-2 h-4 w-4" /> Guardar Acta</>}
                  </Button>
                </div>
              )}

              <div className="text-center text-xs text-blue-700 font-semibold mt-4 pdf-hide">
                <p>FOR-TIC-02 Versión 02(03) Aprobado 2019-09-27 | Aprueba: Junta Directiva</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </form>
    </Form>
  );
}
