
"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { InformeTecnicoDataSchema, type InformeTecnicoData } from "@/lib/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, Search, Loader2, Upload, Save, ChevronsUpDown, Check, X, Pencil } from "lucide-react";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { findInventarioByCedula, getInventarioEquipos, getUserProfile } from "@/app/actions";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import Image from 'next/image';
import SignatureCanvas, { type SignatureCanvasRef } from '@/components/signature-canvas';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { auth } from "@/lib/firebase";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Trash2 } from "lucide-react";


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

const SignatureFieldWithDialog = ({
  label,
  nameField,
  ccField,
  signatureField,
  isReadOnly,
}: {
  label: string,
  nameField: any,
  ccField: any,
  signatureField: any,
  isReadOnly?: boolean,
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

    if (isReadOnly) {
      return (
        <div className="space-y-1">
          <p className="font-semibold text-center text-gray-700 text-sm">{label}</p>
          {signatureField.value ? (
            <div className="border rounded-md p-2 bg-muted flex justify-center h-[100px]">
              <Image src={signatureField.value} alt={`Firma de ${label}`} width={200} height={100} className="object-contain" />
            </div>
          ) : <div className="border rounded-md p-2 bg-muted text-center text-xs text-muted-foreground h-[100px] flex items-center justify-center">No hay firma.</div>}
          <p className="h-8 text-xs p-1 border-t text-center">{nameField.value || 'N/A'}</p>
          <p className="h-8 text-xs p-1 border-t text-center">{ccField.value || 'N/A'}</p>
        </div>
      );
    }
    
    return (
        <div className="space-y-1">
            <h3 className="font-semibold text-center text-gray-700 text-sm">{label}</h3>
            <FormField control={nameField.control} name={nameField.name} render={({ field }) => (
                <FormItem><FormLabel className="text-xs">Nombre</FormLabel><FormControl><Input {...field} placeholder="Nombre completo" className="h-8 text-xs" /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={ccField.control} name={ccField.name} render={({ field }) => (
                <FormItem><FormLabel className="text-xs">Cargo</FormLabel><FormControl><Input {...field} placeholder="Cargo" className="h-8 text-xs" /></FormControl><FormMessage /></FormItem>
            )} />
            <FormItem>
                <FormLabel className="text-xs">Firma</FormLabel>
                 <div className="border rounded-md p-2 min-h-[70px] flex items-center justify-center bg-muted">
                    {signatureField.value ? (
                        <div className="relative">
                            <Image src={signatureField.value} alt="Firma" width={150} height={75} className="object-contain" />
                            <Button type="button" variant="destructive" size="icon" className="absolute -top-2 -right-2 h-6 w-6 rounded-full" onClick={handleClear}><Trash2 className="h-3 w-3" /></Button>
                            <Button type="button" variant="outline" size="icon" className="absolute -bottom-2 -right-2 h-6 w-6 rounded-full" onClick={() => setIsDialogOpen(true)}><Pencil className="h-3 w-3" /></Button>
                        </div>
                    ) : (
                        <Button type="button" variant="outline" onClick={() => setIsDialogOpen(true)}>Dibujar Firma</Button>
                    )}
                </div>
            </FormItem>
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
                        {placeholder}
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
  const fechaEntregaRef = useRef<HTMLButtonElement>(null);
  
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
      fechaEntregaRef.current?.focus();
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
      <form onSubmit={handleHookSubmit(handleFormSubmit)}>
        <Card>
          <CardHeader className="p-0">
            <div className="border rounded-t-lg overflow-hidden">
              <table className="w-full text-xs border-collapse">
                <tbody>
                  <tr>
                    <td rowSpan={2} className="w-1/4 font-bold p-2 border-r align-top">SISTEMA DE CALIDAD</td>
                    <td className="w-1/2 p-2 border-r">EDICIÓN:</td>
                    <td className="w-1/4 p-2">CÓDIGO:</td>
                  </tr>
                  <tr className="border-t">
                    <td className="font-bold p-2 border-r align-top">FORMATO INFORME TÉCNICO DIAGNOSTICO EQUIPO DE CÓMPUTO</td>
                    <td className="p-2">FECHA: 08-03-2019</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </CardHeader>
          <CardContent className="pt-2 space-y-4">
              <table className="w-full text-xs border-collapse border border-black">
                <tbody>
                  <tr className="border-b border-black">
                    <td className="p-2 border-r border-black w-1/3">Fecha del informe: 
                      <Controller name="fechaInforme" control={control} render={({ field }) => (
                        <Popover open={!readOnly && isFechaInformeOpen} onOpenChange={setIsFechaInformeOpen}>
                          <PopoverTrigger asChild>
                            <Button disabled={readOnly} variant={"outline"} className={cn("w-auto h-6 text-xs p-1 ml-1 font-normal", !field.value && "text-muted-foreground")}>
                              {field.value ? format(new Date(field.value), "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                              <CalendarIcon className="ml-2 h-3 w-3" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={field.value} onSelect={(date) => {field.onChange(date); setIsFechaInformeOpen(false);}} initialFocus /></PopoverContent>
                        </Popover>
                      )}/>
                    </td>
                    <td className="p-2 border-r border-black w-1/3">Ciudad: 
                      <Controller
                          name="ciudad"
                          control={control}
                          render={({ field }) => {
                            const [open, setOpen] = useState(false);
                            return (
                              <Popover open={!readOnly && open} onOpenChange={setOpen}>
                                <PopoverTrigger asChild>
                                  <Button disabled={readOnly} variant="outline" role="combobox" className="w-auto h-6 text-xs p-1 ml-1 font-normal">
                                    {field.value || "Seleccionar..."}
                                    <ChevronsUpDown className="ml-2 h-3 w-3 shrink-0 opacity-50" />
                                  </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                  <Command>
                                    <CommandInput placeholder="Buscar..." className="h-9" onValueChange={(search) => field.onChange(search)} />
                                    <CommandList>
                                      <CommandEmpty>No se encontraron municipios.</CommandEmpty>
                                      <CommandGroup>
                                        {municipios.map((municipio) => (
                                          <CommandItem key={municipio.value} value={municipio.value} onSelect={(currentValue) => { field.onChange(currentValue.toUpperCase()); setOpen(false); }}>
                                            <Check className={cn("mr-2 h-4 w-4", field.value === municipio.value ? "opacity-100" : "opacity-0")} />
                                            {municipio.label}
                                          </CommandItem>
                                        ))}
                                      </CommandGroup>
                                    </CommandList>
                                  </Command>
                                </PopoverContent>
                              </Popover>
                            );
                          }}
                        />
                    </td>
                    <td className="p-2 w-1/3">Doc. Identidad: 
                      <div className="inline-flex items-center gap-1">
                        <Controller name="documentoIdentidad" control={control} render={({ field }) => <Input {...field} disabled={readOnly} placeholder="Documento..." className="w-auto h-6 text-xs p-1" onKeyDown={handleKeyDown}/>} />
                        {!readOnly && (
                          <Button type="button" size="icon" variant="ghost" className="h-6 w-6" onClick={handleSearch} disabled={isSearching}>
                            {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="p-2 border-r border-black">Nombre del Trabajador: <Controller name="nombreTrabajador" control={control} render={({ field }) => <Input disabled={readOnly} {...field} placeholder="Nombres y apellidos" className="inline-block w-auto h-6 text-xs p-1" />} /></td>
                    <td colSpan={2} className="p-2">Cargo del Trabajador: <Controller name="cargoTrabajador" control={control} render={({ field }) => <Input disabled={readOnly} {...field} placeholder="Cargo..." className="inline-block w-auto h-6 text-xs p-1" />} /></td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="p-2 border-r border-black">Nombre del Auxiliar de Servicios TI: <Controller name="nombreAuxiliar" control={control} render={({ field }) => <Input disabled={readOnly} {...field} className="inline-block w-auto h-6 text-xs p-1" />} /></td>
                    <td colSpan={2} className="p-2">Oficina de trabajo: <Controller name="oficinaTrabajo" control={control} render={({ field }) => <Input disabled={readOnly} {...field} placeholder="Oficina..." className="inline-block w-auto h-6 text-xs p-1" />} /></td>
                  </tr>
                  <tr className="border-b border-black">
                      <td colSpan={3} className="p-2 border-r border-black">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            Fecha de entrega de equipo: 
                            <Controller name="fechaEntregaEquipo" control={control} render={({ field }) => (
                              <Popover open={!readOnly && isFechaEntregaOpen} onOpenChange={setIsFechaEntregaOpen}>
                                <PopoverTrigger asChild>
                                  <Button disabled={readOnly} ref={fechaEntregaRef} variant={"outline"} className={cn("w-auto h-6 text-xs p-1 ml-1 font-normal", !field.value && "text-muted-foreground")}>
                                    {field.value ? format(new Date(field.value), "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                                    <CalendarIcon className="ml-2 h-3 w-3" />
                                  </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={field.value} onSelect={(date) => {field.onChange(date); setIsFechaEntregaOpen(false);}} initialFocus /></PopoverContent>
                              </Popover>
                            )}/>
                          </div>
                          <div>
                            <Controller name="tieneActa" control={control} render={({ field }) => (
                              <div className="flex items-center gap-4">
                                  <span>Tiene Acta de responsabilidad de equipo:</span>
                                  <div className="flex items-center gap-2"><Label htmlFor="acta-si">SI</Label><Input type="radio" id="acta-si" name="tieneActa" value="si" checked={field.value === 'si'} onChange={(e) => field.onChange(e.target.value)} disabled={readOnly} /></div>
                                  <div className="flex items-center gap-2"><Label htmlFor="acta-no">NO</Label><Input type="radio" id="acta-no" name="tieneActa" value="no" checked={field.value === 'no'} onChange={(e) => field.onChange(e.target.value)} disabled={readOnly} /></div>
                              </div>
                            )}/>
                          </div>
                        </div>
                      </td>
                  </tr>
                  <tr>
                    <td className="p-2 border-r border-black">
                        Fecha y hora del evento que ocasionó el daño al equipo de cómputo:
                        <div className="flex items-center gap-1 mt-1">
                          <Controller name="fechaHoraEvento" control={control} render={({ field }) => (
                              <Popover open={!readOnly && isFechaEventoOpen} onOpenChange={setIsFechaEventoOpen}>
                                <PopoverTrigger asChild>
                                    <Button disabled={readOnly} variant={"outline"} className={cn("w-auto h-6 text-xs p-1 font-normal", !field.value && "text-muted-foreground")}>
                                        {field.value ? format(new Date(field.value), "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                                        <CalendarIcon className="ml-2 h-3 w-3" />
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={field.value} onSelect={(date) => {field.onChange(date); setIsFechaEventoOpen(false);}} initialFocus /></PopoverContent>
                              </Popover>
                          )}/>
                           <div className="flex items-center gap-1">
                                {readOnly ? <Input value={horaEvento || ''} disabled className="h-6 text-xs p-1" /> : (
                                    <>
                                        <Select value={horaEvento?.split(':')[0] || '00'} onValueChange={(h) => handleTimeChange('hour', h)}>
                                            <SelectTrigger className="w-auto h-6 text-xs"><SelectValue /></SelectTrigger>
                                            <SelectContent>{Array.from({ length: 24 }, (_, i) => <SelectItem key={i} value={String(i).padStart(2, '0')}>{String(i).padStart(2, '0')}</SelectItem>)}</SelectContent>
                                        </Select>
                                        <span>:</span>
                                        <Select value={horaEvento?.split(':')[1] || '00'} onValueChange={(m) => handleTimeChange('minute', m)}>
                                            <SelectTrigger className="w-auto h-6 text-xs"><SelectValue /></SelectTrigger>
                                            <SelectContent>{Array.from({ length: 60 }, (_, i) => <SelectItem key={i} value={String(i).padStart(2, '0')}>{String(i).padStart(2, '0')}</SelectItem>)}</SelectContent>
                                        </Select>
                                    </>
                                )}
                            </div>
                        </div>
                    </td>
                    <td colSpan={2} className="p-2">Lugar donde ocurrió el evento: 
                       <Controller name="lugarEvento" control={control} render={({ field }) => <Textarea disabled={readOnly} {...field} placeholder="Describa el lugar del evento..." className="inline-block w-full text-xs p-1" />} />
                    </td>
                  </tr>
                </tbody>
              </table>
              
              <table className="w-full text-xs border-collapse border border-black mt-4">
                  <thead>
                      <tr className="border-b border-black bg-gray-200">
                          <th className="p-2 text-left font-semibold">Forma del evento: <span className="font-normal">Seleccione una o más opciones sobre cómo ocurrió el evento.</span></th>
                      </tr>
                  </thead>
                  <tbody>
                      <tr>
                          <td className="p-2">
                              <MultiSelectDropdown
                                  options={eventosList}
                                  selected={watch('eventos') || {}}
                                  onToggle={(option, isSelected) => {
                                      const current = getValues('eventos') || {};
                                      setValue('eventos', { ...current, [option]: isSelected });
                                  }}
                                  placeholder="Seleccionar forma(s) del evento..."
                                  readOnly={readOnly}
                              />
                          </td>
                      </tr>
                      <tr className="border-t border-black">
                          <td className="p-2">
                              <Controller name="otroEvento" control={control} render={({ field }) => (
                                <div className="flex items-center gap-2">
                                  <Label>Otro:</Label>
                                  <Input {...field} disabled={readOnly} placeholder="Especifique si seleccionó 'Otro'" className="h-7 text-xs flex-grow" />
                                </div>
                              )} />
                          </td>
                      </tr>
                      <tr className="border-t border-black">
                          <td className="p-2">
                              <Label htmlFor="descripcion">Descripción detallada de cómo ocurrió el evento</Label>
                              <Controller name="descripcion" control={control} render={({ field }) => <Textarea {...field} id="descripcion" disabled={readOnly} className="w-full h-20 text-xs p-1 border rounded-md" />} />
                          </td>
                      </tr>
                  </tbody>
              </table>

              <table className="w-full text-xs border-collapse border border-black mt-4">
                  <thead>
                      <tr className="border-b border-black bg-gray-200">
                          <th className="p-2 text-left font-semibold">Marque las partes del equipo de cómputo que se afectaron:</th>
                      </tr>
                  </thead>
                  <tbody>
                      <tr>
                          <td className="p-2">
                              <MultiSelectDropdown
                                  options={partesAfectadasList}
                                  selected={watch('partesAfectadas') || {}}
                                  onToggle={(option, isSelected) => {
                                      const current = getValues('partesAfectadas') || {};
                                      setValue('partesAfectadas', { ...current, [option]: isSelected });
                                  }}
                                  placeholder="Seleccionar parte(s) afectada(s)..."
                                  readOnly={readOnly}
                              />
                          </td>
                      </tr>
                      <tr className="border-t border-black">
                          <td className="p-2">
                               <Controller name="otraParteCual" control={control} render={({ field }) => (
                                 <div className="flex items-center gap-2">
                                    <Label>Otra parte. ¿Cuál?</Label>
                                    <Input {...field} disabled={readOnly} placeholder="Especifique..." className="inline-block w-full h-7 text-xs p-1" />
                                 </div>
                                )}/>
                          </td>
                      </tr>
                  </tbody>
              </table>

              <table className="w-full text-xs border-collapse border border-black mt-4">
                <tbody>
                  <tr className="border-b border-black bg-gray-200">
                    <td className="p-2 font-semibold">DIAGNOSTICO TECNICO DETALLADO AUXILIAR TI:</td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="p-2">
                      <Controller name="diagnosticoTecnico" control={control} render={({ field }) => (
                        <Textarea {...field} disabled={readOnly} placeholder="Diagnóstico detallado..." className="w-full h-24 text-xs p-1" />
                      )}/>
                    </td>
                  </tr>
                  <tr className="border-b border-black bg-gray-200">
                    <td className="p-2 font-semibold">acción recomendada</td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="p-2">
                      <Controller name="accionRecomendada" control={control} render={({ field }) => (
                        <Textarea {...field} disabled={readOnly} placeholder="Acción recomendada..." className="w-full h-24 text-xs p-1" />
                      )}/>
                    </td>
                  </tr>
                  <tr className="bg-gray-200 border-b border-black">
                    <td className="p-2 font-semibold">Fotos &lt;Tome fotografías del equipo de cómputo y partes afectadas de tal forma que permita la evaluación del daño por parte de la Gerencia Administrativa&gt;</td>
                  </tr>
                  <tr>
                    <td className="p-2 h-40 align-top">
                      <div className="w-full h-full border-2 border-dashed rounded-md p-2 space-y-2">
                        {!readOnly && (
                          <div className="flex items-center justify-center">
                            <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
                              <Upload className="mr-2 h-4 w-4" />
                              Adjuntar Fotos
                            </Button>
                            <input
                              type="file"
                              ref={fileInputRef}
                              multiple
                              accept="image/*"
                              className="hidden"
                              onChange={handleImageFileChange}
                            />
                          </div>
                        )}
                        {watch('fotos').length > 0 && (
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                            {watch('fotos').map((src, index) => (
                              <div key={index} className="relative aspect-square">
                                <Image src={src} alt={`Vista previa ${index + 1}`} fill className="object-cover rounded-md" />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>

              <table className="w-full text-xs border-collapse border border-black mt-4">
                <thead>
                  <tr className="border-b border-black">
                    <th className="p-2 text-left font-semibold border-r border-black">Entrega:</th>
                    <th className="p-2 text-left font-semibold">Recibe:</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                      <td className="p-2 border-r border-black h-24 align-top">
                          <FormField
                              control={form.control}
                              name="entregaFirma"
                              render={({ field }) => (
                                  <SignatureFieldWithDialog
                                      label="Entrega"
                                      nameField={{ control: form.control, name: 'entregaNombre' }}
                                      ccField={{ control: form.control, name: 'entregaCargo' }}
                                      signatureField={field}
                                      isReadOnly={readOnly}
                                  />
                              )}
                          />
                      </td>
                      <td className="p-2 align-top">
                           <FormField
                              control={form.control}
                              name="recibeFirma"
                              render={({ field }) => (
                                  <SignatureFieldWithDialog
                                      label="Recibe"
                                      nameField={{ control: form.control, name: 'recibeNombre' }}
                                      ccField={{ control: form.control, name: 'recibeCargo' }}
                                      signatureField={field}
                                      isReadOnly={readOnly}
                                  />
                              )}
                          />
                      </td>
                  </tr>
                </tbody>
              </table>
               {!readOnly && (
                <div className="flex justify-end mt-4">
                    <Button type="submit" disabled={isLoading}>
                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                        Guardar Informe
                    </Button>
                </div>
              )}
          </CardContent>
        </Card>
      </form>
    </Form>
  );
}
