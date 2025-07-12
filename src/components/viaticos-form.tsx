
"use client";

import React, { useRef, useEffect, useCallback, useState } from 'react';
import { useForm, useFieldArray, useFormContext, type Control } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ViaticosDataSchema, type ViaticosData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Save, PlusCircle, Trash2, CalendarIcon, ChevronsUpDown, Check, Loader2, Search } from 'lucide-react';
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
import { findInventarioByCedula } from '@/app/actions';

interface ViaticosFormProps {
  onSubmit: (data: ViaticosData) => Promise<void>;
  isLoading: boolean;
  initialData: Partial<ViaticosData>;
}

// Function to format numbers as currency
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

const ComboboxField = ({ name, options, placeholder }: { name: string, options: {label: string, value: string}[], placeholder: string }) => {
  const { control } = useFormContext<ViaticosData>();
  const [open, setOpen] = React.useState(false);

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

const DatePickerInPopover = ({ value, onChange }: { value?: Date, onChange: (date?: Date) => void }) => {
    const [open, setOpen] = React.useState(false);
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


export function ViaticosForm({ onSubmit, isLoading, initialData }: ViaticosFormProps) {
  const form = useForm<ViaticosData>({
    resolver: zodResolver(ViaticosDataSchema),
    defaultValues: {
        regional: '',
        ciudadMunicipio: 'EL CARMEN DE BOLIVAR',
        fecha: new Date(),
        nombreTrabajador: '',
        documentoIdentidad: '',
        cargo: '',
        dependencia: '',
        nombreSuperior: '',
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
            alimentacion: 0,
        }],
        valorEnLetras: '',
        firmaSolicitanteNombre: '',
        firmaAutorizaNombre: '',
        ...initialData
    },
  });

  const [isSearching, setIsSearching] = useState(false);
  const { toast } = useToast();
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });
  
  const { watch, setValue, getValues, reset } = form;

  useEffect(() => {
    reset({
        regional: '',
        ciudadMunicipio: 'EL CARMEN DE BOLIVAR',
        fecha: new Date(),
        nombreTrabajador: '',
        documentoIdentidad: '',
        cargo: '',
        dependencia: '',
        nombreSuperior: '',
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
            alimentacion: 0,
        }],
        valorEnLetras: '',
        firmaSolicitanteNombre: '',
        firmaAutorizaNombre: '',
      ...initialData,
    });
  }, [initialData, reset]);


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
            // Set fields from inventory
            setValue('regional', inventarioData.regional || '');
            setValue('ciudadMunicipio', inventarioData.ubicacion || '');
            setValue('nombreTrabajador', inventarioData.responsable || '');
            setValue('dependencia', inventarioData.dependencia || '');
            setValue('cargo', inventarioData.cargo || '');

            // Find and set the superior based on the employee's department
            const normalizeString = (str: string) => 
                (str || '')
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "") // Remove accents
                .toUpperCase()
                .trim()
                .replace(/[.,]/g, ''); // Remove dots and commas
            
            const dependenciaNormalizada = normalizeString(inventarioData.dependencia);
            
            const liderEncontrado = lideresDeProceso.find(lider => {
                const areaLiderNormalizada = normalizeString(lider.area);
                return dependenciaNormalizada.includes(areaLiderNormalizada);
            });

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
            
            toast({
                title: "Datos Encontrados",
                description: `Se cargaron los datos para el responsable ${inventarioData.responsable}.`,
            });
            descriptionRef.current?.focus();

        } else {
            toast({
                title: "No se encontraron datos",
                description: "No se encontró ningún registro en el inventario con ese documento.",
                variant: "default",
            });
        }
    } catch (error) {
        console.error("Error searching by cedula:", error);
        toast({
            title: "Error de Búsqueda",
            description: "Ocurrió un error al buscar el documento.",
            variant: "destructive",
        });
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
      // Clear values if dates are invalid
      setValue(`items.${index}.transporteIntermunicipal`, 0, { shouldDirty: true });
      setValue(`items.${index}.viaticoPernoctado`, 0, { shouldDirty: true });
      setValue(`items.${index}.viaticosSinPernoctar`, 0, { shouldDirty: true });
      setValue(`items.${index}.alimentacion`, 0, { shouldDirty: true });
      setValue(`items.${index}.transporteUrbano`, 0, { shouldDirty: true });
      return;
    }

    const rates = getViaticoRates(destino, mainTripOrigin);
    let transporteIntermunicipalRate = (rates && rates[2]) ? rates[2] : 0;
    
    // Divide transportation by 2 for any leg of a multi-leg trip
    if (allItems.length > 1) {
      transporteIntermunicipalRate /= 2;
    }
    setValue(`items.${index}.transporteIntermunicipal`, transporteIntermunicipalRate, { shouldDirty: true });

    const isSameDayTrip = isSameDay(new Date(fechaSalida), new Date(fechaRetorno));

    if (isSameDayTrip) {
      // SAME-DAY TRIP LOGIC
      setValue(`items.${index}.viaticoPernoctado`, 0, { shouldDirty: true });
      setValue(`items.${index}.alimentacion`, 0, { shouldDirty: true });
      setValue(`items.${index}.transporteUrbano`, 0, { shouldDirty: true });
      
      const viaticosSinPernoctarRate = rates && rates[1] ? rates[1] : 0;
      setValue(`items.${index}.viaticosSinPernoctar`, viaticosSinPernoctarRate, { shouldDirty: true });

    } else {
      // OVERNIGHT TRIP LOGIC
      const noches = differenceInCalendarDays(new Date(fechaRetorno), new Date(fechaSalida));
      
      const pernoctadoRate = rates && rates[0] ? rates[0] : 0;
      setValue(`items.${index}.viaticoPernoctado`, noches * pernoctadoRate, { shouldDirty: true });
      setValue(`items.${index}.viaticosSinPernoctar`, 0, { shouldDirty: true });

      const destinoUpper = destino?.toUpperCase() || '';
      const principalesCiudades = ['CARTAGENA', 'BARRANQUILLA', 'SANTA MARTA', 'MONTERIA', 'SINCELEJO', 'BOGOTA', 'EL CARMEN DE BOLIVAR', 'MAGANGUE'];
      const esMunicipio = !principalesCiudades.includes(destinoUpper);

      // Alimentacion
      const alimentacionRateInfo = esMunicipio
        ? alimentacionData.find(d => d.ciudad === 'MUNICIPIOS')
        : alimentacionData.find(d => d.ciudad.toUpperCase() === destinoUpper);
      const alimentacionRate = alimentacionRateInfo?.valorDiario ?? 0;
      setValue(`items.${index}.alimentacion`, noches * alimentacionRate, { shouldDirty: true });

      // Transporte Urbano
      const transporteUrbanoRateInfo = esMunicipio
        ? transporteUrbanoData.find(d => d.ciudad === 'MUNICIPIOS')
        : transporteUrbanoData.find(d => d.ciudad.toUpperCase() === destinoUpper);
      const transporteUrbanoRate = transporteUrbanoRateInfo?.valorDiario ?? 0;
      setValue(`items.${index}.transporteUrbano`, noches * transporteUrbanoRate, { shouldDirty: true });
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

  const solicitanteSignatureRef = useRef<SignatureCanvasRef>(null);
  const autorizaSignatureRef = useRef<SignatureCanvasRef>(null);
  
  const handleFormSubmit = (data: ViaticosData) => {
    const solicitanteFirma = solicitanteSignatureRef.current?.toDataURL();
    const autorizaFirma = autorizaSignatureRef.current?.toDataURL();

    const finalData = {
      ...data,
      firmaSolicitanteFirma: solicitanteFirma || '',
      firmaAutorizaFirma: autorizaFirma || '',
    };
    
    onSubmit(finalData);
  };
  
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
      const rowTotal = (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernoctar) || 0) + (Number(item.alimentacion) || 0);
      acc.total += rowTotal;
      return acc;
    }, {
      transporteIntermunicipal: 0,
      transporteUrbano: 0,
      viaticoPernoctado: 0,
      viaticosSinPernoctar: 0,
      alimentacion: 0,
      total: 0,
    });
  }, [items]);
  
  useEffect(() => {
    setValue('valorEnLetras', `SON: ${formatCurrency(totals.total)}`);
  }, [totals, setValue]);


  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleFormSubmit)}>
        <div className="bg-white rounded-xl shadow-md relative overflow-hidden" id="viaticos-form-container">
            <div 
                className="absolute right-0 top-1/2 transform -translate-y-1/2 -mr-3 text-xs font-bold text-gray-400"
                style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg) translateY(50%)', right: '-12px', top: 'auto', bottom: '20%' }}
            >
                VIGILADO Supersalud
            </div>
            <div className="flex justify-center items-center border-b border-gray-400">
                <Image 
                    src="https://i.ibb.co/DZ4D1TL/ECABEZADO.png" 
                    alt="Encabezado Viáticos" 
                    width={1200}
                    height={137}
                    className="w-full object-contain"
                />
            </div>
          <div className="p-4 space-y-2">
              {/* Top Info Section */}
              <div className="border border-gray-400 rounded-md text-xs">
                  <div className="grid grid-cols-12">
                      <div className="col-span-3 border-r border-gray-400 p-1"><FormLabel>REGIONAL:</FormLabel><FormField control={form.control} name="regional" render={({ field }) => <Input {...field} className="h-6 text-xs mt-1 border-gray-300" />} /></div>
                      <div className="col-span-5 border-r border-gray-400 p-1">
                          <FormLabel>CIUDAD/MUNICIPIO:</FormLabel>
                          <ComboboxField name="ciudadMunicipio" options={allLocationsOptions} placeholder="Seleccionar ubicación" />
                      </div>
                      <div className="col-span-4 p-1">
                          <FormLabel>FECHA:</FormLabel>
                          <FormField control={form.control} name="fecha" render={({ field }) => <DatePickerInPopover value={field.value} onChange={field.onChange} />} />
                      </div>
                  </div>
                  <div className="grid grid-cols-12 border-t border-gray-400">
                      <FormLabel className="col-span-3 border-r border-gray-400 p-1 capitalize">Nombre Trabajador:</FormLabel>
                      <div className="col-span-9 p-0.5">
                          <FormField control={form.control} name="nombreTrabajador" render={({ field }) => <Input {...field as any} className="h-6 text-xs border-none focus-visible:ring-0" />} />
                      </div>
                  </div>
                  <div className="grid grid-cols-12 border-t border-gray-400">
                      <FormLabel className="col-span-3 border-r border-gray-400 p-1 capitalize">Documento de Identidad:</FormLabel>
                      <div className="col-span-9 p-0.5 flex items-center gap-1">
                          <FormField control={form.control} name="documentoIdentidad" render={({ field }) => (
                              <Input {...field} className="h-6 text-xs border-none focus-visible:ring-0 flex-grow" placeholder="Documento..." onKeyDown={handleKeyDown} />
                          )} />
                          <Button type="button" variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={handleSearchByCedula} disabled={isSearching} title="Buscar por documento">
                              {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4 text-gray-500" />}
                          </Button>
                          <Button type="button" variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={handleClearSearch} disabled={isSearching} title="Limpiar búsqueda">
                              <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                      </div>
                  </div>
                  
                  {['cargo', 'dependencia', 'nombreSuperior'].map(fieldName => (
                      <div key={fieldName} className="grid grid-cols-12 border-t border-gray-400">
                          <FormLabel className="col-span-3 border-r border-gray-400 p-1 capitalize">{fieldName.replace(/([A-Z])/g, ' $1')}:</FormLabel>
                          <div className="col-span-9 p-0.5"><FormField control={form.control} name={fieldName as keyof ViaticosData} render={({ field }) => <Input {...field as any} className="h-6 text-xs border-none focus-visible:ring-0" />} /></div>
                      </div>
                  ))}

                   <div className="grid grid-cols-12 border-t border-gray-400 min-h-[60px]">
                      <FormLabel className="col-span-3 border-r border-gray-400 p-1">Descripcion</FormLabel>
                      <div className="col-span-9 p-0.5"><FormField control={form.control} name="descripcion" render={({ field }) => <Textarea {...field} ref={descriptionRef} className="h-full text-xs border-none focus-visible:ring-0" />} /></div>
                  </div>
              </div>

              {/* Table Section */}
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
                              <TableHead className="w-[40px]"></TableHead>
                          </TableRow>
                      </TableHeader>
                      <TableBody>
                          {fields.map((item, index) => {
                               const rowTotal = (Number(items[index]?.transporteIntermunicipal) || 0) + (Number(items[index]?.transporteUrbano) || 0) + (Number(items[index]?.viaticoPernoctado) || 0) + (Number(items[index]?.viaticosSinPernoctar) || 0) + (Number(items[index]?.alimentacion) || 0);
                              return (
                                  <TableRow key={item.id} className="[&_td]:p-0.5 [&_td]:border-r [&_td]:border-gray-400 [&_td:last-child]:border-r-0">
                                      <TableCell><FormField control={form.control} name={`items.${index}.fechaSalida`} render={({ field }) => <DatePickerInPopover value={field.value} onChange={field.onChange} />} /></TableCell>
                                      <TableCell><FormField control={form.control} name={`items.${index}.fechaRetorno`} render={({ field }) => <DatePickerInPopover value={field.value} onChange={field.onChange} />} /></TableCell>
                                      <TableCell>
                                          <ComboboxField name={`items.${index}.origen`} options={allLocationsOptions} placeholder="Origen" />
                                      </TableCell>
                                      <TableCell>
                                          <ComboboxField name={`items.${index}.destino`} options={allLocationsOptions} placeholder="Destino" />
                                      </TableCell>
                                      <TableCell><FormField control={form.control} name={`items.${index}.transporteIntermunicipal`} render={({ field }) => <Input type="number" {...field} className="h-6 text-xs border-none focus-visible:ring-0 text-right" />} /></TableCell>
                                      <TableCell><FormField control={form.control} name={`items.${index}.transporteUrbano`} render={({ field }) => <Input type="number" {...field} className="h-6 text-xs border-none focus-visible:ring-0 text-right" />} /></TableCell>
                                      <TableCell><FormField control={form.control} name={`items.${index}.viaticoPernoctado`} render={({ field }) => <Input type="number" {...field} className="h-6 text-xs border-none focus-visible:ring-0 text-right" />} /></TableCell>
                                      <TableCell><FormField control={form.control} name={`items.${index}.viaticosSinPernoctar`} render={({ field }) => <Input type="number" {...field} className="h-6 text-xs border-none focus-visible:ring-0 text-right" />} /></TableCell>
                                      <TableCell><FormField control={form.control} name={`items.${index}.alimentacion`} render={({ field }) => <Input type="number" {...field} className="h-6 text-xs border-none focus-visible:ring-0 text-right" />} /></TableCell>
                                      <TableCell className="font-bold text-right">{formatCurrency(rowTotal)}</TableCell>
                                      <TableCell className="text-center"><Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => remove(index)}><Trash2 className="h-3 w-3 text-destructive" /></Button></TableCell>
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
                               <TableCell></TableCell>
                          </TableRow>
                      </TableFooter>
                  </Table>
                  <Button type="button" onClick={() => append({
                      fechaSalida: new Date(),
                      fechaRetorno: new Date(),
                      origen: '',
                      destino: '',
                      transporteIntermunicipal: 0,
                      transporteUrbano: 0,
                      viaticoPernoctado: 0,
                      viaticosSinPernoctar: 0,
                      alimentacion: 0,
                  })} variant="outline" size="sm" className="m-1"><PlusCircle className="mr-2 h-4 w-4"/>Agregar Fila</Button>
              </div>
               <div className="border border-gray-400 rounded-md grid grid-cols-12 text-xs">
                  <FormLabel className="col-span-2 border-r border-gray-400 p-1 font-bold">Valor en letras:</FormLabel>
                  <div className="col-span-10 p-0.5"><FormField control={form.control} name="valorEnLetras" render={({ field }) => <Input {...field} placeholder="SON: CERO PESOS M/CTE" className="h-full font-bold text-xs border-none focus-visible:ring-0" />} /></div>
              </div>

              {/* Signature Section */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 text-xs">
                  <div className="border border-gray-400 rounded-md p-2 space-y-2">
                      <SignatureCanvas ref={solicitanteSignatureRef} width={400} height={100} className="w-full" />
                      <FormField control={form.control} name="firmaSolicitanteNombre" render={({ field }) => <div className="border-t border-gray-400 pt-1"><FormLabel className="block">Nombre y Firma Solicitante:</FormLabel><Input {...field} className="h-6 text-xs border-none focus-visible:ring-0" /></div>} />
                  </div>
                  <div className="border border-gray-400 rounded-md p-2 space-y-2">
                       <SignatureCanvas ref={autorizaSignatureRef} width={400} height={100} className="w-full" />
                      <FormField control={form.control} name="firmaAutorizaNombre" render={({ field }) => <div className="border-t border-gray-400 pt-1"><FormLabel className="block">Nombre y Firma de quien autoriza:</FormLabel><Input {...field} className="h-6 text-xs border-none focus-visible:ring-0" /></div>} />
                  </div>
              </div>
          </div>
          <div className="flex justify-center items-center border-t border-gray-400">
            <Image 
              src="https://i.ibb.co/4w1zvJKL/pie-de-pagina.png" 
              alt="Pie de página" 
              width={1200}
              height={60}
              className="w-full object-contain"
            />
          </div>
        </div>
        <div className="flex justify-end p-2 mt-4">
            <Button type="submit" disabled={isLoading}>
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                {isLoading ? 'Guardando...' : 'Guardar Viático'}
            </Button>
        </div>
      </form>
    </Form>
  );
}
