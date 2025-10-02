
"use client";

import React, { useRef, useState, useEffect } from "react";
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { InformeTecnicoDataSchema, type InformeTecnicoData } from "@/lib/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CalendarIcon, Search, Loader2, Save, ChevronsUpDown, Check, X, Camera, Image as ImageIcon } from "lucide-react";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { findInventarioByCedula, getInventarioEquipos, getUserProfile } from "@/app/actions";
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


export function InformeTecnicoForm({ initialData, readOnly = false, onSubmit, isLoading = false }: InformeTecnicoFormProps) {
  const { toast } = useToast();
  const [isSearching, setIsSearching] = useState(false);
  
  const [isFechaInformeOpen, setIsFechaInformeOpen] = useState(false);
  const [isFechaEntregaOpen, setIsFechaEntregaOpen] = useState(false);
  const [isFechaEventoOpen, setIsFechaEventoOpen] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [municipios, setMunicipios] = useState<{ label: string; value: string }[]>([]);

  const form = useForm<InformeTecnicoData>({
    resolver: zodResolver(InformeTecnicoDataSchema),
    defaultValues: {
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
      horaEvento: '',
      descripcion: '',
      partesAfectadas: {},
      otraParteCual: '',
      diagnosticoTecnico: '',
      accionRecomendada: '',
      fotos: [],
      ...initialData,
      fechaInforme: initialData?.fechaInforme ? new Date(initialData.fechaInforme) : new Date(),
      fechaEntregaEquipo: initialData?.fechaEntregaEquipo ? new Date(initialData.fechaEntregaEquipo) : undefined,
      fechaHoraEvento: initialData?.fechaHoraEvento ? new Date(initialData.fechaHoraEvento) : undefined,
    }
  });

  const { control, handleSubmit: handleHookSubmit, setValue, getValues, watch } = form;

  useEffect(() => {
    async function fetchMunicipios() {
      const inventario = await getInventarioEquipos();
      const uniqueMunicipios = [...new Set(inventario.map(item => item.ubicacion).filter(Boolean))] as string[];
      setMunicipios(uniqueMunicipios.sort().map(m => ({ label: m, value: m })));
    }
    if (!readOnly) {
      fetchMunicipios();
    }
  }, [readOnly]);
  
  useEffect(() => {
    // Autofill receiver info if creating a new form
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
      const filePromises = files.map(file => {
        return new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            if (typeof reader.result === 'string') {
              resolve(reader.result);
            } else {
              reject(new Error("Failed to read file as Base64."));
            }
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      });

      Promise.all(filePromises).then(base64Strings => {
        const currentPhotos = getValues('fotos') || [];
        setValue('fotos', [...currentPhotos, ...base64Strings]);
      }).catch(error => {
        console.error("Error reading files:", error);
        toast({ title: "Error", description: "No se pudo cargar una de las imágenes.", variant: "destructive" });
      });
    }
  };

  const eventosList = [
    "Caída del trabajador",
    "Caída de objetos sobre el equipo de computo",
    "Pisadas, choques o golpes al equipo de cómputo",
    "Atrapamientos del equipo de cómputo",
    "Sobreesfuerzo sobre las partes del equipo de cómputo",
    "Exposición o contacto del equipo de cómputo con temperatura extrema",
    "Exposición o contacto del equipo de cómputo con la electricidad",
    "Exposición o contacto del equipo de cómputo con líquidos o salpicaduras",
  ];

  const partesAfectadasList = [
    "Pantalla", "Teclado", "Mouse", "Motherboard", "Procesador", 
    "Puertos USB", "Fuente de poder", "Memoria interna (RAM)", 
    "Disco duro Interno", "Unidad de DVD"
  ];
  
  const handleSearch = async () => {
    const cedula = getValues("documentoIdentidad");
    if (!cedula) {
      toast({ title: "Error", description: "Por favor ingrese un documento de identidad.", variant: "destructive" });
      return;
    }
    
    setIsSearching(true);
    const result = await findInventarioByCedula(cedula);
    setIsSearching(false);
    
    if (result) {
      const nombreCompleto = result.responsable || "";
      const cargo = result.cargo || "";

      setValue("nombreTrabajador", nombreCompleto);
      setValue("cargoTrabajador", cargo);
      setValue("oficinaTrabajo", result.ubicacion || "");
      
      setValue("entregaNombre", nombreCompleto);
      setValue("entregaCargo", cargo);
      
      toast({ title: "Éxito", description: "Datos del usuario cargados desde el inventario." });
    } else {
      toast({ title: "No encontrado", description: "No se encontró ningún usuario con ese documento en el inventario.", variant: "destructive" });
    }
  };
  
  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleSearch();
    }
  };

  const handleFormSubmit = async (data: InformeTecnicoData) => {
    if (!onSubmit) return;
    await onSubmit(data);
  };
  
  const horaEvento = watch('horaEvento');

  const handleTimeChange = (part: 'hour' | 'minute', value: string) => {
    const currentTime = horaEvento || '00:00';
    let [currentHour, currentMinute] = currentTime.split(':').map(Number);

    if (part === 'hour') {
      currentHour = Number(value);
    } else {
      currentMinute = Number(value);
    }
    
    const newTime = `${String(currentHour).padStart(2, '0')}:${String(currentMinute).padStart(2, '0')}`;
    setValue('horaEvento', newTime, { shouldValidate: true });
  };


  return (
    <Form {...form}>
      <form onSubmit={handleHookSubmit(handleFormSubmit)} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Información General</CardTitle>
            <CardDescription>Detalles básicos del informe y del trabajador.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField name="fechaInforme" control={control} render={({ field }) => (
                    <FormItem><FormLabel>Fecha del Informe</FormLabel>
                      <DatePicker date={field.value} setDate={field.onChange} isOpen={isFechaInformeOpen} setIsOpen={setIsFechaInformeOpen} disabled={readOnly} />
                    </FormItem>
                )}/>
                <FormField name="ciudad" control={control} render={({ field }) => (
                    <FormItem><FormLabel>Ciudad</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>
                )}/>
                 <FormField name="documentoIdentidad" control={control} render={({ field }) => (
                    <FormItem><FormLabel>Documento Identidad</FormLabel>
                        <div className="flex gap-2">
                            <FormControl><Input {...field} disabled={readOnly || isSearching} onKeyDown={handleKeyDown}/></FormControl>
                            {!readOnly && <Button type="button" size="icon" onClick={handleSearch} disabled={isSearching}><Search className="h-4 w-4"/></Button>}
                        </div>
                    <FormMessage /></FormItem>
                )}/>
            </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <FormField name="nombreTrabajador" control={control} render={({ field }) => (
                    <FormItem><FormLabel>Nombre del Trabajador</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>
                )}/>
                <FormField name="cargoTrabajador" control={control} render={({ field }) => (
                    <FormItem><FormLabel>Cargo del Trabajador</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>
                )}/>
             </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField name="nombreAuxiliar" control={control} render={({ field }) => (
                    <FormItem><FormLabel>Nombre del Auxiliar TI</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>
                )}/>
                <FormField name="oficinaTrabajo" control={control} render={({ field }) => (
                    <FormItem><FormLabel>Oficina de Trabajo</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>
                )}/>
             </div>
          </CardContent>
        </Card>

        <Card>
            <CardHeader><CardTitle>Detalles del Equipo y Evento</CardTitle></CardHeader>
            <CardContent className="space-y-4">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                    <FormField name="fechaEntregaEquipo" control={control} render={({ field }) => (
                        <FormItem><FormLabel>Fecha de Entrega de Equipo</FormLabel>
                        <DatePicker date={field.value} setDate={field.onChange} isOpen={isFechaEntregaOpen} setIsOpen={setIsFechaEntregaOpen} disabled={readOnly}/>
                        </FormItem>
                    )}/>
                    <FormField name="tieneActa" control={control} render={({ field }) => (
                        <FormItem><FormLabel>¿Tiene Acta de Responsabilidad?</FormLabel>
                          <FormControl><div className="flex items-center gap-4 pt-2">
                              <div className="flex items-center gap-2"><Input type="radio" id="acta-si" value="si" checked={field.value === 'si'} onChange={e=>field.onChange(e.target.value)} disabled={readOnly} /><Label htmlFor="acta-si">Sí</Label></div>
                              <div className="flex items-center gap-2"><Input type="radio" id="acta-no" value="no" checked={field.value === 'no'} onChange={e=>field.onChange(e.target.value)} disabled={readOnly} /><Label htmlFor="acta-no">No</Label></div>
                          </div></FormControl>
                        </FormItem>
                    )}/>
                 </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                     <FormField name="fechaHoraEvento" control={control} render={({ field }) => (
                        <FormItem><FormLabel>Fecha y Hora del Evento</FormLabel>
                            <div className="flex gap-2">
                                <DatePicker date={field.value} setDate={field.onChange} isOpen={isFechaEventoOpen} setIsOpen={setIsFechaEventoOpen} disabled={readOnly}/>
                                 <div className="flex items-center gap-1">
                                    {readOnly ? <Input value={horaEvento || ''} disabled className="h-10 text-sm" /> : (
                                        <>
                                            <Select value={horaEvento?.split(':')[0] || '00'} onValueChange={(h) => handleTimeChange('hour', h)}>
                                                <SelectTrigger className="w-auto h-10 text-sm"><SelectValue /></SelectTrigger>
                                                <SelectContent>{Array.from({ length: 24 }, (_, i) => <SelectItem key={i} value={String(i).padStart(2, '0')}>{String(i).padStart(2, '0')}</SelectItem>)}</SelectContent>
                                            </Select>
                                            <span className="font-bold">:</span>
                                            <Select value={horaEvento?.split(':')[1] || '00'} onValueChange={(m) => handleTimeChange('minute', m)}>
                                                <SelectTrigger className="w-auto h-10 text-sm"><SelectValue /></SelectTrigger>
                                                <SelectContent>{Array.from({ length: 60 }, (_, i) => <SelectItem key={i} value={String(i).padStart(2, '0')}>{String(i).padStart(2, '0')}</SelectItem>)}</SelectContent>
                                            </Select>
                                        </>
                                    )}
                                </div>
                            </div>
                        </FormItem>
                    )}/>
                    <FormField name="lugarEvento" control={control} render={({ field }) => (
                        <FormItem><FormLabel>Lugar del Evento</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>
                    )}/>
                 </div>
            </CardContent>
        </Card>

        <Card>
            <CardHeader><CardTitle>Causa y Descripción del Evento</CardTitle></CardHeader>
            <CardContent className="space-y-4">
                 <FormField name="eventos" control={control} render={({ field }) => (
                    <FormItem>
                        <FormLabel>Forma del evento (Seleccione una o más opciones)</FormLabel>
                        <MultiSelectDropdown options={eventosList} selected={watch('eventos') || {}} onToggle={(option, isSelected) => setValue('eventos', { ...getValues('eventos'), [option]: isSelected })} placeholder="Seleccionar causas..." readOnly={readOnly} />
                    </FormItem>
                 )}/>
                 <FormField name="otroEvento" control={control} render={({ field }) => (
                     <FormItem><FormLabel>Otro Evento (Especifique)</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl></FormItem>
                 )}/>
                 <FormField name="descripcion" control={control} render={({ field }) => (
                     <FormItem><FormLabel>Descripción detallada de cómo ocurrió el evento</FormLabel><FormControl><Textarea {...field} rows={4} disabled={readOnly} /></FormControl><FormMessage /></FormItem>
                 )}/>
            </CardContent>
        </Card>
        
        <Card>
          <CardHeader><CardTitle>Diagnóstico Técnico</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <FormField name="partesAfectadas" control={control} render={({ field }) => (
              <FormItem>
                <FormLabel>Partes del equipo afectadas</FormLabel>
                 <MultiSelectDropdown options={partesAfectadasList} selected={watch('partesAfectadas') || {}} onToggle={(option, isSelected) => setValue('partesAfectadas', { ...getValues('partesAfectadas'), [option]: isSelected })} placeholder="Seleccionar partes..." readOnly={readOnly}/>
              </FormItem>
            )}/>
             <FormField name="otraParteCual" control={control} render={({ field }) => (
              <FormItem><FormLabel>Otra Parte Afectada (Especifique)</FormLabel><FormControl><Input {...field} disabled={readOnly}/></FormControl></FormItem>
             )}/>
             <FormField name="diagnosticoTecnico" control={control} render={({ field }) => (
              <FormItem><FormLabel>Diagnóstico Técnico Detallado</FormLabel><FormControl><Textarea {...field} rows={4} disabled={readOnly} /></FormControl><FormMessage /></FormItem>
             )}/>
             <FormField name="accionRecomendada" control={control} render={({ field }) => (
              <FormItem><FormLabel>Acción Recomendada</FormLabel><FormControl><Textarea {...field} rows={4} disabled={readOnly} /></FormControl><FormMessage /></FormItem>
             )}/>
          </CardContent>
        </Card>
        
        <Card>
            <CardHeader><CardTitle>Evidencias Fotográficas</CardTitle></CardHeader>
            <CardContent>
                {!readOnly && (
                    <div className="mb-4">
                        <Label htmlFor="fotos-upload" className="flex items-center gap-2 justify-center w-full border-2 border-dashed rounded-lg p-6 cursor-pointer hover:bg-muted">
                            <Camera className="h-8 w-8 text-muted-foreground"/>
                            <span>Adjuntar Fotos</span>
                        </Label>
                        <Input id="fotos-upload" type="file" multiple accept="image/*" onChange={handleImageFileChange} className="hidden" />
                    </div>
                )}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {(watch('fotos') || []).map((foto, index) => (
                        <div key={index} className="relative group aspect-square">
                            <Image src={foto} alt={`Evidencia ${index + 1}`} fill className="object-cover rounded-md border" />
                            {!readOnly && <Button type="button" variant="destructive" size="icon" className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100" onClick={() => { const current = getValues('fotos') || []; setValue('fotos', current.filter((_, i) => i !== index)); }}><Trash2 className="h-4 w-4"/></Button>}
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
        
        <Card>
          <CardHeader><CardTitle>Firmas</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <SignatureField
                label="Entrega:"
                nameField={{...form.register('entregaNombre'), control: form.control}}
                ccField={{...form.register('entregaCargo'), control: form.control}}
                signatureField={form.control.getFieldState('entregaFirma')}
                setSignatureValue={(value) => form.setValue('entregaFirma', value)}
                isReadOnly={readOnly}
                initialSignature={initialData?.entregaFirma}
            />
            <SignatureField
                label="Recibe:"
                nameField={{...form.register('recibeNombre'), control: form.control}}
                ccField={{...form.register('recibeCargo'), control: form.control}}
                signatureField={form.control.getFieldState('recibeFirma')}
                setSignatureValue={(value) => form.setValue('recibeFirma', value)}
                isReadOnly={readOnly}
                initialSignature={initialData?.recibeFirma}
            />
          </CardContent>
        </Card>

        {!readOnly && (
            <div className="flex justify-end">
                <Button type="submit" disabled={isLoading} size="lg">
                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    Guardar Informe
                </Button>
            </div>
        )}
      </form>
    </Form>
  );
}
