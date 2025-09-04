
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Eye, Save, Trash2, CalendarIcon, PlusCircle, Loader2, Search, Check, Upload } from 'lucide-react';
import { useRouter } from 'next/navigation';
import SignatureCanvas from '@/components/signature-canvas';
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
  readOnly,
  className
}: { 
  title: string, 
  tasks: string[], 
  form: UseFormReturn<ActaData>, 
  fieldNamePrefix: keyof ActaData,
  readOnly?: boolean,
  className?: string
}) => {
  return (
    <section className={cn("border border-black prevent-split", readOnly ? "bg-transparent" : 'bg-white', className)}>
      {title && <h2 className={cn("text-center font-semibold p-1.5 rounded-sm text-sm border-b border-black", readOnly ? "bg-transparent text-black" : "bg-gray-200")}>{title}</h2>}
      <div className="overflow-x-auto">
        <Table className="min-w-full border-collapse">
          <TableHeader>
            <TableRow className={cn("[&_th]:p-1 [&_th]:h-8", readOnly ? "bg-transparent" : "bg-gray-100")}>
              <TableHead className="border-r border-black text-xs">Descripción</TableHead>
              <TableHead className="w-[70px] border-r border-black text-center text-xs">APLICA</TableHead>
              <TableHead className="w-[70px] text-center text-xs">NO APLICA</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tasks.map((task) => {
              const taskKey = sanitizeTaskKey(task) as any;
              const aplicaPath = `${fieldNamePrefix}.${taskKey}.aplica` as const;
              const noAplicaPath = `${fieldNamePrefix}.${taskKey}.noAplica` as const;

              return (
                <TableRow key={task} className="[&_td]:p-1 [&_td]:h-9 border-t border-black">
                  <TableCell className="font-medium border-r border-black text-xs">{task}</TableCell>
                  <TableCell className="border-r border-black text-center">
                    <FormField
                      control={form.control}
                      name={aplicaPath}
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-center space-x-0">
                          <FormControl>
                            {readOnly ? (
                              <div className="font-bold">{field.value && 'X'}</div>
                            ) : (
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
                            )}
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </TableCell>
                  <TableCell className="text-center">
                    <FormField
                      control={form.control}
                      name={noAplicaPath}
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-center space-x-0">
                          <FormControl>
                             {readOnly ? (
                               <div className="font-bold">{field.value && 'X'}</div>
                            ) : (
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
                            )}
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

export function ActaForm({ initialData, readOnly = false, onSubmit, isLoading = false, userNameForSignature }: ActaFormProps) {
  const form = useForm<ActaData>({
    resolver: zodResolver(ActaDataSchema),
    defaultValues: initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues,
  });
  const router = useRouter();
  const { toast } = useToast();

  const recibiSignatureCanvasRef = useRef<SignatureCanvasRef>(null);
  const entregaSignatureCanvasRef = useRef<SignatureCanvasRef>(null);
  const recibiFileInputRef = useRef<HTMLInputElement>(null);
  const entregaFileInputRef = useRef<HTMLInputElement>(null);

  const [recibiSignatureMethod, setRecibiSignatureMethod] = useState<'draw' | 'upload'>('draw');
  const [entregaSignatureMethod, setEntregaSignatureMethod] = useState<'draw' | 'upload'>('draw');
  const [uploadedRecibiSignature, setUploadedRecibiSignature] = useState<string | null>(initialData?.firmaRecibiFirma || null);
  const [uploadedEntregaSignature, setUploadedEntregaSignature] = useState<string | null>(initialData?.firmaEntregaFirma || '');
  
  const { fields, append, remove, replace } = useFieldArray({
    control: form.control,
    name: "equipos",
  });
  const [selectedEquipo, setSelectedEquipo] = useState<typeof EquiposEnum[number] | ''>('');
  const [isSearchingSerial, setIsSearchingSerial] = useState(false);

  const { watch, setValue, getValues } = form;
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
            // User and Location Data
            form.setValue('nombreUsuario', acta.nombreUsuario || '', { shouldValidate: true });
            form.setValue('cedula', acta.cedula || '', { shouldValidate: true });
            form.setValue('semestre', acta.semestre || '', { shouldValidate: true });
            form.setValue('cargo', acta.cargo || '', { shouldValidate: true });
            form.setValue('nivel', acta.nivel || '', { shouldValidate: true });
            form.setValue('sede', acta.sede || '', { shouldValidate: true });
            form.setValue('piso', acta.piso || '', { shouldValidate: true });
            form.setValue('tel', acta.tel || '', { shouldValidate: true });

            // Replace equipment list with data from the found acta
            if (acta.equipos && acta.equipos.length > 0) {
              replace(acta.equipos);
            }

            // Set components checklist
            if (acta.componentes) {
                form.setValue('componentes', acta.componentes, { shouldValidate: true });
            }

            toast({
                title: "Datos Encontrados",
                description: `Se cargaron los datos completos del acta ${acta.consecutivo}.`,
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

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>, setter: (value: string | null) => void) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setter(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFormSubmit = async (formDataFromHook: ActaData) => {
    const fullFormData = { ...formDataFromHook };

    if (!readOnly) {
      if (recibiSignatureMethod === 'draw') {
        fullFormData.firmaRecibiFirma = recibiSignatureCanvasRef.current?.toDataURL() || initialData?.firmaRecibiFirma || '';
      } else {
        fullFormData.firmaRecibiFirma = uploadedRecibiSignature || initialData?.firmaRecibiFirma || '';
      }

      if (entregaSignatureMethod === 'draw') {
        fullFormData.firmaEntregaFirma = entregaSignatureCanvasRef.current?.toDataURL() || initialData?.firmaEntregaFirma || '';
      } else {
        fullFormData.firmaEntregaFirma = uploadedEntregaSignature || initialData?.firmaEntregaFirma || '';
      }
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

    // Since readOnly mode now has a different layout, this might only be needed for non-readonly
    if (!readOnly) {
        const timer = setTimeout(() => {
            const novedadTextarea = document.getElementById('novedadEncontradaTextarea') as HTMLTextAreaElement;
            autoGrowTextarea(novedadTextarea);
          
            const observacionesTextarea = document.getElementById('observacionesTextarea') as HTMLTextAreaElement;
            autoGrowTextarea(observacionesTextarea);
        }, 0); 
        return () => clearTimeout(timer);
    }

  }, [initialData, form, readOnly, userNameForSignature]);

  const handleRecibiClear = () => {
    recibiSignatureCanvasRef.current?.clear();
  };

  const handleEntregaClear = () => {
    entregaSignatureCanvasRef.current?.clear();
  };
  
  if (readOnly) {
    return (
      <div className="min-h-screen bg-gray-50 p-2 sm:p-4 md:p-8 flex justify-center">
        <Card
          id="acta-form-card"
          className="w-full max-w-5xl shadow-2xl rounded-lg bg-white"
        >
          <div className="relative">
            <div
              className="h-[120px] w-full bg-cover bg-no-repeat bg-top relative"
              style={{ backgroundImage: `url('https://i.ibb.co/DZ4D1TL/ECABEZADO.png')` }}
            >
            </div>
            <div className="p-1 text-center font-bold text-xs bg-gray-100 border-b border-t border-gray-300">
                FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS 2
            </div>
          </div>
          <CardContent className="p-3 md:p-6 space-y-3">
             <section className="grid grid-cols-12 gap-x-2 text-xs">
                {/* LEFT COLUMN */}
                <div className="col-span-5">
                    <div className="grid grid-cols-[1fr_2fr] border border-black">
                        <div className="row-span-2 border-r border-black flex items-center justify-center font-semibold p-1 bg-gray-200">
                            FECHA
                        </div>
                        <div className="grid grid-cols-3">
                            <div className="border-r border-black text-center font-semibold p-1 bg-gray-200">AÑO</div>
                            <div className="border-r border-black text-center font-semibold p-1 bg-gray-200">MES</div>
                            <div className="text-center font-semibold p-1 bg-gray-200">DIA</div>
                        </div>
                        <div className="grid grid-cols-3 min-h-[28px] border-t border-black">
                            <div className="border-r border-black text-center p-1 flex justify-center items-center">{initialData?.fechaMantenimiento ? format(new Date(initialData.fechaMantenimiento), "yyyy") : ''}</div>
                            <div className="border-r border-black text-center p-1 flex justify-center items-center">{initialData?.fechaMantenimiento ? format(new Date(initialData.fechaMantenimiento), "MM") : ''}</div>
                            <div className="text-center p-1 flex justify-center items-center">{initialData?.fechaMantenimiento ? format(new Date(initialData.fechaMantenimiento), "dd") : ''}</div>
                        </div>
                    </div>
                    <div className="grid grid-cols-[1fr_2fr] border border-t-0 border-black min-h-[28px]">
                        <div className="border-r border-black flex items-center justify-center font-semibold p-1 bg-gray-200">
                            Semestre
                        </div>
                        <p className="p-1">{initialData?.semestre || ''}</p>
                    </div>
                </div>
                {/* RIGHT COLUMN */}
                <div className="col-span-7">
                    <div className="grid grid-cols-12 border border-black min-h-[28px]">
                        <div className="col-span-3 border-r border-black flex items-center font-semibold p-1 bg-gray-200">Nombre de Usuario:</div>
                        <div className="col-span-6 border-r border-black p-1">{initialData?.nombreUsuario}</div>
                        <div className="col-span-1 border-r border-black flex items-center font-semibold p-1 bg-gray-200">Cédula:</div>
                        <div className="col-span-2 p-1">{initialData?.cedula}</div>
                    </div>
                    <div className="grid grid-cols-12 border border-t-0 border-black min-h-[28px]">
                        <div className="col-span-3 border-r border-black flex items-center font-semibold p-1 bg-gray-200">Cargo:</div>
                        <div className="col-span-7 border-r border-black p-1">{initialData?.cargo}</div>
                        <div className="col-span-1 border-r border-black flex items-center font-semibold p-1 bg-gray-200">Nivel:</div>
                        <div className="col-span-1 p-1">{initialData?.nivel}</div>
                    </div>
                    <div className="grid grid-cols-12 border border-t-0 border-black min-h-[28px]">
                        <div className="col-span-3 border-r border-black flex items-center font-semibold p-1 bg-gray-200">Sede:</div>
                        <div className="col-span-4 border-r border-black p-1">{initialData?.sede}</div>
                        <div className="col-span-1 border-r border-black flex items-center font-semibold p-1 bg-gray-200">Piso:</div>
                        <div className="col-span-1 border-r border-black p-1">{initialData?.piso}</div>
                        <div className="col-span-1 border-r border-black flex items-center font-semibold p-1 bg-gray-200">Tel:</div>
                        <div className="col-span-2 p-1">{initialData?.tel}</div>
                    </div>
                </div>
            </section>

             <TaskTableComponent title="HARDWARE - SOFTWARE" tasks={hardwareSoftwareTasksList} form={form} fieldNamePrefix="hardwareSoftwareTasks" readOnly={readOnly} />
             <TaskTableComponent title="CONECTIVIDAD - DATACENTER" tasks={conectividadTasksList} form={form} fieldNamePrefix="conectividadTasks" readOnly={readOnly} />
             <TaskTableComponent title="CAPACITACION Y ORIENTACION" tasks={capacitacionTasksList} form={form} fieldNamePrefix="capacitacionTasks" readOnly={readOnly} />
             <TaskTableComponent title="EVIDENCIAS" tasks={evidenciasTasksList} form={form} fieldNamePrefix="evidenciasTasks" readOnly={readOnly} />
            
             <section className="border border-black prevent-split">
                <h2 className="text-left font-semibold p-1.5 rounded-sm text-sm border-b border-black bg-gray-200">OBSERVACIONES</h2>
                <div className="mt-1 text-xs min-h-[36px] p-2 whitespace-pre-wrap">{initialData?.observaciones || 'N/A'}</div>
            </section>

             <section className="border border-black prevent-split">
                  <div className="space-y-2 p-2">
                    <div className="grid grid-cols-[150px_1fr_1fr] items-stretch gap-2">
                      <div className="p-2 rounded-md font-semibold text-sm flex items-center justify-center border border-black bg-gray-100">
                        <span className="text-center">Recibí a conformidad:</span>
                      </div>
                      <div className="border border-black rounded-md p-1 flex items-center justify-center"><p className="text-xs">{initialData?.firmaRecibiNombre || 'N/A'}</p></div>
                      <div className="border border-black rounded-md p-1 flex flex-col items-center justify-center min-h-[60px]">
                        {initialData?.firmaRecibiFirma ? <Image src={initialData.firmaRecibiFirma} alt="Firma Recibí" width={280} height={60} className="object-contain bg-white max-h-full" /> : <p className="text-xs text-muted-foreground p-2">No hay firma.</p>}
                      </div>
                    </div>

                    <div className="grid grid-cols-[150px_1fr_1fr] items-stretch gap-2">
                        <div className="p-2 rounded-md font-semibold text-sm flex items-center justify-center border border-black bg-gray-100">
                            <span className="text-center">Entrega a conformidad:</span>
                        </div>
                        <div className="border border-black rounded-md p-1 flex items-center justify-center"><p className="text-xs">{initialData?.firmaEntregaNombre || 'N/A'}</p></div>
                        <div className="border border-black rounded-md p-1 flex flex-col items-center justify-center min-h-[60px]">
                          {initialData?.firmaEntregaFirma ? <Image src={initialData.firmaEntregaFirma} alt="Firma Entrega" width={280} height={60} className="object-contain bg-white max-h-full" /> : <p className="text-xs text-muted-foreground p-2">No hay firma.</p>}
                        </div>
                    </div>
                  </div>
                </section>
             <footer className="w-full mt-4">
                <Image src="https://i.ibb.co/QvCJdFVB/Presentaci-n1we.png" alt="Pie de página" layout="responsive" width={1200} height={60} className="w-full object-contain" />
            </footer>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6">
        <Card>
            <CardHeader>
                <CardTitle>Información General</CardTitle>
                <CardDescription>Detalles del usuario y la fecha del mantenimiento.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <FormField control={form.control} name="fechaMantenimiento" render={({ field }) => (
                    <FormItem className="flex flex-col"><FormLabel>Fecha de Mantenimiento</FormLabel>
                        <Popover><PopoverTrigger asChild>
                            <FormControl><Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")} disabled={readOnly}>
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {field.value ? format(new Date(field.value), "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                            </Button></FormControl>
                        </PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus disabled={readOnly} /></PopoverContent></Popover>
                        <FormMessage />
                    </FormItem>
                )} />
                <FormField control={form.control} name="semestre" render={({ field }) => (
                    <FormItem><FormLabel>Semestre</FormLabel><FormControl><Input placeholder="Ej: 2024-02" {...field} value={field.value || ''} disabled={readOnly} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="nombreUsuario" render={({ field }) => (
                    <FormItem><FormLabel>Nombre de Usuario</FormLabel><FormControl><Input placeholder="Nombre completo del usuario" {...field} value={field.value || ''} disabled={readOnly} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="cedula" render={({ field }) => (
                    <FormItem><FormLabel>Cédula</FormLabel><FormControl><Input placeholder="Cédula del usuario" {...field} value={field.value || ''} disabled={readOnly} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="cargo" render={({ field }) => (
                    <FormItem><FormLabel>Cargo</FormLabel><FormControl><Input placeholder="Cargo del usuario" {...field} value={field.value || ''} disabled={readOnly} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="nivel" render={({ field }) => (
                    <FormItem><FormLabel>Nivel</FormLabel><FormControl><Input placeholder="Nivel del cargo" {...field} value={field.value || ''} disabled={readOnly} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="sede" render={({ field }) => (
                    <FormItem><FormLabel>Sede</FormLabel><FormControl><Input placeholder="Sede de trabajo" {...field} value={field.value || ''} disabled={readOnly} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="piso" render={({ field }) => (
                    <FormItem><FormLabel>Piso</FormLabel><FormControl><Input placeholder="Piso" {...field} value={field.value || ''} disabled={readOnly} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="tel" render={({ field }) => (
                    <FormItem><FormLabel>Teléfono</FormLabel><FormControl><Input placeholder="Número de teléfono" {...field} value={field.value || ''} disabled={readOnly} /></FormControl><FormMessage /></FormItem>
                )} />
            </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle>Equipos y Componentes</CardTitle>
                <CardDescription>Detalles de los equipos revisados y sus componentes.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                {!readOnly && (
                    <div className="flex flex-wrap items-center gap-4 p-4 border bg-muted rounded-lg">
                        <Select onValueChange={(value: typeof EquiposEnum[number]) => setSelectedEquipo(value)} value={selectedEquipo}>
                            <SelectTrigger className="w-full sm:w-[280px]">
                                <SelectValue placeholder="Seleccionar equipo para agregar" />
                            </SelectTrigger>
                            <SelectContent><SelectGroup><SelectLabel>Tipos de Equipo</SelectLabel>{EquiposEnum.map(equipo => (<SelectItem key={equipo} value={equipo}>{equipo.replace(/_/g, ' ')}</SelectItem>))}</SelectGroup></SelectContent>
                        </Select>
                        <Button type="button" onClick={() => { if (selectedEquipo) { append({ tipo: selectedEquipo, modelo: '', serial: '', placa: '' }); } }} disabled={!selectedEquipo}>
                            <PlusCircle className="mr-2 h-4 w-4" /> Agregar Equipo
                        </Button>
                    </div>
                )}
                 {fields.map((field, index) => (
                    <div key={field.id} className="p-4 border rounded-lg relative space-y-3">
                         {!readOnly && (
                            <Button type="button" variant="destructive" size="icon" className="absolute top-2 right-2 h-7 w-7" onClick={() => remove(index)}>
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        )}
                        <h4 className="font-semibold text-lg">{field.tipo.replace(/_/g, ' ')}</h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <FormField control={form.control} name={`equipos.${index}.modelo`} render={({ field: formField }) => (
                                <FormItem><FormLabel>Modelo</FormLabel><FormControl><Input {...formField} value={formField.value || ''} disabled={readOnly}/></FormControl><FormMessage /></FormItem>
                            )} />
                             <FormField control={form.control} name={`equipos.${index}.serial`} render={({ field: formField }) => (
                                <FormItem><FormLabel>Serial</FormLabel>
                                 <div className="flex items-center gap-2">
                                     <FormControl><Input {...formField} value={formField.value || ''} disabled={readOnly || isSearchingSerial} /></FormControl>
                                     {!readOnly && (
                                         <Button type="button" variant="outline" size="icon" onClick={() => handleSearchBySerial(index)} disabled={isSearchingSerial} title="Buscar datos por serial">
                                            {isSearchingSerial ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                                         </Button>
                                     )}
                                 </div>
                                <FormMessage /></FormItem>
                            )} />
                            <FormField control={form.control} name={`equipos.${index}.placa`} render={({ field: formField }) => (
                                <FormItem><FormLabel>Placa</FormLabel><FormControl><Input {...formField} value={formField.value || ''} disabled={readOnly} /></FormControl><FormMessage /></FormItem>
                            )} />
                        </div>
                    </div>
                 ))}
                 {fields.length === 0 && <p className="text-center text-muted-foreground py-4">No se han agregado equipos.</p>}

                <div>
                    <h4 className="font-semibold mb-3">Componentes Adicionales</h4>
                     <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {ComponentesEnum.map(comp => (
                             <FormField key={comp} control={form.control} name={`componentes.${comp}`} render={({ field }) => (
                                <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-3">
                                    <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={readOnly}/></FormControl>
                                    <FormLabel className="font-normal">{comp}</FormLabel>
                                </FormItem>
                             )} />
                        ))}
                    </div>
                </div>

                <FormField control={form.control} name="novedadEncontrada" render={({ field }) => (
                    <FormItem><FormLabel>Novedad Encontrada</FormLabel><FormControl><Textarea id="novedadEncontradaTextarea" placeholder="Describe cualquier novedad encontrada durante el mantenimiento..." {...field} value={field.value || ''} disabled={readOnly} /></FormControl><FormMessage /></FormItem>
                )} />
            </CardContent>
        </Card>

        <Card>
            <CardHeader><CardTitle>Checklists de Tareas</CardTitle></CardHeader>
            <CardContent className="space-y-6">
                <TaskTableComponent title="Hardware y Software" tasks={hardwareSoftwareTasksList} form={form} fieldNamePrefix="hardwareSoftwareTasks" readOnly={readOnly} />
                <TaskTableComponent title="Conectividad y Datacenter" tasks={conectividadTasksList} form={form} fieldNamePrefix="conectividadTasks" readOnly={readOnly} />
                <TaskTableComponent title="Capacitación y Orientación" tasks={capacitacionTasksList} form={form} fieldNamePrefix="capacitacionTasks" readOnly={readOnly} />
                <TaskTableComponent title="Evidencias" tasks={evidenciasTasksList} form={form} fieldNamePrefix="evidenciasTasks" readOnly={readOnly} />
            </CardContent>
        </Card>

        <Card>
            <CardHeader><CardTitle>Finalización</CardTitle></CardHeader>
            <CardContent className="space-y-6">
                 <FormField control={form.control} name="observaciones" render={({ field }) => (
                    <FormItem><FormLabel>Observaciones Generales</FormLabel><FormControl><Textarea id="observacionesTextarea" placeholder="Añade cualquier observación o comentario final..." {...field} value={field.value || ''} disabled={readOnly} rows={4} /></FormControl><FormMessage /></FormItem>
                )} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label>Firma de quien recibe (Usuario)</Label>
                        <FormField control={form.control} name="firmaRecibiNombre" render={({ field }) => (
                            <Input placeholder="Nombre de quien recibe" {...field} value={field.value || ''} disabled={readOnly}/>
                        )} />
                        {readOnly && initialData?.firmaRecibiFirma ? (
                             <div className="border rounded-md p-2 bg-muted"><Image src={initialData.firmaRecibiFirma} alt="Firma Recibí" width={300} height={150} className="object-contain mx-auto" /></div>
                        ) : !readOnly && (
                            <Tabs defaultValue="draw" onValueChange={(v) => setRecibiSignatureMethod(v as any)} className="w-full">
                                <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="draw">Dibujar</TabsTrigger><TabsTrigger value="upload">Subir</TabsTrigger></TabsList>
                                <TabsContent value="draw" className="mt-2"><SignatureCanvas ref={recibiSignatureCanvasRef} className="w-full h-[150px] bg-gray-100 rounded-md border" initialDataURL={initialData?.firmaRecibiFirma} /><div className="flex justify-end mt-2"><Button type="button" variant="ghost" size="sm" onClick={handleRecibiClear}>Limpiar</Button></div></TabsContent>
                                <TabsContent value="upload" className="mt-2"><div className="flex items-center justify-center h-[150px] bg-gray-100 rounded-md border border-dashed"><Button type="button" variant="outline" onClick={() => recibiFileInputRef.current?.click()}> <Upload className="mr-2 h-4 w-4" /> Subir Firma </Button><input type="file" ref={recibiFileInputRef} className="hidden" accept="image/png, image/jpeg" onChange={(e) => handleFileUpload(e, setUploadedRecibiSignature)} /></div></TabsContent>
                            </Tabs>
                        )}
                    </div>
                     <div className="space-y-2">
                        <Label>Firma de quien entrega (Técnico)</Label>
                        <FormField control={form.control} name="firmaEntregaNombre" render={({ field }) => (
                           <Input placeholder="Nombre de quien entrega" {...field} value={field.value || ''} disabled={readOnly}/>
                        )} />
                         {readOnly && initialData?.firmaEntregaFirma ? (
                             <div className="border rounded-md p-2 bg-muted"><Image src={initialData.firmaEntregaFirma} alt="Firma Entrega" width={300} height={150} className="object-contain mx-auto" /></div>
                        ) : !readOnly && (
                            <Tabs defaultValue="draw" onValueChange={(v) => setEntregaSignatureMethod(v as any)} className="w-full">
                                <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="draw">Dibujar</TabsTrigger><TabsTrigger value="upload">Subir</TabsTrigger></TabsList>
                                <TabsContent value="draw" className="mt-2"><SignatureCanvas ref={entregaSignatureCanvasRef} className="w-full h-[150px] bg-gray-100 rounded-md border" initialDataURL={initialData?.firmaEntregaFirma} /><div className="flex justify-end mt-2"><Button type="button" variant="ghost" size="sm" onClick={handleEntregaClear}>Limpiar</Button></div></TabsContent>
                                <TabsContent value="upload" className="mt-2"><div className="flex items-center justify-center h-[150px] bg-gray-100 rounded-md border border-dashed"><Button type="button" variant="outline" onClick={() => entregaFileInputRef.current?.click()}><Upload className="mr-2 h-4 w-4" /> Subir Firma</Button><input type="file" ref={entregaFileInputRef} className="hidden" accept="image/png, image/jpeg" onChange={(e) => handleFileUpload(e, setUploadedEntregaSignature)} /></div></TabsContent>
                            </Tabs>
                        )}
                    </div>
                </div>
            </CardContent>
        </Card>

        {!readOnly && (
            <div className="flex justify-end mt-6">
                <Button type="submit" disabled={isLoading} size="lg">
                    {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Guardando...</> : <><Save className="mr-2 h-4 w-4" /> Guardar Acta</>}
                </Button>
            </div>
        )}
      </form>
    </Form>
  );
}

    

