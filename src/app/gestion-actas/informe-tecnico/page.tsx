
"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState, useRef, useEffect } from "react";
import { useForm, Controller } from 'react-hook-form';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, Search, Loader2, Upload, Trash2, Save, ChevronsUpDown, Check } from "lucide-react";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { findInventarioByCedula, saveInformeTecnico, getInventarioEquipos } from "@/app/actions";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import Image from 'next/image';
import SignatureCanvas, { type SignatureCanvasRef } from '@/components/signature-canvas';
import { useRouter } from "next/navigation";
import { type InformeTecnicoData, type InventarioEquipoData } from "@/lib/schema";


type InformeTecnicoFormData = {
  fechaInforme?: Date;
  ciudad: string;
  documentoIdentidad: string;
  nombreTrabajador: string;
  cargoTrabajador: string;
  nombreAuxiliar: string;
  oficinaTrabajo: string;
  fechaEntregaEquipo?: Date;
  tieneActa: 'si' | 'no' | null;
  fechaHoraEvento?: Date;
  horaEvento: string;
  lugarEvento: string;
  eventos: Record<string, boolean>;
  otroEvento: string;
  descripcion: string;
  partesAfectadas: Record<string, boolean>;
  otraParteCual: string;
  diagnosticoTecnico: string;
  accionRecomendada: string;
  entregaNombre: string;
  entregaCargo: string;
  recibeNombre: string;
  recibeCargo: string;
};

export default function InformeTecnicoPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [isSearching, setIsSearching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const fechaEntregaRef = useRef<HTMLButtonElement>(null);
  
  const [isFechaInformeOpen, setIsFechaInformeOpen] = useState(false);
  const [isFechaEntregaOpen, setIsFechaEntregaOpen] = useState(false);
  const [isFechaEventoOpen, setIsFechaEventoOpen] = useState(false);
  
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const entregaSignatureCanvasRef = useRef<SignatureCanvasRef>(null);
  const recibeSignatureCanvasRef = useRef<SignatureCanvasRef>(null);

  const [municipios, setMunicipios] = useState<{ label: string; value: string }[]>([]);

  useEffect(() => {
    async function fetchMunicipios() {
      const inventario = await getInventarioEquipos();
      const uniqueMunicipios = [...new Set(inventario.map(item => item.ubicacion).filter(Boolean))] as string[];
      setMunicipios(uniqueMunicipios.sort().map(m => ({ label: m, value: m })));
    }
    fetchMunicipios();
  }, []);

  const { control, handleSubmit, setValue, getValues } = useForm<InformeTecnicoData>({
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
    }
  });
  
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
      
      setValue("entregaNombre", "");
      setValue("entregaCargo", "");
      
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

  const onSubmit = async (data: InformeTecnicoData) => {
    setIsSaving(true);
    
    const entregaFirma = entregaSignatureCanvasRef.current?.toDataURL() ?? '';
    const recibeFirma = recibeSignatureCanvasRef.current?.toDataURL() ?? '';
    
    const payload = {
        ...data,
        entregaFirma,
        recibeFirma,
        fotos: imagePreviews, // Store base64 previews for now
    };

    const result = await saveInformeTecnico(payload);
    setIsSaving(false);
    
    if (result.id) {
        toast({
            title: "Informe Guardado",
            description: `El informe técnico ${result.consecutivoPlaceholder} ha sido creado.`,
        });
        router.push(`/gestion-actas/informe-tecnico/${result.id}`);
    } else {
        toast({
            title: "Error al Guardar",
            description: result.error || "No se pudo crear el informe técnico.",
            variant: "destructive",
        });
        console.error("Validation issues:", result.issues);
    }
  };

  return (
    <div className="w-full space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Informe Técnico</h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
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
                        <Popover open={isFechaInformeOpen} onOpenChange={setIsFechaInformeOpen}>
                          <PopoverTrigger asChild>
                            <Button variant={"outline"} className={cn("w-auto h-6 text-xs p-1 ml-1 font-normal", !field.value && "text-muted-foreground")}>
                              {field.value ? format(field.value, "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                              <CalendarIcon className="ml-2 h-3 w-3" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={field.value} onSelect={(date) => {field.onChange(date); setIsFechaInformeOpen(false);}} initialFocus /></PopoverContent>
                        </Popover>
                      )}/>
                    </td>
                    <td className="p-2 border-r border-black w-1/3">Ciudad: <Controller name="ciudad" control={control} render={({ field }) => <Input {...field} placeholder="Ciudad" className="inline-block w-auto h-6 text-xs p-1" />} /></td>
                    <td className="p-2 w-1/3">Doc. Identidad: 
                      <div className="inline-flex items-center gap-1">
                        <Controller name="documentoIdentidad" control={control} render={({ field }) => <Input {...field} placeholder="Documento..." className="w-auto h-6 text-xs p-1" onKeyDown={handleKeyDown}/>} />
                        <Button type="button" size="icon" variant="ghost" className="h-6 w-6" onClick={handleSearch} disabled={isSearching}>
                          {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                        </Button>
                      </div>
                    </td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="p-2 border-r border-black">Nombre del Trabajador: <Controller name="nombreTrabajador" control={control} render={({ field }) => <Input {...field} placeholder="Nombres y apellidos" className="inline-block w-auto h-6 text-xs p-1" />} /></td>
                    <td colSpan={2} className="p-2">Cargo del Trabajador: <Controller name="cargoTrabajador" control={control} render={({ field }) => <Input {...field} placeholder="Cargo..." className="inline-block w-auto h-6 text-xs p-1" />} /></td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="p-2 border-r border-black">Nombre del Auxiliar de Servicios TI: <Controller name="nombreAuxiliar" control={control} render={({ field }) => <Input {...field} className="inline-block w-auto h-6 text-xs p-1" />} /></td>
                    <td colSpan={2} className="p-2">Oficina de trabajo: <Controller name="oficinaTrabajo" control={control} render={({ field }) => <Input {...field} placeholder="Oficina..." className="inline-block w-auto h-6 text-xs p-1" />} /></td>
                  </tr>
                  <tr className="border-b border-black">
                      <td className="p-2 border-r border-black">Fecha de entrega de equipo: 
                        <Controller name="fechaEntregaEquipo" control={control} render={({ field }) => (
                          <Popover open={isFechaEntregaOpen} onOpenChange={setIsFechaEntregaOpen}>
                            <PopoverTrigger asChild>
                              <Button ref={fechaEntregaRef} variant={"outline"} className={cn("w-auto h-6 text-xs p-1 ml-1 font-normal", !field.value && "text-muted-foreground")}>
                                {field.value ? format(field.value, "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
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
                                  <div className="flex items-center gap-2"><Label htmlFor="acta-si">SI</Label><Checkbox id="acta-si" checked={field.value === 'si'} onCheckedChange={(checked) => field.onChange(checked ? 'si' : null)} /></div>
                                  <div className="flex items-center gap-2"><Label htmlFor="acta-no">NO</Label><Checkbox id="acta-no" checked={field.value === 'no'} onCheckedChange={(checked) => field.onChange(checked ? 'no' : null)} /></div>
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
                              <Popover open={isFechaEventoOpen} onOpenChange={setIsFechaEventoOpen}>
                                <PopoverTrigger asChild>
                                    <Button variant={"outline"} className={cn("w-auto h-6 text-xs p-1 font-normal", !field.value && "text-muted-foreground")}>
                                        {field.value ? format(field.value, "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                                        <CalendarIcon className="ml-2 h-3 w-3" />
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={field.value} onSelect={(date) => {field.onChange(date); setIsFechaEventoOpen(false);}} initialFocus /></PopoverContent>
                              </Popover>
                          )}/>
                          <Controller name="horaEvento" control={control} render={({ field }) => <Input {...field} type="time" className="inline-block w-auto h-6 text-xs p-1" />} />
                        </div>
                    </td>
                    <td colSpan={2} className="p-2">Lugar donde ocurrió el evento: 
                      <Controller
                        name="lugarEvento"
                        control={control}
                        render={({ field }) => {
                          const [open, setOpen] = useState(false);
                          return (
                            <Popover open={open} onOpenChange={setOpen}>
                              <PopoverTrigger asChild>
                                <Button
                                  variant="outline"
                                  role="combobox"
                                  className="w-auto h-6 text-xs p-1 ml-1 font-normal"
                                >
                                  {field.value || "Seleccionar o escribir..."}
                                  <ChevronsUpDown className="ml-2 h-3 w-3 shrink-0 opacity-50" />
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0">
                                <Command>
                                  <CommandInput
                                    placeholder="Buscar o escribir municipio..."
                                    className="h-9"
                                    onValueChange={(search) => field.onChange(search)}
                                  />
                                  <CommandList>
                                    <CommandEmpty>No se encontraron municipios. Puedes escribir uno nuevo.</CommandEmpty>
                                    <CommandGroup>
                                      {municipios.map((municipio) => (
                                        <CommandItem
                                          key={municipio.value}
                                          value={municipio.value}
                                          onSelect={(currentValue) => {
                                            field.onChange(currentValue.toUpperCase());
                                            setOpen(false);
                                          }}
                                        >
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
                          <Checkbox id={`evento-${index}`} checked={!!field.value} onCheckedChange={field.onChange} />
                        )}/>
                      </td>
                      <td className="p-2">{evento}</td>
                    </tr>
                  ))}
                  <tr className="border-b border-black">
                    <td className="w-10 text-center border-r border-black"><Controller name="eventos.otro" control={control} render={({ field }) => <Checkbox id="evento-otro" checked={!!field.value} onCheckedChange={field.onChange}/>} /></td>
                    <td className="p-2 flex items-center gap-2"><span>Otro. (</span><Controller name="otroEvento" control={control} render={({ field }) => <Input {...field} placeholder="Especifique..." className="inline-block w-full h-6 text-xs p-1" />} /><span>)</span></td>
                  </tr>
                  <tr>
                      <td colSpan={2} className="p-2">
                          <Label htmlFor="descripcion">Descripción</Label>
                          <Controller
                              name="descripcion"
                              control={control}
                              render={({ field }) => (
                                  <textarea
                                      {...field}
                                      id="descripcion"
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
                          <Checkbox id={`parte-${index}`} checked={!!field.value} onCheckedChange={field.onChange} />
                        )}/>
                      </td>
                      <td className="p-2">{parte}</td>
                    </tr>
                  ))}
                  <tr className="border-b border-black">
                    <td className="w-10 text-center border-r border-black">
                      <Controller name="partesAfectadas.otra" control={control} render={({ field }) => (
                        <Checkbox id="parte-otra" checked={!!field.value} onCheckedChange={field.onChange} />
                      )}/>
                    </td>
                    <td className="p-2 flex items-center gap-2">
                      <span>Otra parte. Cual</span>
                      <Controller name="otraParteCual" control={control} render={({ field }) => (
                        <Input {...field} placeholder="Especifique..." className="inline-block w-full h-6 text-xs p-1" />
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
                        <Textarea {...field} placeholder="Diagnóstico detallado..." className="w-full h-24 text-xs p-1" />
                      )}/>
                    </td>
                  </tr>
                  <tr className="border-b border-black bg-gray-100">
                    <td className="p-2 font-semibold">acción recomendada</td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="p-2">
                      <Controller name="accionRecomendada" control={control} render={({ field }) => (
                        <Textarea {...field} placeholder="Acción recomendada..." className="w-full h-24 text-xs p-1" />
                      )}/>
                    </td>
                  </tr>
                  <tr className="bg-gray-100 border-b border-black">
                    <td className="p-2 font-semibold">Fotos &lt;Tome fotografías del equipo de cómputo y partes afectadas de tal forma que permita la evaluación del daño por parte de la Gerencia Administrativa&gt;</td>
                  </tr>
                  <tr>
                    <td className="p-2 h-40 align-top">
                      <div className="w-full h-full border-2 border-dashed rounded-md p-2 space-y-2">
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
                      <SignatureCanvas ref={entregaSignatureCanvasRef} width={400} height={80} className="w-full h-full bg-gray-100" />
                    </td>
                    <td className="p-2 align-top">
                      <SignatureCanvas ref={recibeSignatureCanvasRef} width={400} height={80} className="w-full h-full bg-gray-100" />
                    </td>
                  </tr>
                  <tr className="border-t border-black">
                    <td className="p-2 border-r border-black">
                      <Controller name="entregaNombre" control={control} render={({ field }) => <Input {...field} className="w-full h-6 text-xs p-1" placeholder="Nombre completo..." />} />
                      <Controller name="entregaCargo" control={control} render={({ field }) => <Input {...field} className="w-full h-6 text-xs p-1 mt-1" placeholder="Cargo..." />} />
                    </td>
                    <td className="p-2">
                      <Controller name="recibeNombre" control={control} render={({ field }) => <Input {...field} className="w-full h-6 text-xs p-1" placeholder="Nombre completo..." />} />
                      <Controller name="recibeCargo" control={control} render={({ field }) => <Input {...field} className="w-full h-6 text-xs p-1 mt-1" placeholder="Cargo..." />} />
                    </td>
                  </tr>
                </tbody>
              </table>
          </CardContent>
        </Card>
        <div className="flex justify-end mt-6">
            <Button type="submit" disabled={isSaving}>
                {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                {isSaving ? 'Guardando...' : 'Guardar Informe'}
            </Button>
        </div>
      </form>
    </div>
  );
}
