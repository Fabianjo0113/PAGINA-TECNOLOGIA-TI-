"use client";

import React, { useRef, useState, useEffect } from "react";
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { InformeTecnicoDataSchema, type InformeTecnicoData } from "@/lib/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, Search, Loader2, Upload, Save, ChevronsUpDown, Check } from "lucide-react";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { findInventarioByCedula, getInventarioEquipos, getUserProfile } from "@/app/actions";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import Image from 'next/image';
import SignatureCanvas, { type SignatureCanvasRef } from '@/components/signature-canvas';
import { Form } from "@/components/ui/form";
import { auth } from "@/lib/firebase";


interface InformeTecnicoFormProps {
  initialData?: Partial<InformeTecnicoData>;
  readOnly?: boolean;
  onSubmit?: (data: InformeTecnicoData) => Promise<void>;
  isLoading?: boolean;
}


export function InformeTecnicoForm({ initialData, readOnly = false, onSubmit, isLoading = false }: InformeTecnicoFormProps) {
  const { toast } = useToast();
  const [isSearching, setIsSearching] = useState(false);
  const fechaEntregaRef = useRef<HTMLButtonElement>(null);
  
  const [isFechaInformeOpen, setIsFechaInformeOpen] = useState(false);
  const [isFechaEntregaOpen, setIsFechaEntregaOpen] = useState(false);
  const [isFechaEventoOpen, setIsFechaEventoOpen] = useState(false);
  
  const [imagePreviews, setImagePreviews] = useState<string[]>(initialData?.fotos || []);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const entregaSignatureCanvasRef = useRef<SignatureCanvasRef>(null);
  const recibeSignatureCanvasRef = useRef<SignatureCanvasRef>(null);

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
      entregaNombre: '',
      entregaCargo: '',
      recibeNombre: '',
      recibeCargo: '',
      fotos: [],
      ...initialData,
      fechaInforme: initialData?.fechaInforme ? new Date(initialData.fechaInforme) : new Date(),
      fechaEntregaEquipo: initialData?.fechaEntregaEquipo ? new Date(initialData.fechaEntregaEquipo) : undefined,
      fechaHoraEvento: initialData?.fechaHoraEvento ? new Date(initialData.fechaHoraEvento) : undefined,
    }
  });

  const { control, handleSubmit: handleHookSubmit, setValue, getValues } = form;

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
        const newPreviews = files.map(file => URL.createObjectURL(file));
        setImagePreviews(prev => [...prev, ...newPreviews]);
        // Here you would also store the file objects if you were to upload them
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
    
    const entregaFirma = entregaSignatureCanvasRef.current?.toDataURL() ?? initialData?.entregaFirma ?? '';
    const recibeFirma = recibeSignatureCanvasRef.current?.toDataURL() ?? initialData?.recibeFirma ?? '';
    
    const payload = {
        ...data,
        entregaFirma,
        recibeFirma,
        fotos: imagePreviews, // Store base64 previews for now
    };

    await onSubmit(payload);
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
                    <td rowSpan={2} className="font-bold p-2 border-r align-top">FORMATO INFORME TÉCNICO DIAGNOSTICO EQUIPO DE CÓMPUTO</td>
                    <td className="p-2">FECHA: 08-03-2019</td>
                  </tr>
                  <tr className="border-t">
                    <td className="w-1/4 font-bold p-2 border-r"></td>
                    <td className="p-2">PAGINA 1 DE 3</td>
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
                      <td className="p-2 border-r border-black">Fecha de entrega de equipo: 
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
                      </td>
                      <td colSpan={2} className="p-2">
                        <Controller name="tieneActa" control={control} render={({ field }) => (
                          <div className="grid grid-cols-3 items-center">
                              <span className="col-span-1">Tiene Acta de responsabilidad de equipo:</span>
                              <div className="col-span-2 flex items-center gap-4">
                                  <div className="flex items-center gap-2"><Label htmlFor="acta-si">SI</Label><Checkbox id="acta-si" disabled={readOnly} checked={field.value === 'si'} onCheckedChange={(checked) => field.onChange(checked ? 'si' : null)} /></div>
                                  <div className="flex items-center gap-2"><Label htmlFor="acta-no">NO</Label><Checkbox id="acta-no" disabled={readOnly} checked={field.value === 'no'} onCheckedChange={(checked) => field.onChange(checked ? 'no' : null)} /></div>
                              </div>
                          </div>
                        )}/>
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
                          <Controller name="horaEvento" control={control} render={({ field }) => <Input disabled={readOnly} {...field} type="time" className="inline-block w-auto h-6 text-xs p-1" />} />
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
                  <tr className="border-b border-black bg-gray-100">
                    <th colSpan={2} className="p-2 text-left font-semibold">Forma del evento: <span className="font-normal">Marque con una equis (x) la forma en que el trabajador manifiesta ocurrió el evento que ocasionó el daño al equipo de cómputo</span></th>
                  </tr>
                </thead>
                <tbody>
                  {eventosList.map((evento, index) => (
                    <tr key={index} className="border-b border-black">
                      <td className="w-10 text-center border-r border-black">
                        <Controller name={`eventos.${evento}`} control={control} render={({ field }) => (
                          <Checkbox id={`evento-${index}`} disabled={readOnly} checked={!!field.value} onCheckedChange={field.onChange} />
                        )}/>
                      </td>
                      <td className="p-2">{evento}</td>
                    </tr>
                  ))}
                  <tr className="border-b border-black">
                    <td className="w-10 text-center border-r border-black"><Controller name="eventos.otro" control={control} render={({ field }) => <Checkbox id="evento-otro" disabled={readOnly} checked={!!field.value} onCheckedChange={field.onChange}/>} /></td>
                    <td className="p-2 flex items-center gap-2"><span>Otro. (</span><Controller name="otroEvento" control={control} render={({ field }) => <Input {...field} disabled={readOnly} placeholder="Especifique..." className="inline-block w-full h-6 text-xs p-1" />} /><span>)</span></td>
                  </tr>
                  <tr>
                      <td colSpan={2} className="p-2">
                          <Label htmlFor="descripcion">Descripción</Label>
                          <Controller
                              name="descripcion"
                              control={control}
                              render={({ field }) => (
                                  <Textarea
                                      {...field}
                                      id="descripcion"
                                      disabled={readOnly}
                                      placeholder="Describa detalladamente cómo ocurrió el evento..."
                                      className="w-full h-20 text-xs p-1 border rounded-md"
                                  />
                              )}
                          />
                      </td>
                  </tr>
                </tbody>
              </table>

              <table className="w-full text-xs border-collapse border border-black mt-4">
                <thead>
                  <tr className="border-b border-black bg-gray-100">
                    <th colSpan={2} className="p-2 text-left font-semibold">Marque con una equis (x) las partes del equipo de cómputo que se afectaron:</th>
                  </tr>
                </thead>
                <tbody>
                  {partesAfectadasList.map((parte, index) => (
                    <tr key={index} className="border-b border-black">
                      <td className="w-10 text-center border-r border-black">
                        <Controller name={`partesAfectadas.${parte}`} control={control} render={({ field }) => (
                          <Checkbox id={`parte-${index}`} disabled={readOnly} checked={!!field.value} onCheckedChange={field.onChange} />
                        )}/>
                      </td>
                      <td className="p-2">{parte}</td>
                    </tr>
                  ))}
                  <tr className="border-b border-black">
                    <td className="w-10 text-center border-r border-black">
                      <Controller name="partesAfectadas.otra" control={control} render={({ field }) => (
                        <Checkbox id="parte-otra" disabled={readOnly} checked={!!field.value} onCheckedChange={field.onChange} />
                      )}/>
                    </td>
                    <td className="p-2 flex items-center gap-2">
                      <span>Otra parte. Cual</span>
                      <Controller name="otraParteCual" control={control} render={({ field }) => (
                        <Input {...field} disabled={readOnly} placeholder="Especifique..." className="inline-block w-full h-6 text-xs p-1" />
                      )}/>
                    </td>
                  </tr>
                </tbody>
              </table>

              <table className="w-full text-xs border-collapse border border-black mt-4">
                <tbody>
                  <tr className="border-b border-black bg-gray-100">
                    <td className="p-2 font-semibold">DIAGNOSTICO TECNICO DETALLADO AUXILIAR TI:</td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="p-2">
                      <Controller name="diagnosticoTecnico" control={control} render={({ field }) => (
                        <Textarea {...field} disabled={readOnly} placeholder="Diagnóstico detallado..." className="w-full h-24 text-xs p-1" />
                      )}/>
                    </td>
                  </tr>
                  <tr className="border-b border-black bg-gray-100">
                    <td className="p-2 font-semibold">acción recomendada</td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="p-2">
                      <Controller name="accionRecomendada" control={control} render={({ field }) => (
                        <Textarea {...field} disabled={readOnly} placeholder="Acción recomendada..." className="w-full h-24 text-xs p-1" />
                      )}/>
                    </td>
                  </tr>
                  <tr className="bg-gray-100 border-b border-black">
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
                        {imagePreviews.length > 0 && (
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                            {imagePreviews.map((src, index) => (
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
                      {readOnly && initialData?.entregaFirma ? <Image src={initialData.entregaFirma} alt="Firma Entrega" width={280} height={80} className="object-contain" /> : !readOnly ? <SignatureCanvas ref={entregaSignatureCanvasRef} width={400} height={80} className="w-full h-full bg-gray-100" initialDataURL={initialData?.entregaFirma} /> : null}
                    </td>
                    <td className="p-2 align-top">
                      {readOnly && initialData?.recibeFirma ? <Image src={initialData.recibeFirma} alt="Firma Recibe" width={280} height={80} className="object-contain" /> : !readOnly ? <SignatureCanvas ref={recibeSignatureCanvasRef} width={400} height={80} className="w-full h-full bg-gray-100" initialDataURL={initialData?.recibeFirma} /> : null}
                    </td>
                  </tr>
                  <tr className="border-t border-black">
                    <td className="p-2 border-r border-black">
                      <Controller name="entregaNombre" control={control} render={({ field }) => <Input disabled={readOnly} {...field} className="w-full h-6 text-xs p-1" placeholder="Nombre completo..." />} />
                      <Controller name="entregaCargo" control={control} render={({ field }) => <Input disabled={readOnly} {...field} className="w-full h-6 text-xs p-1 mt-1" placeholder="Cargo..." />} />
                    </td>
                    <td className="p-2">
                      <Controller name="recibeNombre" control={control} render={({ field }) => <Input disabled={readOnly} {...field} className="w-full h-6 text-xs p-1" placeholder="Nombre completo..." />} />
                      <Controller name="recibeCargo" control={control} render={({ field }) => <Input disabled={readOnly} {...field} className="w-full h-6 text-xs p-1 mt-1" placeholder="Cargo..." />} />
                    </td>
                  </tr>
                </tbody>
              </table>
          </CardContent>
        </Card>
      </form>
    </Form>
  );
}

