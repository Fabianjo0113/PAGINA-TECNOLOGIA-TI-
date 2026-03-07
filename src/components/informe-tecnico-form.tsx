

"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { useForm, Controller, useFieldArray, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { InformeTecnicoDataSchema, type InformeTecnicoData } from "@/lib/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CalendarIcon, Search, Loader2, Save, ChevronsUpDown, Check, X, Camera, ArrowRight, ArrowLeft } from 'lucide-react';
import Image from 'next/image';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { findPersonalByCedula } from '@/lib/actions/planta-personal';
import { getUserProfile } from '@/lib/actions/users';
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { auth } from "@/lib/firebase";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DatePicker } from "./ui/date-picker";
import { cn } from "@/lib/utils";
import { SignatureField } from './signature-field';
import { Badge } from "./ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./ui/accordion";
import { Progress } from "./ui/progress";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "./ui/alert-dialog";

const formSchema = InformeTecnicoDataSchema.extend({
    eventos: z.record(z.string(), z.boolean().optional()).refine(val => Object.values(val).some(v => v), { message: "Debe seleccionar al menos una forma de evento." }),
    partesAfectadas: z.record(z.string(), z.boolean().optional()).refine(val => Object.values(val).some(v => v), { message: "Debe seleccionar al menos una parte afectada." }),
});


interface InformeTecnicoFormProps {
  initialData?: Partial<InformeTecnicoData>;
  readOnly?: boolean;
  onSubmit?: (data: InformeTecnicoData) => Promise<void>;
  isLoading?: boolean;
}

interface MultiSelectDropdownProps {
  options: string[],
  selected: Record<string, boolean>,
  onToggle: (option: string, isSelected: boolean) => void,
  placeholder: string,
  readOnly?: boolean
}


const MultiSelectDropdown: React.FC<MultiSelectDropdownProps> = ({
  options,
  selected,
  onToggle,
  placeholder,
  readOnly
}) => {
    const [open, setOpen] = useState(false);
    const selectedOptions = Object.keys(selected).filter(key => selected[key]);

    if (readOnly) {
        return (
            <div className="flex flex-wrap gap-1">
                {selectedOptions.length > 0 ? (
                    selectedOptions.map(option => <Badge key={option} variant="secondary">{option}</Badge>)
                ) : (
                    <p className="text-xs text-muted-foreground">No hay selecciones.</p>
                )}
            </div>
        );
    }
    
    return (
        <div className="space-y-2">
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={open}
                        className="w-full justify-between font-normal"
                    >
                        {selectedOptions.length > 0 ? `${selectedOptions.length} seleccionados` : placeholder}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                    <Command>
                        <CommandInput placeholder="Buscar opción..." />
                        <CommandList>
                            <CommandEmpty>No se encontraron resultados.</CommandEmpty>
                            <CommandGroup>
                                {options.map((option) => (
                                    <CommandItem
                                        key={option}
                                        value={option}
                                        onSelect={() => onToggle(option, !selected[option])}
                                    >
                                        <Check className={cn("mr-2 h-4 w-4", selected[option] ? "opacity-100" : "opacity-0")} />
                                        {option}
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>
             <div className="flex flex-wrap gap-1">
                {selectedOptions.map(option => (
                    <Badge key={option} variant="secondary" className="flex items-center gap-1">
                        {option}
                        <button
                            type="button"
                            className="rounded-full hover:bg-muted-foreground/20"
                            onClick={() => onToggle(option, false)}
                        >
                            <X className="h-3 w-3" />
                        </button>
                    </Badge>
                ))}
            </div>
        </div>
    );
};

const defaultFormValues: Partial<InformeTecnicoData> = {
  ciudad: "",
  documentoIdentidad: "",
  nombreTrabajador: "",
  cargoTrabajador: "",
  nombreAuxiliar: "FABIAN JOSE CARBAL GONZALEZ",
  oficinaTrabajo: "",
  tieneActa: null,
  lugarEvento: "",
  eventos: {},
  otroEvento: '',
  descripcion: '',
  partesAfectadas: {},
  otraParteCual: '',
  diagnosticoTecnico: '',
  accionRecomendada: '',
  fotos: [],
  fechaInforme: undefined,
  fechaEntregaEquipo: new Date(),
  fechaHoraEvento: undefined,
};


export function InformeTecnicoForm({ initialData, readOnly = false, onSubmit, isLoading = false }: InformeTecnicoFormProps) {
  const { toast } = useToast();
  const [isSearching, setIsSearching] = useState(false);
  
  const [step, setStep] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isAlertOpen, setIsAlertOpen] = useState(false);
  const [alertInfo, setAlertInfo] = useState({ title: '', description: '' });
  
  const form = useForm<InformeTecnicoData>({
    resolver: zodResolver(formSchema),
    defaultValues: { ...defaultFormValues, ...initialData }
  });

  const { control, handleSubmit: handleHookSubmit, setValue, getValues, watch, trigger, register } = form;

  useEffect(() => {
    form.reset({
      ...defaultFormValues,
      ...initialData,
      fechaInforme: initialData?.fechaInforme ? new Date(initialData.fechaInforme) : new Date(),
      fechaEntregaEquipo: initialData?.fechaEntregaEquipo ? new Date(initialData.fechaEntregaEquipo) : undefined,
      fechaHoraEvento: initialData?.fechaHoraEvento ? new Date(initialData.fechaHoraEvento) : undefined,
    });
  }, [initialData, form]);

  useEffect(() => {
    if (!readOnly && !initialData) {
      const unsubscribe = auth.onAuthStateChanged(async (user) => {
        if (user) {
          const userProfile = await getUserProfile(user.uid);
          if (userProfile) {
            setValue('recibeNombre', userProfile.displayName || user.displayName || '');
            setValue('recibeCargo', userProfile.cargo || '');
          }
        }
      });
      return () => unsubscribe();
    }
  }, [readOnly, initialData, setValue]);

  const handleImageFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      const files = Array.from(event.target.files);
      const filePromises = files.map(file => new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error("Failed to read file as Base64."));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      }));
      Promise.all(filePromises).then(base64Strings => {
        const currentPhotos = getValues('fotos') || [];
        setValue('fotos', [...currentPhotos, ...base64Strings]);
      }).catch(error => {
        toast({ title: "Error", description: "No se pudo cargar una de las imágenes.", variant: "destructive" });
      });
    }
  };

  const eventosList = ["Caída del trabajador", "Caída de objetos sobre el equipo de computo", "Pisadas, choques o golpes al equipo de cómputo", "Atrapamientos del equipo de cómputo", "Sobreesfuerzo sobre las partes del equipo de cómputo", "Exposición o contacto del equipo de cómputo con temperatura extrema", "Exposición o contacto del equipo de cómputo con la electricidad", "Exposición o contacto del equipo de cómputo con líquidos o salpicaduras"];
  const partesAfectadasList = ["Pantalla", "Teclado", "Mouse", "Motherboard", "Procesador", "Puertos USB", "Fuente de poder", "Memoria interna (RAM)", "Disco duro Interno", "Unidad de DVD"];

  const handleSearch = async () => {
    const cedula = getValues("documentoIdentidad");
    if (!cedula) {
      setAlertInfo({ title: "Error", description: "Por favor ingrese un documento de identidad." });
      setIsAlertOpen(true);
      return;
    }
    setIsSearching(true);
    const result = await findPersonalByCedula(cedula);
    setIsSearching(false);
    if (result) {
      setValue("nombreTrabajador", `${result.nombres || ''} ${result.apellidos || ''}`.trim());
      setValue("cargoTrabajador", result.descripcion_cargo || "");
      setValue("oficinaTrabajo", result.nombre_centro_costo || "");
    } else {
        setAlertInfo({ title: "No encontrado", description: "No se encontró ningún usuario con ese documento en la planta de personal." });
        setIsAlertOpen(true);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => { if (event.key === 'Enter') { event.preventDefault(); handleSearch(); } };

  const handleFormSubmit = async (data: InformeTecnicoData) => { if (!onSubmit) return; await onSubmit(data); };
  const horaEvento = watch('horaEvento');

  const handleTimeChange = (part: 'hour' | 'minute', value: string) => {
    const currentTime = horaEvento || '00:00';
    let [currentHour, currentMinute] = currentTime.split(':').map(Number);
    if (part === 'hour') { currentHour = Number(value); } else { currentMinute = Number(value); }
    const newTime = `${String(currentHour).padStart(2, '0')}:${String(currentMinute).padStart(2, '0')}`;
    setValue('horaEvento', newTime, { shouldValidate: true });
  };
  
  const stepsFields: (keyof InformeTecnicoData)[][] = [
    ['ciudad', 'documentoIdentidad', 'nombreTrabajador', 'cargoTrabajador', 'nombreAuxiliar', 'oficinaTrabajo'],
    ['fechaEntregaEquipo', 'tieneActa', 'fechaHoraEvento', 'lugarEvento'],
    ['eventos', 'descripcion'],
    ['partesAfectadas', 'diagnosticoTecnico', 'accionRecomendada'],
    ['entregaFirma', 'recibeFirma']
  ];
  
  const nextStep = async () => {
      const fieldsToValidate = stepsFields[step];
      const isValid = await trigger(fieldsToValidate as any, { shouldFocus: true });
      if (isValid) {
          setStep(prev => Math.min(prev + 1, 3));
      }
  };
  const prevStep = () => setStep(prev => Math.max(prev - 1, 0));

  return (
    <Form {...form}>
      <form onSubmit={handleHookSubmit(handleFormSubmit)} className="space-y-4">
        <Progress value={(step + 1) / 4 * 100} className="w-full h-2" />
        <div className="mt-6">
        {step === 0 && (
          <Card>
            <CardHeader><CardTitle>Paso 1: Información General</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField name="fechaInforme" control={control} render={({ field }) => (<FormItem><FormLabel>Fecha del Informe</FormLabel><DatePicker date={field.value} setDate={field.onChange} disabled={readOnly} /></FormItem>)}/>
                <FormField name="ciudad" control={control} render={({ field }) => (<FormItem><FormLabel>Ciudad</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)}/>
                <FormField name="documentoIdentidad" control={control} render={({ field }) => (<FormItem><FormLabel>Documento Identidad</FormLabel><div className="flex gap-2"><FormControl><Input {...field} disabled={readOnly || isSearching} onKeyDown={handleKeyDown}/></FormControl>{!readOnly && <Button type="button" size="icon" onClick={handleSearch} disabled={isSearching}><Search className="h-4 w-4"/></Button>}</div><FormMessage /></FormItem>)}/>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField name="nombreTrabajador" control={control} render={({ field }) => (<FormItem><FormLabel>Nombre del Trabajador</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)}/>
                <FormField name="cargoTrabajador" control={control} render={({ field }) => (<FormItem><FormLabel>Cargo del Trabajador</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)}/>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField name="nombreAuxiliar" control={control} render={({ field }) => (<FormItem><FormLabel>Nombre del Auxiliar TI</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)}/>
                  <FormField name="oficinaTrabajo" control={control} render={({ field }) => (<FormItem><FormLabel>Oficina de Trabajo</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)}/>
              </div>
            </CardContent>
          </Card>
        )}
        {step === 1 && (
            <Card>
                <CardHeader><CardTitle>Paso 2: Detalles del Equipo y Evento</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                        <FormField name="fechaEntregaEquipo" control={control} render={({ field }) => (<FormItem><FormLabel>Fecha de Entrega de Equipo</FormLabel><DatePicker date={field.value} setDate={field.onChange} disabled={readOnly}/></FormItem>)}/>
                        <FormField name="tieneActa" control={control} render={({ field }) => (<FormItem><FormLabel>¿Tiene Acta de Responsabilidad?</FormLabel><FormControl><div className="flex items-center gap-4 pt-2"><div className="flex items-center gap-2"><Input type="radio" id="acta-si" value="si" checked={field.value === 'si'} onChange={e=>field.onChange(e.target.value)} disabled={readOnly} /><Label htmlFor="acta-si">Sí</Label></div><div className="flex items-center gap-2"><Input type="radio" id="acta-no" value="no" checked={field.value === 'no'} onChange={e=>field.onChange(e.target.value)} disabled={readOnly} /><Label htmlFor="acta-no">No</Label></div></div></FormControl></FormItem>)}/>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                        <FormField name="fechaHoraEvento" control={control} render={({ field }) => (<FormItem><FormLabel>Fecha y Hora del Evento</FormLabel><div className="flex gap-2"><DatePicker date={field.value} setDate={field.onChange} disabled={readOnly}/><div className="flex items-center gap-1">{readOnly ? <Input value={horaEvento || ''} disabled className="h-10 text-sm" /> : (<><Select value={horaEvento?.split(':')[0] || '00'} onValueChange={(h) => handleTimeChange('hour', h)}><SelectTrigger className="w-auto h-10 text-sm"><SelectValue /></SelectTrigger><SelectContent>{Array.from({ length: 24 }, (_, i) => <SelectItem key={i} value={String(i).padStart(2, '0')}>{String(i).padStart(2, '0')}</SelectItem>)}</SelectContent></Select><span className="font-bold">:</span><Select value={horaEvento?.split(':')[1] || '00'} onValueChange={(m) => handleTimeChange('minute', m)}><SelectTrigger className="w-auto h-10 text-sm"><SelectValue /></SelectTrigger><SelectContent>{Array.from({ length: 60 }, (_, i) => <SelectItem key={i} value={String(i).padStart(2, '0')}>{String(i).padStart(2, '0')}</SelectItem>)}</SelectContent></Select></>)}</div></div></FormItem>)}/>
                        <FormField name="lugarEvento" control={control} render={({ field }) => (<FormItem><FormLabel>Lugar del Evento</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)}/>
                    </div>
                </CardContent>
            </Card>
        )}
         {step === 2 && (
            <Card>
                <CardHeader><CardTitle>Paso 3: Causa y Descripción del Evento</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                     <FormField name="eventos" control={control} render={({ field }) => (<FormItem><FormLabel>Forma del evento (Seleccione una o más opciones)</FormLabel><MultiSelectDropdown options={eventosList} selected={watch('eventos') || {}} onToggle={(option, isSelected) => setValue('eventos', { ...getValues('eventos'), [option]: isSelected })} placeholder="Seleccionar causas..." readOnly={readOnly} /></FormItem>)}/>
                    <FormField name="otroEvento" control={control} render={({ field }) => (<FormItem><FormLabel>Otro Evento (Especifique)</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl></FormItem>)}/>
                    <FormField name="descripcion" control={control} render={({ field }) => (<FormItem><FormLabel>Descripción detallada de cómo ocurrió el evento</FormLabel><FormControl><Textarea {...field} rows={4} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)}/>
                </CardContent>
            </Card>
         )}
        {step === 3 && (
            <>
            <Card>
                <CardHeader><CardTitle>Paso 4: Diagnóstico y Evidencias</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                    <FormField name="partesAfectadas" control={control} render={({ field }) => (<FormItem><FormLabel>Partes del equipo afectadas</FormLabel><MultiSelectDropdown options={partesAfectadasList} selected={watch('partesAfectadas') || {}} onToggle={(option, isSelected) => setValue('partesAfectadas', { ...getValues('partesAfectadas'), [option]: isSelected })} placeholder="Seleccionar partes..." readOnly={readOnly}/></FormItem>)}/>
                    <FormField name="otraParteCual" control={control} render={({ field }) => (<FormItem><FormLabel>Otra Parte Afectada (Especifique)</FormLabel><FormControl><Input {...field} disabled={readOnly}/></FormControl></FormItem>)}/>
                    <FormField name="diagnosticoTecnico" control={control} render={({ field }) => (<FormItem><FormLabel>Diagnóstico Técnico Detallado</FormLabel><FormControl><Textarea {...field} rows={4} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)}/>
                    <FormField name="accionRecomendada" control={control} render={({ field }) => (<FormItem><FormLabel>Acción Recomendada</FormLabel><FormControl><Textarea {...field} rows={4} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)}/>
                    {!readOnly && (<div className="pt-2"><Label htmlFor="fotos-upload" className="flex items-center gap-2 justify-center w-full border-2 border-dashed rounded-lg p-6 cursor-pointer hover:bg-muted"><Camera className="h-8 w-8 text-muted-foreground"/><span>Adjuntar Fotos</span></Label><Input id="fotos-upload" type="file" multiple accept="image/*" onChange={handleImageFileChange} className="hidden" /></div>)}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{(watch('fotos') || []).map((foto, index) => (<div key={index} className="relative group aspect-square"><Image src={foto} alt={`Evidencia ${index + 1}`} fill className="object-cover rounded-md border" />{!readOnly && <Button type="button" variant="destructive" size="icon" className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100" onClick={() => { const current = getValues('fotos') || []; setValue('fotos', current.filter((_, i) => i !== index)); }}><Trash2 className="h-4 w-4"/></Button>}</div>))}</div>
                </CardContent>
            </Card>
            <Card>
                <CardHeader><CardTitle>Firmas</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <SignatureField
                        label="Entrega:"
                        nameFieldName="entregaNombre"
                        ccFieldName="entregaCargo"
                        signatureFieldName="entregaFirma"
                        isReadOnly={readOnly}
                        initialSignature={initialData?.entregaFirma}
                        control={control}
                    />
                    <SignatureField
                        label="Recibe:"
                        nameFieldName="recibeNombre"
                        ccFieldName="recibeCargo"
                        signatureFieldName="recibeFirma"
                        isReadOnly={readOnly}
                        initialSignature={initialData?.recibeFirma}
                        control={control}
                    />
                </CardContent>
            </Card>
            </>
        )}
        </div>

        <div className="flex justify-between mt-8">
            <Button type="button" variant="outline" onClick={prevStep} disabled={step === 0}>
                <ArrowLeft className="mr-2 h-4 w-4"/>
                Anterior
            </Button>
            {step < 3 ? (
                <Button type="button" onClick={nextStep}>
                    Siguiente <ArrowRight className="ml-2 h-4 w-4"/>
                </Button>
            ) : (
                !readOnly && <Button size="lg" type="submit" disabled={isLoading}>{isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}Guardar Informe</Button>
            )}
        </div>
        <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{alertInfo.title}</AlertDialogTitle>
                    <AlertDialogDescription>
                        {alertInfo.description}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogAction onClick={() => setIsAlertOpen(false)}>Cerrar</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
      </form>
    </Form>
  );
}
