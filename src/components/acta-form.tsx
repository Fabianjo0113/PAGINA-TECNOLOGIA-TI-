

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
import { Eye, Save, Trash2, CalendarIcon, PlusCircle, Loader2, Search, Check, Upload, Star } from 'lucide-react';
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';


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
            className="w-full max-w-5xl shadow-2xl rounded-lg bg-white"
          >
             {readOnly && (
              <div className="relative">
                <div
                  className="h-[120px] w-full bg-cover bg-no-repeat bg-top relative"
                  style={{ backgroundImage: `url('https://i.ibb.co/DZ4D1TL/ECABEZADO.png')` }}
                >
                </div>
                <div className="p-1 text-center font-bold text-xs bg-gray-100 border-b border-t border-gray-300">
                    FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS
                </div>
              </div>
            )}
            <CardContent className="p-3 md:p-6 space-y-3">
              <section className="grid grid-cols-12 gap-x-2 text-xs">
                    {/* LEFT COLUMN */}
                    <div className="col-span-5">
                        <div className="grid grid-cols-[1fr_2fr] border border-black">
                            <div className={cn("row-span-2 border-r border-black flex items-center justify-center font-semibold p-1", readOnly ? "bg-transparent text-black" : "bg-gray-200")}>
                                FECHA
                            </div>
                            <div className="grid grid-cols-3">
                                <div className={cn("border-r border-black text-center font-semibold p-1", readOnly ? "bg-transparent text-black" : "bg-gray-200")}>AÑO</div>
                                <div className={cn("border-r border-black text-center font-semibold p-1", readOnly ? "bg-transparent text-black" : "bg-gray-200")}>MES</div>
                                <div className={cn("text-center font-semibold p-1", readOnly ? "bg-transparent text-black" : "bg-gray-200")}>DIA</div>
                            </div>
                            <div className="grid grid-cols-3 min-h-[28px] border-t border-black">
                                {readOnly ? (
                                    <>
                                        <div className="border-r border-black text-center p-1 flex justify-center items-center">{form.getValues('fechaMantenimiento') ? format(new Date(form.getValues('fechaMantenimiento')), "yyyy") : ''}</div>
                                        <div className="border-r border-black text-center p-1 flex justify-center items-center">{form.getValues('fechaMantenimiento') ? format(new Date(form.getValues('fechaMantenimiento')), "MM") : ''}</div>
                                        <div className="text-center p-1 flex justify-center items-center">{form.getValues('fechaMantenimiento') ? format(new Date(form.getValues('fechaMantenimiento')), "dd") : ''}</div>
                                    </>
                                ) : (
                                    <div className="col-span-3">
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <Button variant={"outline"} className="w-full h-full justify-start text-left font-normal border-0 rounded-none bg-transparent hover:bg-transparent p-1">
                                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                                    {form.watch('fechaMantenimiento') ? format(new Date(form.watch('fechaMantenimiento')), "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-auto p-0">
                                                <Calendar mode="single" selected={form.watch('fechaMantenimiento')} onSelect={(date) => form.setValue('fechaMantenimiento', date as Date)} initialFocus />
                                            </PopoverContent>
                                        </Popover>
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="grid grid-cols-[1fr_2fr] border border-t-0 border-black min-h-[28px]">
                            <div className={cn("border-r border-black flex items-center justify-center font-semibold p-1", readOnly ? "bg-transparent text-black" : "bg-gray-200")}>
                                Semestre
                            </div>
                            <div className="flex items-start">
                                <FormField control={form.control} name="semestre" render={({ field }) => (
                                    readOnly ? <p className="p-1 w-full">{field.value || 'N/A'}</p> : <Input {...field} value={field.value || ''} className="w-full h-full p-1 border-0 rounded-none bg-transparent focus-visible:ring-0"/>
                                )}/>
                            </div>
                        </div>
                    </div>
                    {/* RIGHT COLUMN */}
                    <div className="col-span-7">
                        <div className="grid grid-cols-12 border border-black min-h-[28px]">
                            <div className={cn("col-span-3 border-r border-black flex items-center font-semibold p-1", readOnly ? "bg-transparent text-black" : "bg-gray-200")}>Nombre de Usuario:</div>
                            <div className="col-span-6 border-r border-black flex items-start">
                                <FormField control={form.control} name="nombreUsuario" render={({ field }) => (
                                    readOnly ? <p className="p-1 w-full">{field.value || 'N/A'}</p> : <Input {...field} value={field.value || ''} className="w-full h-full p-1 border-0 rounded-none bg-transparent focus-visible:ring-0"/>
                                )}/>
                            </div>
                            <div className={cn("col-span-1 border-r border-black flex items-center font-semibold p-1", readOnly ? "bg-transparent text-black" : "bg-gray-200")}>Cédula:</div>
                            <div className="col-span-2 flex items-start">
                                <FormField control={form.control} name="cedula" render={({ field }) => (
                                    readOnly ? <p className="p-1 w-full">{field.value || 'N/A'}</p> : <Input {...field} value={field.value || ''} className="w-full h-full p-1 border-0 rounded-none bg-transparent focus-visible:ring-0"/>
                                )}/>
                            </div>
                        </div>
                        <div className="grid grid-cols-12 border border-t-0 border-black min-h-[28px]">
                            <div className={cn("col-span-3 border-r border-black flex items-center font-semibold p-1", readOnly ? "bg-transparent text-black" : "bg-gray-200")}>Cargo:</div>
                            <div className="col-span-7 border-r border-black flex items-start">
                                <FormField control={form.control} name="cargo" render={({ field }) => (
                                    readOnly ? <p className="p-1 w-full">{field.value || 'N/A'}</p> : <Input {...field} value={field.value || ''} className="w-full h-full p-1 border-0 rounded-none bg-transparent focus-visible:ring-0"/>
                                )}/>
                            </div>
                            <div className={cn("col-span-1 border-r border-black flex items-center font-semibold p-1", readOnly ? "bg-transparent text-black" : "bg-gray-200")}>Nivel:</div>
                            <div className="col-span-1 flex items-start">
                                <FormField control={form.control} name="nivel" render={({ field }) => (
                                    readOnly ? <p className="p-1 w-full">{field.value || 'N/A'}</p> : <Input {...field} value={field.value || ''} className="w-full h-full p-1 border-0 rounded-none bg-transparent focus-visible:ring-0"/>
                                )}/>
                            </div>
                        </div>
                        <div className="grid grid-cols-12 border border-t-0 border-black min-h-[28px]">
                            <div className={cn("col-span-3 border-r border-black flex items-center font-semibold p-1", readOnly ? "bg-transparent text-black" : "bg-gray-200")}>Sede:</div>
                            <div className="col-span-4 border-r border-black flex items-start">
                                <FormField control={form.control} name="sede" render={({ field }) => (
                                    readOnly ? <p className="p-1 w-full">{field.value || 'N/A'}</p> : <Input {...field} value={field.value || ''} className="w-full h-full p-1 border-0 rounded-none bg-transparent focus-visible:ring-0"/>
                                )}/>
                            </div>
                            <div className={cn("col-span-1 border-r border-black flex items-center font-semibold p-1", readOnly ? "bg-transparent text-black" : "bg-gray-200")}>Piso:</div>
                            <div className="col-span-1 border-r border-black flex items-start">
                                <FormField control={form.control} name="piso" render={({ field }) => (
                                    readOnly ? <p className="p-1 w-full">{field.value || 'N/A'}</p> : <Input {...field} value={field.value || ''} className="w-full h-full p-1 border-0 rounded-none bg-transparent focus-visible:ring-0"/>
                                )}/>
                            </div>
                            <div className={cn("col-span-1 border-r border-black flex items-center font-semibold p-1", readOnly ? "bg-transparent text-black" : "bg-gray-200")}>Tel:</div>
                            <div className="col-span-2 flex items-start">
                                <FormField control={form.control} name="tel" render={({ field }) => (
                                    readOnly ? <p className="p-1 w-full">{field.value || 'N/A'}</p> : <Input {...field} value={field.value || ''} className="w-full h-full p-1 border-0 rounded-none bg-transparent focus-visible:ring-0"/>
                                )}/>
                            </div>
                        </div>
                    </div>
                </section>

              <div className="space-y-0">
                <section className={cn("border border-black", readOnly ? "bg-transparent" : "bg-white")}>
                  <h2 className={cn("text-center font-semibold p-1.5 rounded-sm text-sm border-b border-black", readOnly ? "bg-transparent text-black" : "bg-gray-200")}>Datos del Equipo y dispositivos</h2>
                  
                  {!readOnly && (
                      <div className="flex flex-wrap items-center gap-2 p-2 border-b border-black">
                          <Select onValueChange={(value: typeof EquiposEnum[number]) => setSelectedEquipo(value)} value={selectedEquipo}>
                              <SelectTrigger className="w-full sm:w-[280px] h-8 text-xs">
                                  <SelectValue placeholder="Seleccione un tipo de equipo para agregar" />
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
                          <Button type="button" onClick={() => { if (selectedEquipo) { append({ tipo: selectedEquipo, modelo: '', serial: '', placa: '' }); } }} disabled={!selectedEquipo} className="h-8 text-xs">
                              <PlusCircle className="mr-2 h-4 w-4" /> Agregar Equipo
                          </Button>
                      </div>
                  )}

                  <div className="overflow-x-auto">
                      <Table className="min-w-full border-collapse text-xs">
                           <TableBody>
                              {fields.map((field, index) => (
                                  <TableRow key={field.id} className="[&_td]:p-0 border-b border-black last:border-b-0">
                                      <TableCell className="font-semibold border-r border-black w-[120px] p-1">{field.tipo.replace(/_/g, ' ')}:</TableCell>
                                      <TableCell className="border-r border-black">
                                        <div className="flex items-center">
                                            <span className="p-1 font-semibold shrink-0">Modelo:</span>
                                            {readOnly ? <span className="p-1">{form.getValues(`equipos.${index}.modelo`) || ''}</span> : 
                                                <FormField control={form.control} name={`equipos.${index}.modelo`} render={({ field: formField }) => (<Input {...formField} value={formField.value || ''} className="flex-grow h-full p-1 border-0 rounded-none bg-transparent focus-visible:ring-0"/>)} />
                                            }
                                        </div>
                                      </TableCell>
                                      <TableCell className="border-r border-black">
                                         <div className="flex items-center">
                                            <span className="p-1 font-semibold shrink-0">Serial:</span>
                                            {readOnly ? <span className="p-1">{form.getValues(`equipos.${index}.serial`) || ''}</span> :
                                                <div className="flex items-center gap-1 flex-grow">
                                                    <FormField control={form.control} name={`equipos.${index}.serial`} render={({ field: formField }) => (<Input {...formField} value={formField.value || ''} disabled={isSearchingSerial} className="flex-grow h-full p-1 border-0 rounded-none bg-transparent focus-visible:ring-0"/>)} />
                                                    <Button type="button" variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={() => handleSearchBySerial(index)} disabled={isSearchingSerial} title="Buscar datos por serial">
                                                        {isSearchingSerial ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                                                    </Button>
                                                </div>
                                            }
                                        </div>
                                      </TableCell>
                                      <TableCell>
                                        <div className="flex items-center">
                                           <span className="p-1 font-semibold shrink-0">Placa:</span>
                                           {readOnly ? <span className="p-1">{form.getValues(`equipos.${index}.placa`) || ''}</span> :
                                              <FormField control={form.control} name={`equipos.${index}.placa`} render={({ field: formField }) => (<Input {...formField} value={formField.value || ''} className="flex-grow h-full p-1 border-0 rounded-none bg-transparent focus-visible:ring-0"/>)} />
                                          }
                                          {!readOnly && (
                                              <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} className="h-6 w-6 ml-auto">
                                                  <Trash2 className="h-4 w-4 text-destructive" />
                                              </Button>
                                          )}
                                        </div>
                                      </TableCell>
                                  </TableRow>
                              ))}
                              {fields.length === 0 && (
                                  <TableRow>
                                      <TableCell colSpan={4} className="text-center text-muted-foreground h-24">
                                          No se han agregado equipos.
                                      </TableCell>
                                  </TableRow>
                              )}
                          </TableBody>
                      </Table>
                  </div>
                </section>
                
                <section className={cn("border-x border-b border-black text-xs", readOnly ? "bg-transparent" : "bg-white")}>
                    <table className="w-full border-collapse">
                        <thead>
                            <tr className={cn(readOnly ? "bg-transparent text-black" : "bg-gray-200")}>
                                <th colSpan={ComponentesEnum.length} className="text-center font-semibold p-1.5 border-b border-black">Componentes</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                {ComponentesEnum.map(comp => (
                                    <td key={comp} className="text-center border-r last:border-r-0 border-black p-1">
                                        <FormField
                                            control={form.control}
                                            name={`componentes.${comp}` as any}
                                            render={({ field }) => (
                                                <FormItem className="flex items-center justify-center gap-2">
                                                    <FormLabel className="text-xs font-normal">{comp}</FormLabel>
                                                    {readOnly ? (
                                                        <div className={`h-4 w-4 flex items-center justify-center border rounded-sm ${field.value ? 'bg-primary border-primary' : 'border-input'}`}>
                                                            {field.value && <Check className="h-3 w-3 text-primary-foreground" />}
                                                        </div>
                                                    ) : (
                                                        <FormControl>
                                                            <Checkbox
                                                                checked={!!field.value}
                                                                onCheckedChange={field.onChange}
                                                                id={`componente-${comp}`}
                                                            />
                                                        </FormControl>
                                                    )}
                                                </FormItem>
                                            )}
                                        />
                                    </td>
                                ))}
                            </tr>
                        </tbody>
                    </table>
                    <FormField control={form.control} name="novedadEncontrada" render={({ field }) => (
                        <div className="flex items-start border-t border-black">
                            <FormLabel htmlFor="novedadEncontradaTextarea" className="font-semibold p-1 shrink-0">NOVEDAD ENCONTRADA:</FormLabel>
                            {readOnly ? (
                                <div className="p-1 min-h-[28px] whitespace-pre-wrap flex-grow">{field.value || ''}</div>
                            ) : (
                                <Textarea
                                id="novedadEncontradaTextarea" 
                                {...field} 
                                value={field.value || ''} 
                                className="flex-grow p-1 min-h-[28px] resize-none border-0 rounded-none focus-visible:ring-0" 
                                onInput={(e) => autoGrowTextarea(e.currentTarget as HTMLTextAreaElement)}
                                />
                            )}
                        </div>
                    )} />
                </section>
              </div>

              <TaskTableComponent title="HARDWARE - SOFTWARE" tasks={hardwareSoftwareTasksList} form={form} fieldNamePrefix="hardwareSoftwareTasks" readOnly={readOnly} />

              <TaskTableComponent title="CONECTIVIDAD - DATACENTER" tasks={conectividadTasksList} form={form} fieldNamePrefix="conectividadTasks" readOnly={readOnly} />
              <TaskTableComponent title="CAPACITACION Y ORIENTACION" tasks={capacitacionTasksList} form={form} fieldNamePrefix="capacitacionTasks" readOnly={readOnly} />
              <TaskTableComponent title="EVIDENCIAS" tasks={evidenciasTasksList} form={form} fieldNamePrefix="evidenciasTasks" readOnly={readOnly} />
              
              <div className="space-y-3">
                <div className="prevent-split">
                  <FormField control={form.control} name="observaciones" render={({ field }) => (
                    <section className={cn("border border-black", readOnly ? "bg-transparent" : "bg-white")}>
                      <h2 className={cn("text-left font-semibold p-1.5 rounded-sm text-sm border-b border-black", readOnly ? "bg-transparent text-black" : "bg-gray-200")}>OBSERVACIONES</h2>
                      {readOnly ? (
                        <div className="mt-1 text-xs min-h-[36px] p-2 whitespace-pre-wrap">{field.value || 'N/A'}</div>
                      ) : (
                        <FormControl>
                          <Textarea id="observacionesTextarea" {...field} value={field.value || ''} className="mt-1 text-xs min-h-[36px] resize-none border-0 rounded-none focus-visible:ring-0"
                            onInput={(e) => autoGrowTextarea(e.currentTarget as HTMLTextAreaElement)}
                          />
                        </FormControl>
                      )}
                    </section>
                  )} />
                </div>
                
                 {/* Satisfaction Survey Section */}
                <section className={cn("border border-black prevent-split", readOnly ? "bg-transparent" : "bg-white")}>
                  <h2 className={cn("text-center font-semibold p-1.5 rounded-sm text-sm border-b border-black", readOnly ? "bg-transparent text-black" : "bg-gray-200")}>ENCUESTA DE SATISFACCIÓN</h2>
                  <div className="p-2 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField control={form.control} name="satisfaccion.resuelto" render={({ field }) => (
                        <FormItem><FormLabel>¿El servicio de mantenimiento resolvió su problema o solicitud?</FormLabel>
                          <FormControl><RadioGroup onValueChange={field.onChange} value={field.value} className="flex gap-4 pt-2" disabled={readOnly}>
                            <FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="si" /></FormControl><FormLabel className="font-normal">Sí</FormLabel></FormItem>
                            <FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="no" /></FormControl><FormLabel className="font-normal">No</FormLabel></FormItem>
                          </RadioGroup></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="satisfaccion.tiempoRespuesta" render={({ field }) => (
                        <FormItem><FormLabel>¿El tiempo de respuesta fue adecuado?</FormLabel>
                          <FormControl><RadioGroup onValueChange={field.onChange} value={field.value} className="flex gap-4 pt-2" disabled={readOnly}>
                             <FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="si" /></FormControl><FormLabel className="font-normal">Sí</FormLabel></FormItem>
                            <FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="no" /></FormControl><FormLabel className="font-normal">No</FormLabel></FormItem>
                          </RadioGroup></FormControl><FormMessage /></FormItem>
                      )} />
                    </div>

                    <FormField control={form.control} name="satisfaccion.calidad" render={({ field }) => (
                      <FormItem>
                        <FormLabel>¿Cómo calificaría la calidad del servicio recibido?</FormLabel>
                        <FormControl>
                          <div className="flex items-center gap-2">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={cn(
                                  "h-6 w-6 cursor-pointer",
                                  (field.value || 0) >= star ? "text-yellow-400 fill-yellow-400" : "text-gray-300",
                                  readOnly && "cursor-default"
                                )}
                                onClick={() => !readOnly && field.onChange(star)}
                              />
                            ))}
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />

                    <FormField control={form.control} name="satisfaccion.comentarios" render={({ field }) => (
                      <FormItem><FormLabel>Comentarios adicionales</FormLabel><FormControl>
                        {readOnly ? <p className="text-sm p-2 border rounded-md min-h-[40px]">{field.value || 'N/A'}</p> : <Textarea placeholder="Sus comentarios nos ayudan a mejorar..." {...field} />}
                      </FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                </section>

                <section className={cn("border border-black prevent-split", readOnly ? "bg-transparent" : "bg-white")}>
                  <div className="space-y-2 p-2">
                    <div className="grid grid-cols-[150px_1fr_1fr] items-stretch gap-2">
                      <div className={cn("p-2 rounded-md font-semibold text-sm flex items-center justify-center border border-black", readOnly ? "bg-transparent text-black" : "bg-gray-100")}>
                        <span className="text-center">Recibí a conformidad:</span>
                      </div>
                      <div className="border border-black rounded-md p-1">
                        <FormField control={form.control} name="firmaRecibiNombre" render={({ field }) => (readOnly ? <p className="h-full text-xs p-2">{field.value || 'N/A'}</p> : <Input placeholder="Nombre Completo" {...field} value={field.value || ''} className="h-full text-xs w-full border-0 focus-visible:ring-0 focus-visible:ring-offset-0 bg-transparent"/>)} />
                      </div>
                      <div className="border border-black rounded-md p-1 flex flex-col items-center justify-center">
                        {readOnly ? (
                          initialData?.firmaRecibiFirma ? <Image src={initialData.firmaRecibiFirma} alt="Firma Recibí" width={280} height={60} className="object-contain bg-white max-h-full" /> : <p className="text-xs text-muted-foreground p-2">No hay firma.</p>
                        ) : (
                          <Tabs defaultValue="draw" onValueChange={(v) => setRecibiSignatureMethod(v as any)} className="w-full">
                            <TabsList className="grid w-full grid-cols-2 h-8">
                              <TabsTrigger value="draw" className="text-xxs px-1">Dibujar</TabsTrigger>
                              <TabsTrigger value="upload" className="text-xxs px-1">Subir</TabsTrigger>
                            </TabsList>
                            <TabsContent value="draw" className="mt-1">
                              <SignatureCanvas ref={recibiSignatureCanvasRef} width={300} height={40} className="rounded-md" initialDataURL={initialData?.firmaRecibiFirma}/>
                              <div className="flex justify-center gap-2 mt-1"><Button type="button" variant="outline" size="sm" onClick={handleRecibiClear}><Trash2 className="mr-1 h-3 w-3" /> Limpiar</Button></div>
                            </TabsContent>
                            <TabsContent value="upload" className="mt-1 flex items-center justify-center h-[60px] bg-gray-50 rounded-md">
                                {uploadedRecibiSignature ? (
                                    <Image src={uploadedRecibiSignature} alt="Firma Recibido" width={200} height={50} className="object-contain" />
                                ) : (
                                    <Button type="button" variant="outline" onClick={() => recibiFileInputRef.current?.click()}>
                                        <Upload className="mr-2 h-4 w-4" /> Subir
                                    </Button>
                                )}
                                <input type="file" ref={recibiFileInputRef} className="hidden" accept="image/png, image/jpeg" onChange={(e) => handleFileUpload(e, setUploadedRecibiSignature)} />
                            </TabsContent>
                          </Tabs>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-[150px_1fr_1fr] items-stretch gap-2">
                        <div className={cn("p-2 rounded-md font-semibold text-sm flex items-center justify-center border border-black", readOnly ? "bg-transparent text-black" : "bg-gray-100")}>
                            <span className="text-center">Entrega a conformidad:</span>
                        </div>
                        <div className="border border-black rounded-md p-1">
                            <FormField control={form.control} name="firmaEntregaNombre" render={({ field }) => (readOnly ? <p className="h-full text-xs p-2">{field.value || 'N/A'}</p> : <Input placeholder="Nombre Completo" {...field} value={field.value || ''} className="h-full text-xs w-full border-0 focus-visible:ring-0 focus-visible:ring-offset-0 bg-transparent"/>)} />
                        </div>
                        <div className="border border-black rounded-md p-1 flex flex-col items-center justify-center">
                            {readOnly ? (
                                initialData?.firmaEntregaFirma ? <Image src={initialData.firmaEntregaFirma} alt="Firma Entrega" width={280} height={60} className="object-contain bg-white max-h-full" /> : <p className="text-xs text-muted-foreground p-2">No hay firma.</p>
                            ) : (
                              <Tabs defaultValue="draw" onValueChange={(v) => setEntregaSignatureMethod(v as any)} className="w-full">
                                <TabsList className="grid w-full grid-cols-2 h-8">
                                  <TabsTrigger value="draw" className="text-xxs px-1">Dibujar</TabsTrigger>
                                  <TabsTrigger value="upload" className="text-xxs px-1">Subir</TabsTrigger>
                                </TabsList>
                                <TabsContent value="draw" className="mt-1">
                                  <SignatureCanvas ref={entregaSignatureCanvasRef} width={300} height={40} className="rounded-md" initialDataURL={initialData?.firmaEntregaFirma}/>
                                  <div className="flex justify-center gap-2 mt-1"><Button type="button" variant="outline" size="sm" onClick={handleEntregaClear}><Trash2 className="mr-1 h-3 w-3" /> Limpiar</Button></div>
                                </TabsContent>
                                <TabsContent value="upload" className="mt-1 flex items-center justify-center h-[60px] bg-gray-50 rounded-md">
                                    {uploadedEntregaSignature ? (
                                        <Image src={uploadedEntregaSignature} alt="Firma Entregado" width={200} height={50} className="object-contain" />
                                    ) : (
                                        <Button type="button" variant="outline" onClick={() => entregaFileInputRef.current?.click()}>
                                            <Upload className="mr-2 h-4 w-4" /> Subir
                                        </Button>
                                    )}
                                    <input type="file" ref={entregaFileInputRef} className="hidden" accept="image/png, image/jpeg" onChange={(e) => handleFileUpload(e, setUploadedEntregaSignature)} />
                                </TabsContent>
                              </Tabs>
                            )}
                        </div>
                    </div>
                  </div>
                </section>
              </div>
              
              <div className="flex justify-center items-center border-t border-gray-400 mt-4 pt-2">
                <Image src="https://i.ibb.co/4w1zvJKL/pie-de-pagina.png" alt="Pie de página" width={1200} height={60} className="w-full object-contain" />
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

            </CardContent>
          </Card>
        </div>
      </form>
    </Form>
  );
}
