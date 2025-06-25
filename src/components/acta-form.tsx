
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
import { Eye, Save, Trash2, CalendarIcon, PlusCircle } from 'lucide-react';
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


interface ActaFormProps {
  initialData?: Partial<ActaData>;
  readOnly?: boolean;
  onSubmit?: (data: ActaData) => Promise<void>;
  isLoading?: boolean;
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
    <section className="border p-3 md:p-4 rounded-md shadow-sm bg-white">
      {title && <h2 className="text-center font-semibold bg-gray-200 p-1.5 mb-2 rounded-sm text-sm">{title}</h2>}
      <div className="overflow-x-auto">
        <Table className="min-w-full">
          <TableHeader>
            <TableRow className="bg-gray-100 [&_th]:p-1 [&_th]:h-9">
              <TableHead className="border text-xs">Descripción</TableHead>
              <TableHead className="w-[70px] border text-center text-xs">APLICA</TableHead>
              <TableHead className="w-[70px] border text-center text-xs">NO APLICA</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tasks.map((task) => {
              const taskKey = sanitizeTaskKey(task) as any;
              return (
                <TableRow key={task} className="[&_td]:p-1 [&_td]:h-10">
                  <TableCell className="font-medium border text-xs">{task}</TableCell>
                  <TableCell className="border text-center">
                    <FormField
                      control={form.control}
                      name={`${fieldNamePrefix}.${taskKey}.aplica` as any}
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-center space-x-0">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              disabled={readOnly}
                              aria-label={`Aplica ${task}`}
                            />
                          </FormControl>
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
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              disabled={readOnly}
                              aria-label={`No aplica ${task}`}
                            />
                          </FormControl>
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

export function ActaForm({ initialData, readOnly = false, onSubmit, isLoading = false }: ActaFormProps) {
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


  useEffect(() => {
    // console.log("ActaForm component rendered. ReadOnly:", readOnly);
  }, [initialData, readOnly]);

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

    const timer = setTimeout(() => {
        const novedadTextarea = document.getElementById('novedadEncontradaTextarea') as HTMLTextAreaElement;
        autoGrowTextarea(novedadTextarea);
      
        const observacionesTextarea = document.getElementById('observacionesTextarea') as HTMLTextAreaElement;
        autoGrowTextarea(observacionesTextarea);
    }, 0); 

    return () => clearTimeout(timer);

  }, [initialData, form, readOnly]);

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
          <Card id="acta-form-card" className="w-full max-w-5xl shadow-2xl rounded-lg">
            <CardHeader id="acta-form-header" className="bg-gray-100 p-3 md:p-4 rounded-t-lg border-b">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
                <div className="flex items-center gap-2 sm:gap-3">
                  <Image id="logo-icontec" src="https://soportemutualser.firebaseapp.com/images/icontec-iso-9001-logo.png" alt="Icontec ISO 9001 Logo" width={50} height={50} className="object-contain" />
                  <Image id="logo-iqnet" src="https://soportemutualser.firebaseapp.com/images/iqnet-certified-logo.png" alt="IQNet Logo" width={50} height={50} className="object-contain" />
                </div>
                <div className="text-right">
                  <Image id="logo-mutualser" src="https://soportemutualser.firebaseapp.com/images/mutualser-logo.png" alt="Mutualser Logo" width={100} height={34} className="object-contain" />
                  <p className="text-xs text-muted-foreground mt-1">Atención sin tanta vuelta</p>
                </div>
              </div>
              <div className="mt-3 md:mt-4 text-center">
                <p className="text-xs text-gray-500">SC-CER12220 CO-SC-CER12220</p>
                <h1 className="text-base sm:text-lg md:text-xl font-bold text-gray-800 bg-gray-300 p-2 mt-1 rounded-md">
                  FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS
                  {readOnly && initialData?.consecutivo && (
                    <span className="block text-sm font-semibold text-blue-700 mt-1">
                      Consecutivo N°: {initialData.consecutivo}
                    </span>
                  )}
                </h1>
              </div>
            </CardHeader>
            <CardContent className="p-3 md:p-6 space-y-4 md:space-y-6">
              <section className="border p-3 md:p-4 rounded-md shadow-sm bg-white">
                <div className="grid grid-cols-1 md:grid-cols-7 gap-3 md:gap-4 items-end">
                  <div className="md:col-span-2">
                    <Label className="font-semibold text-sm">FECHA</Label>
                    <FormField
                      control={form.control}
                      name="fechaMantenimiento"
                      render={({ field }) => (
                        <FormItem>
                          <Popover>
                            <PopoverTrigger asChild disabled={readOnly}>
                              <FormControl>
                                <Button
                                  variant={"outline"}
                                  className={cn(
                                    "w-full pl-3 text-left font-normal h-8 text-xs mt-1 bg-gray-50 border",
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
                                disabled={readOnly}
                              />
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField control={form.control} name="nombreUsuario" render={({ field }) => (
                    <FormItem className="md:col-span-3">
                      <FormLabel htmlFor="nombreUsuario" className="text-xs text-gray-600 block mb-0.5">Nombre de Usuario:</FormLabel>
                      <FormControl><Input id="nombreUsuario" {...field} value={field.value || ''} disabled={readOnly} className="h-8 text-xs"/></FormControl>
                       <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="cedula" render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel htmlFor="cedula" className="text-xs text-gray-600 block mb-0.5">Cedula:</FormLabel>
                      <FormControl><Input id="cedula" {...field} value={field.value || ''} disabled={readOnly} className="h-8 text-xs"/></FormControl>
                       <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="semestre" render={({ field }) => (
                    <FormItem className="md:col-span-2 mt-2 md:mt-0">
                      <FormLabel htmlFor="semestre" className="text-xs text-gray-600 block mb-0.5">Semestre:</FormLabel>
                      <FormControl><Input id="semestre" {...field} value={field.value || ''} disabled={readOnly} className="h-8 text-xs"/></FormControl>
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="cargo" render={({ field }) => (
                    <FormItem className="md:col-span-3 mt-2 md:mt-0">
                      <FormLabel htmlFor="cargo" className="text-xs text-gray-600 block mb-0.5">Cargo:</FormLabel>
                      <FormControl><Input id="cargo" {...field} value={field.value || ''} disabled={readOnly} className="h-8 text-xs"/></FormControl>
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="nivel" render={({ field }) => (
                     <FormItem className="md:col-span-2 mt-2 md:mt-0">
                      <FormLabel htmlFor="nivel" className="text-xs text-gray-600 block mb-0.5">Nivel:</FormLabel>
                      <FormControl><Input id="nivel" {...field} value={field.value || ''} disabled={readOnly} className="h-8 text-xs"/></FormControl>
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="sede" render={({ field }) => (
                    <FormItem className="md:col-span-3 mt-2 md:mt-0">
                      <FormLabel htmlFor="sede" className="text-xs text-gray-600 block mb-0.5">Sede:</FormLabel>
                      <FormControl><Input id="sede" {...field} value={field.value || ''} disabled={readOnly} className="h-8 text-xs"/></FormControl>
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="piso" render={({ field }) => (
                    <FormItem className="md:col-span-2 mt-2 md:mt-0">
                      <FormLabel htmlFor="piso" className="text-xs text-gray-600 block mb-0.5">Piso:</FormLabel>
                      <FormControl><Input id="piso" {...field} value={field.value || ''} disabled={readOnly} className="h-8 text-xs"/></FormControl>
                    </FormItem>
                  )} />
                   <FormField control={form.control} name="tel" render={({ field }) => (
                    <FormItem className="md:col-span-2 mt-2 md:mt-0">
                      <FormLabel htmlFor="tel" className="text-xs text-gray-600 block mb-0.5">Tel:</FormLabel>
                      <FormControl><Input id="tel" {...field} value={field.value || ''} disabled={readOnly} className="h-8 text-xs"/></FormControl>
                    </FormItem>
                  )} />
                </div>
              </section>

              <section className="border p-3 md:p-4 rounded-md shadow-sm bg-white">
                <h2 className="text-center font-semibold bg-gray-200 p-1.5 mb-4 rounded-sm text-sm">Datos del Equipo y dispositivos</h2>
                
                {!readOnly && (
                    <div className="flex items-center gap-2 mb-4">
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
                                    setSelectedEquipo('');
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
                            <TableRow className="bg-gray-100 [&_th]:p-1 [&_th]:h-9">
                                <TableHead className="w-[150px] border text-xs">Tipo</TableHead>
                                <TableHead className="border text-xs">Modelo</TableHead>
                                <TableHead className="border text-xs">Serial</TableHead>
                                <TableHead className="border text-xs">Placa</TableHead>
                                {!readOnly && <TableHead className="w-[50px] border text-xs text-center">Acción</TableHead>}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {fields.map((field, index) => (
                                <TableRow key={field.id} className="[&_td]:p-1 [&_td]:h-10">
                                    <TableCell className="font-medium border text-xs bg-gray-50">{field.tipo.replace(/_/g, ' ')}</TableCell>
                                    <TableCell className="border">
                                        <FormField control={form.control} name={`equipos.${index}.modelo`} render={({ field: formField }) => (
                                            <FormItem><FormControl><Input {...formField} value={formField.value || ''} placeholder="Modelo" disabled={readOnly} className="h-7 text-xs"/></FormControl></FormItem> )} />
                                    </TableCell>
                                    <TableCell className="border">
                                        <FormField control={form.control} name={`equipos.${index}.serial`} render={({ field: formField }) => (
                                            <FormItem><FormControl><Input {...formField} value={formField.value || ''} placeholder="Serial" disabled={readOnly} className="h-7 text-xs"/></FormControl></FormItem> )} />
                                    </TableCell>
                                    <TableCell className="border">
                                        <FormField control={form.control} name={`equipos.${index}.placa`} render={({ field: formField }) => (
                                            <FormItem><FormControl><Input {...formField} value={formField.value || ''} placeholder="Placa" disabled={readOnly} className="h-7 text-xs"/></FormControl></FormItem> )} />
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
              
              <div className="print-break-before">
                <section id="componentes-section" className="border p-3 md:p-4 rounded-md shadow-sm bg-white">
                   <h2 id="componentes-title" className="text-center font-semibold bg-gray-200 p-1.5 mb-2 rounded-sm text-sm">Componentes</h2>
                   <div className="flex flex-wrap gap-x-6 gap-y-3 p-2 items-center justify-start">
                      {ComponentesEnum.map(comp => (
                        <FormField
                          key={comp}
                          control={form.control}
                          name={`componentes.${comp}` as any}
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center space-x-1.5 space-y-0">
                              <FormControl>
                                <Checkbox
                                  checked={!!field.value} // Ensure checked is always boolean
                                  onCheckedChange={field.onChange}
                                  disabled={readOnly}
                                  id={`componente-${comp}`}
                                  aria-label={comp}
                                />
                              </FormControl>
                              <FormLabel htmlFor={`componente-${comp}`} className="text-xs font-normal text-gray-700 leading-none">
                                {comp}
                              </FormLabel>
                            </FormItem>
                          )}
                        />
                      ))}
                    </div>
                </section>
              </div>
              
              <div className="print-break-before">
                <FormField control={form.control} name="novedadEncontrada" render={({ field }) => (
                  <FormItem className="border p-3 md:p-4 rounded-md shadow-sm bg-white">
                    <FormLabel htmlFor="novedadEncontradaTextarea" className="font-semibold text-sm block bg-gray-200 p-1.5 rounded-sm">NOVEDAD ENCONTRADA</FormLabel>
                    <FormControl>
                      <Textarea 
                        id="novedadEncontradaTextarea" 
                        {...field} 
                        value={field.value || ''} 
                        disabled={readOnly} 
                        className="mt-1 text-xs min-h-[40px] resize-none" 
                        onInput={!readOnly ? (e) => autoGrowTextarea(e.currentTarget as HTMLTextAreaElement) : undefined}
                        ref={(e) => {
                          field.ref(e);
                          if (e && readOnly && field.value) { setTimeout(() => autoGrowTextarea(e), 0);}
                        }}
                      />
                    </FormControl>
                  </FormItem>
                )} />
              </div>

              <TaskTableComponent title="HARDWARE - SOFTWARE" tasks={hardwareSoftwareTasksList} form={form} fieldNamePrefix="hardwareSoftwareTasks" readOnly={readOnly} />
              <TaskTableComponent title="CONECTIVIDAD - DATACENTER" tasks={conectividadTasksList} form={form} fieldNamePrefix="conectividadTasks" readOnly={readOnly} />
              <TaskTableComponent title="CAPACITACION Y ORIENTACION" tasks={capacitacionTasksList} form={form} fieldNamePrefix="capacitacionTasks" readOnly={readOnly} />
              <TaskTableComponent title="EVIDENCIAS" tasks={evidenciasTasksList} form={form} fieldNamePrefix="evidenciasTasks" readOnly={readOnly} />
              
              <div className="print-break-before">
                <FormField control={form.control} name="observaciones" render={({ field }) => (
                  <FormItem className="border p-3 md:p-4 rounded-md shadow-sm bg-white">
                    <FormLabel htmlFor="observacionesTextarea" className="font-semibold text-sm block bg-gray-200 p-1.5 rounded-sm">OBSERVACIONES</FormLabel>
                    <FormControl>
                      <Textarea 
                        id="observacionesTextarea" 
                        {...field} 
                        value={field.value || ''} 
                        disabled={readOnly} 
                        className="mt-1 text-xs min-h-[40px] resize-none"
                        onInput={!readOnly ? (e) => autoGrowTextarea(e.currentTarget as HTMLTextAreaElement) : undefined}
                        ref={(e) => {
                          field.ref(e);
                          if (e && readOnly && field.value) { setTimeout(() => autoGrowTextarea(e), 0); }
                        }}
                      />
                    </FormControl>
                  </FormItem>
                )} />
              </div>

              <section className="border p-3 md:p-4 rounded-md shadow-sm bg-white">
                 <div className="overflow-x-auto">
                  <Table className="min-w-full">
                      <TableHeader>
                          <TableRow className="bg-gray-100 [&_th]:p-1 [&_th]:h-9">
                              <TableHead className="border text-xs w-[150px] sm:w-[200px]"> </TableHead>
                              <TableHead className="border text-xs">Nombre Completo</TableHead>
                              <TableHead className="border text-xs">Firma</TableHead>
                          </TableRow>
                      </TableHeader>
                      <TableBody>
                          <TableRow className="[&_td]:p-1 [&_td]:h-10">
                              <TableCell className="font-medium border text-xs bg-gray-50 align-top pt-2">Recibí a conformidad:</TableCell>
                              <TableCell className="border">
                                <FormField control={form.control} name="firmaRecibiNombre" render={({ field }) => (
                                  <FormItem><FormControl><Input id="firmaRecibiNombre" {...field} value={field.value || ''} disabled={readOnly} className="h-7 text-xs w-full"/></FormControl></FormItem> )} />
                              </TableCell>
                              <TableCell className="border">
                                {readOnly ? (
                                  initialData?.firmaRecibiFirma ? (
                                    <Image src={initialData.firmaRecibiFirma} alt="Firma Recibí" width={200} height={100} className="object-contain border rounded-md" />
                                  ) : <p className="text-xs text-muted-foreground p-2">No hay firma.</p>
                                ) : (
                                  <div className="space-y-2">
                                    <SignatureCanvas 
                                      ref={recibiSignatureCanvasRef} 
                                      width={300} 
                                      height={150} 
                                      className="rounded-md border-input"
                                      initialDataURL={initialData?.firmaRecibiFirma}
                                    />
                                    <div className="flex gap-2">
                                      <Button type="button" variant="outline" size="sm" onClick={handleRecibiClear}>
                                        <Trash2 className="mr-1 h-3 w-3" /> Limpiar
                                      </Button>
                                    </div>
                                  </div>
                                )}
                              </TableCell>
                          </TableRow>
                          <TableRow className="[&_td]:p-1 [&_td]:h-10">
                              <TableCell className="font-medium border text-xs bg-gray-50 align-top pt-2">Entrega a conformidad:</TableCell>
                              <TableCell className="border">
                                <FormField control={form.control} name="firmaEntregaNombre" render={({ field }) => (
                                  <FormItem><FormControl><Input id="firmaEntregaNombre" {...field} value={field.value || ''} disabled={readOnly} className="h-7 text-xs w-full"/></FormControl></FormItem> )} />
                              </TableCell>
                              <TableCell className="border">
                                {readOnly ? (
                                  initialData?.firmaEntregaFirma ? (
                                    <Image src={initialData.firmaEntregaFirma} alt="Firma Entrega" width={200} height={100} className="object-contain border rounded-md" />
                                  ) : <p className="text-xs text-muted-foreground p-2">No hay firma.</p>
                                ) : (
                                  <div className="space-y-2">
                                    <SignatureCanvas 
                                      ref={entregaSignatureCanvasRef} 
                                      width={300} 
                                      height={150} 
                                      className="rounded-md border-input"
                                      initialDataURL={initialData?.firmaEntregaFirma}
                                    />
                                     <div className="flex gap-2">
                                      <Button type="button" variant="outline" size="sm" onClick={handleEntregaClear}>
                                        <Trash2 className="mr-1 h-3 w-3" /> Limpiar
                                      </Button>
                                    </div>
                                  </div>
                                )}
                              </TableCell>
                          </TableRow>
                      </TableBody>
                   </Table>
                 </div>
              </section>
              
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

              <div className="text-center text-xs text-blue-700 font-semibold mt-4 md:mt-6">
                <p>FOR-TIC-02 Versión 02(03) Aprobado 2019-09-27 | Aprueba: Junta Directiva</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </form>
    </Form>
  );
}
