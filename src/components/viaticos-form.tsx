

"use client";

import React, { useRef, useEffect, useCallback, useState } from 'react';
import { useForm, useFieldArray, Controller, useFormContext } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ViaticosDataSchema, type ViaticosData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Save, PlusCircle, Trash2, CalendarIcon, ChevronsUpDown, Check, Loader2, Search, Upload } from 'lucide-react';
import SignatureCanvas, { type SignatureCanvasRef } from '@/components/signature-canvas';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format, differenceInCalendarDays, isSameDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { getViaticoRates, viaticosData, transporteUrbanoData, alimentacionData } from '@/lib/viaticos-data';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { useToast } from "@/hooks/use-toast";
import { findInventarioByCedula, getUserProfile } from '@/app/actions';
import { auth } from '@/lib/firebase';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";


interface ViaticosFormProps {
  initialData?: Partial<ViaticosData>;
  readOnly?: boolean;
  onSubmit?: (data: ViaticosData) => Promise<void>;
  isLoading?: boolean;
}


const formatCurrency = (value: number | undefined | null) => {
  if (value === undefined || value === null) return '$ 0';
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

const lideresDeProceso = [
  {
    nombre: 'DIANA CAROLINA GIRALDO ROSERO',
    cargo: 'COORDINADOR DE SOPORTE',
    area: 'GERENCIA DE TI',
  },
  {
    nombre: 'DAYANA ALEJANDRA RODRIGUEZ PEREZ',
    cargo: 'ASISTENTE ADMINISTRATIVO',
    area: 'ADMINISTRATIVA',
  },
  {
    nombre: 'NARVAEZ SAENZ ANGELA ESTHER',
    cargo: 'COORDINADORA REGIONAL BSUR',
    area: 'SERVICIOS',
  },
  {
    nombre: 'CLAUDIA PATRICIA IBAÑEZ PAREDES',
    cargo: 'ANALISTA DE OPERACIONES',
    area: 'OPERACIONES',
  },
];

const allLocationsOptions = viaticosData.map(item => ({
  label: item.municipio,
  value: item.municipio,
}));

const ComboboxField = ({ name, options, placeholder, readOnly }: { name: string, options: {label: string, value: string}[], placeholder: string, readOnly?: boolean }) => {
  const form = useFormContext<ViaticosData>();
  const { control } = form;
  const [open, setOpen] = React.useState(false);
  
  if (readOnly) {
    const field = form.getValues(name as any);
    return <p className="h-6 text-xs p-1">{field || "N/A"}</p>
  }

  return (
    <FormField
      control={control}
      name={name as any}
      render={({ field }) => (
        <FormItem className="flex flex-col">
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <FormControl>
                <Button
                  variant="ghost"
                  role="combobox"
                  aria-expanded={open}
                  className={cn(
                    "w-full h-6 text-xs justify-between font-normal px-2",
                    !field.value && "text-muted-foreground"
                  )}
                >
                  {field.value
                    ? options.find((option) => option.value === field.value)?.label
                    : placeholder}
                  <ChevronsUpDown className="ml-2 h-3 w-3 shrink-0 opacity-50" />
                </Button>
              </FormControl>
            </PopoverTrigger>
            <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
              <Command>
                <CommandInput placeholder="Buscar..." className="h-9 text-xs" />
                <CommandList>
                    <CommandEmpty>No se encontraron resultados.</CommandEmpty>
                    <CommandGroup>
                    {options.map((option) => (
                        <CommandItem
                          value={option.value}
                          key={option.value}
                          onSelect={(currentValue) => {
                              field.onChange(currentValue === field.value ? "" : currentValue);
                              setOpen(false);
                          }}
                        >
                          <Check
                              className={cn(
                              "mr-2 h-4 w-4",
                              option.value === field.value ? "opacity-100" : "opacity-0"
                              )}
                          />
                          {option.label}
                        </CommandItem>
                    ))}
                    </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
          <FormMessage className="text-xxs" />
        </FormItem>
      )}
    />
  );
};

const DatePickerInPopover = ({ value, onChange, readOnly }: { value?: Date, onChange: (date?: Date) => void, readOnly?: boolean }) => {
    const [open, setOpen] = React.useState(false);
    
    if (readOnly) {
      return <p className="h-6 text-xs p-1">{value ? format(new Date(value), 'P', { locale: es }) : 'N/A'}</p>;
    }

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button variant="ghost" className={cn("w-full h-6 text-xs justify-start text-left font-normal", !value && "text-muted-foreground")}>
                    <CalendarIcon className="mr-2 h-3 w-3" />
                    {value ? format(new Date(value), 'P', { locale: es }) : <span>Seleccionar fecha</span>}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
                <Calendar
                    mode="single"
                    selected={value}
                    onSelect={(date) => {
                        onChange(date);
                        setOpen(false);
                    }}
                    initialFocus
                    locale={es}
                />
            </PopoverContent>
        </Popover>
    );
};

const ViaticosFormContent = ({ readOnly = false }: { readOnly?: boolean }) => {
    const form = useFormContext<ViaticosData>();
    const [isSearching, setIsSearching] = useState(false);
    const { toast } = useToast();
    const descriptionRef = useRef<HTMLTextAreaElement>(null);
    
    const solicitanteSignatureRef = useRef<SignatureCanvasRef>(null);
    const autorizaSignatureRef = useRef<SignatureCanvasRef>(null);

    const [solicitanteSignatureMethod, setSolicitanteSignatureMethod] = useState<'draw' | 'upload'>('draw');
    const [autorizaSignatureMethod, setAutorizaSignatureMethod] = useState<'draw' | 'upload'>('draw');
    
    const [uploadedSolicitanteSignature, setUploadedSolicitanteSignature] = useState<string | null>(null);
    const [uploadedAutorizaSignature, setUploadedAutorizaSignature] = useState<string | null>(null);

    const solicitanteFileInputRef = useRef<HTMLInputElement>(null);
    const autorizaFileInputRef = useRef<HTMLInputElement>(null);

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "items",
    });

    const { watch, setValue, getValues } = form;

    const handleClearSearch = () => {
        setValue('documentoIdentidad', '');
        setValue('regional', '');
        setValue('ciudadMunicipio', 'EL CARMEN DE BOLIVAR');
        setValue('nombreTrabajador', '');
        setValue('dependencia', '');
        setValue('cargo', '');
        setValue('nombreSuperior', '');
        toast({
            title: "Campos limpiados",
            description: "Los datos de la búsqueda han sido borrados.",
        });
    };

    const handleSearchByCedula = async () => {
        const cedula = getValues('documentoIdentidad');
        if (!cedula || cedula.trim() === '') {
            toast({
                title: "Documento Vacío",
                description: "Por favor, ingrese un número de documento para buscar.",
                variant: "destructive",
            });
            return;
        }

        setIsSearching(true);
        try {
            const inventarioData = await findInventarioByCedula(cedula);

            if (inventarioData) {
                setValue('regional', inventarioData.regional || '');
                setValue('ciudadMunicipio', inventarioData.ubicacion || '');
                setValue('nombreTrabajador', inventarioData.responsable || '');
                setValue('dependencia', inventarioData.dependencia || '');
                setValue('cargo', inventarioData.cargo || '');

                const normalizeString = (str: string) => (str || '').normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().trim().replace(/[.,]/g, '');
                const dependenciaNormalizada = normalizeString(inventarioData.dependencia);
                const liderEncontrado = lideresDeProceso.find(lider => normalizeString(lider.area).includes(dependenciaNormalizada));

                if (liderEncontrado) {
                    setValue('nombreSuperior', liderEncontrado.nombre);
                } else {
                    setValue('nombreSuperior', '');
                    if (inventarioData.dependencia) {
                        toast({
                            title: "Superior no asignado",
                            description: `No se pudo encontrar un líder para la dependencia "${inventarioData.dependencia}".`,
                            variant: "default",
                        });
                    }
                }

                toast({ title: "Datos Encontrados", description: `Se cargaron los datos para el responsable ${inventarioData.responsable}.` });
                descriptionRef.current?.focus();
            } else {
                toast({ title: "No se encontraron datos", description: "No se encontró ningún registro en el inventario con ese documento.", variant: "default" });
            }
        } catch (error) {
            console.error("Error searching by cedula:", error);
            toast({ title: "Error de Búsqueda", description: "Ocurrió un error al buscar el documento.", variant: "destructive" });
        } finally {
            setIsSearching(false);
        }
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            handleSearchByCedula();
        }
    };

    const calculateAndSetValues = useCallback((index: number) => {
        const allItems = getValues('items');
        if (!allItems || allItems.length === 0) return;

        const mainTripOrigin = allItems[0]?.origen;
        const currentItem = allItems[index];
        const { destino, fechaSalida, fechaRetorno } = currentItem;

        if (!fechaSalida || !fechaRetorno || new Date(fechaRetorno) < new Date(fechaSalida)) {
            setValue(`items.${index}.transporteIntermunicipal`, 0, { shouldDirty: true });
            setValue(`items.${index}.viaticoPernoctado`, 0, { shouldDirty: true });
            setValue(`items.${index}.viaticosSinPernoctar`, 0, { shouldDirty: true });
            setValue(`items.${index}.alimentacion`, 0, { shouldDirty: true });
            setValue(`items.${index}.transporteUrbano`, 0, { shouldDirty: true });
            return;
        }

        const rates = getViaticoRates(destino, mainTripOrigin);
        let transporteIntermunicipalRate = (rates && rates[2]) ? rates[2] : 0;
        if (allItems.length > 1) {
            transporteIntermunicipalRate /= 2;
        }
        setValue(`items.${index}.transporteIntermunicipal`, transporteIntermunicipalRate, { shouldDirty: true });

        const isSameDayTrip = isSameDay(new Date(fechaSalida), new Date(fechaRetorno));
        if (isSameDayTrip) {
            setValue(`items.${index}.viaticoPernoctado`, 0, { shouldDirty: true });
            setValue(`items.${index}.alimentacion`, 0, { shouldDirty: true });
            setValue(`items.${index}.transporteUrbano`, 0, { shouldDirty: true });
            const viaticosSinPernoctarRate = rates && rates[1] ? rates[1] : 0;
            setValue(`items.${index}.viaticosSinPernoctar`, viaticosSinPernoctarRate, { shouldDirty: true });
        } else {
            const noches = differenceInCalendarDays(new Date(fechaRetorno), new Date(fechaSalida));
            const pernoctadoRate = rates && rates[0] ? rates[0] : 0;
            setValue(`items.${index}.viaticoPernoctado`, noches * pernoctadoRate, { shouldDirty: true });
            setValue(`items.${index}.viaticosSinPernoctar`, 0, { shouldDirty: true });

            const destinoUpper = destino?.toUpperCase() || '';
            const principalesCiudades = ['CARTAGENA', 'BARRANQUILLA', 'SANTA MARTA', 'MONTERIA', 'SINCELEJO', 'BOGOTA', 'EL CARMEN DE BOLIVAR', 'MAGANGUE'];
            const esMunicipio = !principalesCiudades.includes(destinoUpper);
            const alimentacionRateInfo = esMunicipio ? alimentacionData.find(d => d.ciudad === 'MUNICIPIOS') : alimentacionData.find(d => d.ciudad.toUpperCase() === destinoUpper);
            setValue(`items.${index}.alimentacion`, noches * (alimentacionRateInfo?.valorDiario ?? 0), { shouldDirty: true });
            const transporteUrbanoRateInfo = esMunicipio ? transporteUrbanoData.find(d => d.ciudad === 'MUNICIPIOS') : transporteUrbanoData.find(d => d.ciudad.toUpperCase() === destinoUpper);
            setValue(`items.${index}.transporteUrbano`, noches * (transporteUrbanoRateInfo?.valorDiario ?? 0), { shouldDirty: true });
        }
    }, [getValues, setValue]);

    useEffect(() => {
        const subscription = watch((value, { name, type }) => {
            if (type === 'change' && name && name.startsWith('items.')) {
                const parts = name.split('.');
                if (parts.length >= 3 && !isNaN(parseInt(parts[1]))) {
                    const index = parseInt(parts[1], 10);
                    const fieldName = parts[2];
                    if (['origen', 'destino', 'fechaSalida', 'fechaRetorno'].includes(fieldName)) {
                        calculateAndSetValues(index);
                    }
                }
            }
        });
        return () => subscription.unsubscribe();
    }, [watch, calculateAndSetValues]);
    
    const items = form.watch('items');
    const totals = React.useMemo(() => {
        if (!items || !Array.isArray(items)) {
            return { transporteIntermunicipal: 0, transporteUrbano: 0, viaticoPernoctado: 0, viaticosSinPernoctar: 0, alimentacion: 0, total: 0 };
        }
        return items.reduce((acc, item) => {
            acc.transporteIntermunicipal += Number(item.transporteIntermunicipal) || 0;
            acc.transporteUrbano += Number(item.transporteUrbano) || 0;
            acc.viaticoPernoctado += Number(item.viaticoPernoctado) || 0;
            acc.viaticosSinPernoctar += Number(item.viaticosSinPernoctar) || 0;
            acc.alimentacion += Number(item.alimentacion) || 0;
            acc.total += (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernoctar) || 0) + (Number(item.alimentacion) || 0);
            return acc;
        }, { transporteIntermunicipal: 0, transporteUrbano: 0, viaticoPernoctado: 0, viaticosSinPernoctar: 0, alimentacion: 0, total: 0 });
    }, [items]);

    useEffect(() => {
        setValue('valorEnLetras', `SON: ${formatCurrency(totals.total)}`);
    }, [totals, setValue]);
    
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

    return (
        <div className="bg-white rounded-xl shadow-md relative overflow-hidden" id="viaticos-form-container">
            <div className="flex justify-center items-center border-b border-gray-400">
                <Image src="https://i.ibb.co/DZ4D1TL/ECABEZADO.png" alt="Encabezado Viáticos" width={1200} height={137} className="w-full object-contain" />
            </div>
            <div className="p-4 space-y-2">
                <div className="border border-gray-400 rounded-md text-xs">
                    <div className="grid grid-cols-12">
                        <div className="col-span-3 border-r border-gray-400 p-1"><FormLabel>REGIONAL:</FormLabel><FormField control={form.control} name="regional" render={({ field }) => (readOnly ? <p className="min-h-[24px]">{field.value}</p> : <Input {...field} className="h-6 text-xs mt-1 border-gray-300" />)} /></div>
                        <div className="col-span-5 border-r border-gray-400 p-1"><FormLabel>CIUDAD/MUNICIPIO:</FormLabel><ComboboxField name="ciudadMunicipio" options={allLocationsOptions} placeholder="Seleccionar ubicación" readOnly={readOnly} /></div>
                        <div className="col-span-4 p-1"><FormLabel>FECHA:</FormLabel><Controller control={form.control} name="fecha" render={({ field }) => <DatePickerInPopover value={field.value} onChange={field.onChange} readOnly={readOnly} />} /></div>
                    </div>
                    <div className="grid grid-cols-12 border-t border-gray-400">
                        <FormLabel className="col-span-3 border-r border-gray-400 p-1 capitalize">Nombre Trabajador:</FormLabel>
                        <div className="col-span-9 p-0.5"><Controller control={form.control} name="nombreTrabajador" render={({ field }) => (readOnly ? <p className="min-h-[24px] p-1">{field.value}</p> : <Input {...field as any} className="h-6 text-xs border-none focus-visible:ring-0" />)} /></div>
                    </div>
                    <div className="grid grid-cols-12 border-t border-gray-400">
                        <FormLabel className="col-span-3 border-r border-gray-400 p-1 capitalize">Documento de Identidad:</FormLabel>
                        <div className="col-span-9 p-0.5 flex items-center gap-1">
                            <Controller control={form.control} name="documentoIdentidad" render={({ field }) => (readOnly ? <p className="min-h-[24px] p-1 flex-grow">{field.value}</p> : <Input {...field as any} className="h-6 text-xs border-none focus-visible:ring-0 flex-grow" placeholder="Documento..." onKeyDown={handleKeyDown} />)} />
                            {!readOnly && (
                                <>
                                <Button type="button" variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={handleSearchByCedula} disabled={isSearching} title="Buscar por documento"><Search className="h-4 w-4 text-gray-500" /></Button>
                                <Button type="button" variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={handleClearSearch} disabled={isSearching} title="Limpiar búsqueda"><Trash2 className="h-4 w-4 text-red-500" /></Button>
                                </>
                            )}
                        </div>
                    </div>
                    {['cargo', 'dependencia', 'nombreSuperior'].map(fieldName => (
                        <div key={fieldName} className="grid grid-cols-12 border-t border-gray-400">
                            <FormLabel className="col-span-3 border-r border-gray-400 p-1 capitalize">{fieldName.replace(/([A-Z])/g, ' $1')}:</FormLabel>
                            <div className="col-span-9 p-0.5"><Controller control={form.control} name={fieldName as keyof ViaticosData} render={({ field }) => (readOnly ? <p className="min-h-[24px] p-1">{field.value as string}</p> : <Input {...field as any} className="h-6 text-xs border-none focus-visible:ring-0" />)} /></div>
                        </div>
                    ))}
                    <div className="grid grid-cols-12 border-t border-gray-400 min-h-[60px]">
                        <FormLabel className="col-span-3 border-r border-gray-400 p-1">Descripcion</FormLabel>
                        <div className="col-span-9 p-0.5"><Controller control={form.control} name="descripcion" render={({ field }) => (readOnly ? <p className="min-h-[24px] p-1 whitespace-pre-wrap">{field.value}</p> : <Textarea {...field} ref={descriptionRef} className="h-full text-xs border-none focus-visible:ring-0" />)} /></div>
                    </div>
                </div>

                <div className="border border-gray-400 rounded-md overflow-hidden text-xs">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-gray-100 [&_th]:p-1 [&_th]:border-r [&_th]:border-gray-400 [&_th:last-child]:border-r-0">
                                <TableHead>Fecha de salida</TableHead>
                                <TableHead>Fecha de retorno</TableHead>
                                <TableHead>Ciudad/ Municipio Origen</TableHead>
                                <TableHead>Ciudad/ Municipio Destino</TableHead>
                                <TableHead>Transporte Intermunicipal</TableHead>
                                <TableHead>Transporte Urbano</TableHead>
                                <TableHead>Viatico Pernoctado</TableHead>
                                <TableHead>Viaticos sin Pernoctar</TableHead>
                                <TableHead>Alimentación</TableHead>
                                <TableHead>Total</TableHead>
                                {!readOnly && <TableHead className="w-[40px]"></TableHead>}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {fields.map((item, index) => {
                                const rowTotal = (Number(items[index]?.transporteIntermunicipal) || 0) + (Number(items[index]?.transporteUrbano) || 0) + (Number(items[index]?.viaticoPernoctado) || 0) + (Number(items[index]?.viaticosSinPernoctar) || 0) + (Number(items[index]?.alimentacion) || 0);
                                return (
                                    <TableRow key={item.id} className="[&_td]:p-0.5 [&_td]:border-r [&_td]:border-gray-400 [&_td:last-child]:border-r-0">
                                        <TableCell><Controller control={form.control} name={`items.${index}.fechaSalida`} render={({ field }) => <DatePickerInPopover value={field.value} onChange={field.onChange} readOnly={readOnly} />} /></TableCell>
                                        <TableCell><Controller control={form.control} name={`items.${index}.fechaRetorno`} render={({ field }) => <DatePickerInPopover value={field.value} onChange={field.onChange} readOnly={readOnly} />} /></TableCell>
                                        <TableCell><ComboboxField name={`items.${index}.origen`} options={allLocationsOptions} placeholder="Origen" readOnly={readOnly}/></TableCell>
                                        <TableCell><ComboboxField name={`items.${index}.destino`} options={allLocationsOptions} placeholder="Destino" readOnly={readOnly}/></TableCell>
                                        <TableCell><Controller control={form.control} name={`items.${index}.transporteIntermunicipal`} render={({ field }) => (readOnly ? <p className="text-right p-1">{formatCurrency(field.value)}</p> : <Input type="number" {...field} className="h-6 text-xs border-none focus-visible:ring-0 text-right" />)} /></TableCell>
                                        <TableCell><Controller control={form.control} name={`items.${index}.transporteUrbano`} render={({ field }) => (readOnly ? <p className="text-right p-1">{formatCurrency(field.value)}</p> : <Input type="number" {...field} className="h-6 text-xs border-none focus-visible:ring-0 text-right" />)} /></TableCell>
                                        <TableCell><Controller control={form.control} name={`items.${index}.viaticoPernoctado`} render={({ field }) => (readOnly ? <p className="text-right p-1">{formatCurrency(field.value)}</p> : <Input type="number" {...field} className="h-6 text-xs border-none focus-visible:ring-0 text-right" />)} /></TableCell>
                                        <TableCell><Controller control={form.control} name={`items.${index}.viaticosSinPernoctar`} render={({ field }) => (readOnly ? <p className="text-right p-1">{formatCurrency(field.value)}</p> : <Input type="number" {...field} className="h-6 text-xs border-none focus-visible:ring-0 text-right" />)} /></TableCell>
                                        <TableCell><Controller control={form.control} name={`items.${index}.alimentacion`} render={({ field }) => (readOnly ? <p className="text-right p-1">{formatCurrency(field.value)}</p> : <Input type="number" {...field} className="h-6 text-xs border-none focus-visible:ring-0 text-right" />)} /></TableCell>
                                        <TableCell className="font-bold text-right">{formatCurrency(rowTotal)}</TableCell>
                                        {!readOnly && <TableCell className="text-center"><Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => remove(index)}><Trash2 className="h-3 w-3 text-destructive" /></Button></TableCell>}
                                    </TableRow>
                                )
                            })}
                        </TableBody>
                        <TableFooter>
                            <TableRow className="bg-gray-100 font-bold [&_td]:p-1 [&_td]:border-r [&_td]:border-gray-400 [&_td:last-child]:border-r-0 text-right">
                                <TableCell colSpan={4} className="text-center">Total</TableCell>
                                <TableCell>{formatCurrency(totals.transporteIntermunicipal)}</TableCell>
                                <TableCell>{formatCurrency(totals.transporteUrbano)}</TableCell>
                                <TableCell>{formatCurrency(totals.viaticoPernoctado)}</TableCell>
                                <TableCell>{formatCurrency(totals.viaticosSinPernoctar)}</TableCell>
                                <TableCell>{formatCurrency(totals.alimentacion)}</TableCell>
                                <TableCell>{formatCurrency(totals.total)}</TableCell>
                                {!readOnly && <TableCell></TableCell>}
                            </TableRow>
                        </TableFooter>
                    </Table>
                    {!readOnly && <Button type="button" onClick={() => append({ fechaSalida: new Date(), fechaRetorno: new Date(), origen: '', destino: '', transporteIntermunicipal: 0, transporteUrbano: 0, viaticoPernoctado: 0, viaticosSinPernoctar: 0, alimentacion: 0, })} variant="outline" size="sm" className="m-1"><PlusCircle className="mr-2 h-4 w-4"/>Agregar Fila</Button>}
                </div>
                <div className="border border-gray-400 rounded-md grid grid-cols-12 text-xs">
                    <FormLabel className="col-span-2 border-r border-gray-400 p-1 font-bold">Valor en letras:</FormLabel>
                    <div className="col-span-10 p-0.5"><Controller control={form.control} name="valorEnLetras" render={({ field }) => (readOnly ? <p className="font-bold min-h-[24px] p-1">{field.value}</p> : <Input {...field} placeholder="SON: CERO PESOS M/CTE" className="h-full font-bold text-xs border-none focus-visible:ring-0" />)} /></div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 text-xs">
                    <div className="border border-gray-400 rounded-md p-2 space-y-2">
                        {!readOnly && (
                            <Tabs defaultValue="draw" onValueChange={(value) => setSolicitanteSignatureMethod(value as any)}>
                                <TabsList className="grid w-full grid-cols-2 h-8">
                                    <TabsTrigger value="draw" className="text-xxs px-1">Dibujar Firma</TabsTrigger>
                                    <TabsTrigger value="upload" className="text-xxs px-1">Subir Firma</TabsTrigger>
                                </TabsList>
                                <TabsContent value="draw" className="mt-2">
                                    <SignatureCanvas ref={solicitanteSignatureRef} width={400} height={100} className="w-full bg-gray-50" />
                                </TabsContent>
                                <TabsContent value="upload" className="mt-2 flex items-center justify-center h-[100px] bg-gray-50 rounded-md">
                                    {uploadedSolicitanteSignature ? (
                                        <Image src={uploadedSolicitanteSignature} alt="Firma Solicitante" width={200} height={100} className="object-contain" />
                                    ) : (
                                        <Button type="button" variant="outline" onClick={() => solicitanteFileInputRef.current?.click()}>
                                            <Upload className="mr-2 h-4 w-4" /> Subir
                                        </Button>
                                    )}
                                    <input type="file" ref={solicitanteFileInputRef} className="hidden" accept="image/png, image/jpeg" onChange={(e) => handleFileUpload(e, setUploadedSolicitanteSignature)} />
                                </TabsContent>
                            </Tabs>
                        )}
                        <Controller control={form.control} name="firmaSolicitanteNombre" render={({ field }) => <div className="border-t border-gray-400 pt-1"><FormLabel className="block">Nombre y Firma Solicitante:</FormLabel>{readOnly ? <p className="min-h-[24px] p-1">{field.value}</p> : <Input {...field as any} className="h-6 text-xs border-none focus-visible:ring-0" />}</div>} />
                    </div>
                    <div className="border border-gray-400 rounded-md p-2 space-y-2">
                         {!readOnly && (
                            <Tabs defaultValue="draw" onValueChange={(value) => setAutorizaSignatureMethod(value as any)}>
                                <TabsList className="grid w-full grid-cols-2 h-8">
                                    <TabsTrigger value="draw" className="text-xxs px-1">Dibujar Firma</TabsTrigger>
                                    <TabsTrigger value="upload" className="text-xxs px-1">Subir Firma</TabsTrigger>
                                </TabsList>
                                <TabsContent value="draw" className="mt-2">
                                    <SignatureCanvas ref={autorizaSignatureRef} width={400} height={100} className="w-full bg-gray-50" />
                                </TabsContent>
                                <TabsContent value="upload" className="mt-2 flex items-center justify-center h-[100px] bg-gray-50 rounded-md">
                                    {uploadedAutorizaSignature ? (
                                        <Image src={uploadedAutorizaSignature} alt="Firma Autoriza" width={200} height={100} className="object-contain" />
                                    ) : (
                                        <Button type="button" variant="outline" onClick={() => autorizaFileInputRef.current?.click()}>
                                            <Upload className="mr-2 h-4 w-4" /> Subir
                                        </Button>
                                    )}
                                    <input type="file" ref={autorizaFileInputRef} className="hidden" accept="image/png, image/jpeg" onChange={(e) => handleFileUpload(e, setUploadedAutorizaSignature)} />
                                </TabsContent>
                            </Tabs>
                         )}
                        <Controller control={form.control} name="firmaAutorizaNombre" render={({ field }) => <div className="border-t border-gray-400 pt-1"><FormLabel className="block">Nombre y Firma de quien autoriza:</FormLabel>{readOnly ? <p className="min-h-[24px] p-1">{field.value}</p> : <Input {...field as any} className="h-6 text-xs border-none focus-visible:ring-0" />}</div>} />
                    </div>
                </div>
            </div>
            <div className="flex justify-center items-center border-t border-gray-400">
                <Image src="https://i.ibb.co/4w1zvJKL/pie-de-pagina.png" alt="Pie de página" width={1200} height={60} className="w-full object-contain" />
            </div>
        </div>
    );
}

const defaultFormValues: Partial<ViaticosData> = {
  items: [{
    fechaSalida: new Date(),
    fechaRetorno: new Date(),
    origen: '',
    destino: '',
    transporteIntermunicipal: 0,
    transporteUrbano: 0,
    viaticoPernoctado: 0,
    viaticosSinPernoctar: 0,
    alimentacion: 0
  }],
};


export function ViaticosForm({ initialData, readOnly = false, onSubmit, isLoading = false }: ViaticosFormProps) {
  const form = useForm<ViaticosData>({
    resolver: zodResolver(ViaticosDataSchema),
    defaultValues: initialData || defaultFormValues
  });
  
  const [loadingProfile, setLoadingProfile] = useState(!readOnly && !initialData);

  useEffect(() => {
    if (readOnly || initialData) return;
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (user) {
        const userProfile = await getUserProfile(user.uid);
        if (userProfile) {
          form.reset({
            regional: '',
            ciudadMunicipio: 'EL CARMEN DE BOLIVAR',
            fecha: new Date(),
            nombreTrabajador: userProfile.displayName || '',
            documentoIdentidad: userProfile.documentoIdentidad || '',
            cargo: userProfile.cargo || '',
            dependencia: userProfile.dependencia || '',
            nombreSuperior: userProfile.nombreSuperior || '',
            descripcion: '',
            items: [{
              fechaSalida: new Date(),
              fechaRetorno: new Date(),
              origen: '',
              destino: '',
              transporteIntermunicipal: 0,
              transporteUrbano: 0,
              viaticoPernoctado: 0,
              viaticosSinPernoctar: 0,
              alimentacion: 0
            }],
            valorEnLetras: '',
            status: 'Pendiente',
            firmaSolicitanteNombre: userProfile.displayName || '',
          });
        }
      }
      setLoadingProfile(false);
    });
    return () => unsubscribe();
  }, [form, initialData, readOnly]);

  const handleFormSubmit = (data: ViaticosData) => {
      if (onSubmit) {
          onSubmit(data);
      }
  }
  
  if (loadingProfile && !readOnly) {
    return (
      <div className="w-full space-y-4">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-40 w-full" />
        <div className="flex justify-end">
          <Skeleton className="h-10 w-32" />
        </div>
      </div>
    );
  }

  return (
    <Form {...form}>
        <form onSubmit={form.handleSubmit(handleFormSubmit)}>
            <ViaticosFormContent readOnly={readOnly}/>
            {!readOnly && (
                <div className="flex justify-end mt-6">
                    <Button type="submit" disabled={isLoading}>
                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                        {isLoading ? 'Guardando...' : 'Guardar Viático'}
                    </Button>
                </div>
            )}
        </form>
    </Form>
  )
}
