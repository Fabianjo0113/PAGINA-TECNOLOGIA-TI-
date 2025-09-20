
"use client";

import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { useForm, useFieldArray, Controller, FormProvider, useFormContext, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ViaticosDataSchema, type ViaticosData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Save, PlusCircle, Trash2, CalendarIcon, Loader2, Search, X, Calculator, Building, Pencil } from 'lucide-react';
import SignatureCanvas, { type SignatureCanvasRef } from '@/components/signature-canvas';
import { cn, numberToWords } from '@/lib/utils';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format, differenceInCalendarDays, addDays, isValid, isSameDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { getViaticoRates, lideresDeProceso, transporteUrbanoData, alimentacionData, viaticosData as allViaticosData, type CityKey } from '@/lib/viaticos-data';
import { useToast } from "@/hooks/use-toast";
import { getUserProfile, findUserByCedula } from '@/lib/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { regions } from '@/lib/regional-data';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter as TableFoot } from "@/components/ui/table";
import { Separator } from './ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from './ui/scroll-area';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import Image from 'next/image';
import { Label } from '@/components/ui/label';
import Link from 'next/link';
import { useRouter } from 'next/navigation';


const formatCurrency = (value: number | undefined | null) => {
  if (value === undefined || value === null) return '$ 0';
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

const defaultFormValues: ViaticosData = {
    fecha: new Date(),
    nombreTrabajador: '',
    documentoIdentidad: '',
    cargo: '',
    dependencia: '',
    nombreSuperior: '',
    cargoSuperior: '',
    ciudadMunicipio: '',
    regional: '',
    descripcion: '',
    items: [{ fechaSalida: new Date(), fechaRetorno: addDays(new Date(), 1), origen: '', destino: '', transporteIntermunicipal: 0, transporteUrbano: 0, viaticoPernoctado: 0, viaticosSinPernoctar: 0, alimentacion: 0 }],
    valorEnLetras: '',
    firmaSolicitanteNombre: '',
    status: 'Pendiente',
};

const SignatureFieldWithDialog = ({
  label,
  nameField,
  signatureField,
  isReadOnly,
}: {
  label: string,
  nameField: any,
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
          <p className="font-semibold">{label}</p>
          <p className="h-8 text-sm p-1">{nameField.value || 'N/A'}</p>
          <div className="border rounded-md p-2 bg-muted flex justify-center h-[100px]">
            {signatureField.value ? (
                <Image src={signatureField.value} alt={`Firma de ${label}`} width={200} height={100} className="object-contain" />
            ) : <p className="text-xs text-muted-foreground">No hay firma.</p>}
          </div>
        </div>
      );
    }
    
    return (
        <div className="space-y-2">
            <FormField control={nameField.control} name={nameField.name} render={({ field }) => (
                <FormItem>
                    <FormLabel>{label}</FormLabel>
                    <FormControl><Input placeholder="Nombre Completo" {...field} /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <Label>Firma</Label>
            <div className="border rounded-md p-2 min-h-[100px] flex items-center justify-center bg-muted">
                {signatureField.value ? (
                    <div className="relative">
                        <Image src={signatureField.value} alt="Firma" width={200} height={100} className="object-contain" />
                        {!isReadOnly && <Button type="button" variant="destructive" size="icon" className="absolute -top-2 -right-2 h-6 w-6 rounded-full" onClick={handleClear}><Trash2 className="h-3 w-3" /></Button>}
                        {!isReadOnly && <Button type="button" variant="outline" size="icon" className="absolute -bottom-2 -right-2 h-6 w-6 rounded-full" onClick={() => setIsDialogOpen(true)}><Pencil className="h-3 w-3" /></Button>}
                    </div>
                ) : (
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(true)}>
                        Dibujar Firma
                    </Button>
                )}
            </div>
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


const ItineraryItem = ({ index, remove, readOnly, allLocationsOptions }: { index: number; remove: (index: number) => void; readOnly: boolean; allLocationsOptions: { label: string, value: string }[] }) => {
    const { control } = useFormContext<ViaticosData>();
    
    const itemData = useWatch({
        control,
        name: `items.${index}`,
    });
    
    const rowTotal = (Number(itemData?.transporteIntermunicipal) || 0) + 
                     (Number(itemData?.transporteUrbano) || 0) + 
                     (Number(itemData?.viaticoPernoctado) || 0) + 
                     (Number(itemData?.viaticosSinPernoctar) || 0) + 
                     (Number(itemData?.alimentacion) || 0);

    return (
      <div className="border rounded-lg p-4 space-y-4 relative">
        {!readOnly && (
            <Button type="button" variant="ghost" size="icon" className="absolute top-2 right-2 h-8 w-8 text-destructive hover:text-destructive" onClick={() => remove(index)}>
                <Trash2 className="h-4 w-4" />
            </Button>
        )}
        <h4 className="font-semibold text-primary">Tramo #{index + 1}</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
            <div className="space-y-4">
                 <FormField
                    control={control}
                    name={`items.${index}.fechaSalida`}
                    render={({ field }) => (
                         <FormItem className="w-full">
                            <FormLabel>Fecha de Salida</FormLabel>
                            <Popover><PopoverTrigger asChild><FormControl>
                                <Button disabled={readOnly} variant={"outline"} className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")}>
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {field.value ? format(new Date(field.value), "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                                </Button>
                            </FormControl></PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value ? new Date(field.value) : undefined} onSelect={field.onChange} initialFocus locale={es}/></PopoverContent></Popover>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                 <FormField
                    control={control}
                    name={`items.${index}.fechaRetorno`}
                    render={({ field }) => (
                         <FormItem className="w-full">
                            <FormLabel>Fecha de Retorno</FormLabel>
                            <Popover><PopoverTrigger asChild><FormControl>
                                <Button disabled={readOnly} variant={"outline"} className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")}>
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {field.value ? format(new Date(field.value), "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                                </Button>
                            </FormControl></PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value ? new Date(field.value) : undefined} onSelect={field.onChange} initialFocus locale={es}/></PopoverContent></Popover>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                 <FormField
                  control={control}
                  name={`items.${index}.origen`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Origen</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value} disabled={readOnly}>
                            <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Seleccionar origen..." />
                                </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                <ScrollArea className="h-[200px]">
                                {allLocationsOptions.map(option => (
                                    <SelectItem key={`${option.value}-origen-${index}`} value={option.value}>{option.label}</SelectItem>
                                ))}
                                </ScrollArea>
                            </SelectContent>
                        </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={control}
                  name={`items.${index}.destino`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Destino</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value} disabled={readOnly}>
                            <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Seleccionar destino..." />
                                </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                <ScrollArea className="h-[200px]">
                                {allLocationsOptions.map(option => (
                                    <SelectItem key={`${option.value}-destino-${index}`} value={option.value}>{option.label}</SelectItem>
                                ))}
                                </ScrollArea>
                            </SelectContent>
                        </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
            </div>
            <div className="space-y-2">
                 <h5 className="font-medium text-sm">Costos del Tramo</h5>
                 <div className="p-3 rounded-md bg-muted/50 space-y-2 text-sm">
                    <div className="flex justify-between items-center"><span className="text-muted-foreground">Transporte Intermunicipal:</span> <span>{formatCurrency(itemData?.transporteIntermunicipal)}</span></div>
                    <div className="flex justify-between items-center"><span className="text-muted-foreground">Transporte Urbano:</span> <span>{formatCurrency(itemData?.transporteUrbano)}</span></div>
                    <div className="flex justify-between items-center"><span className="text-muted-foreground">Viático Pernoctado:</span> <span>{formatCurrency(itemData?.viaticoPernoctado)}</span></div>
                    <div className="flex justify-between items-center"><span className="text-muted-foreground">Viático sin Pernoctar:</span> <span>{formatCurrency(itemData?.viaticosSinPernoctar)}</span></div>
                    <div className="flex justify-between items-center"><span className="text-muted-foreground">Alimentación:</span> <span>{formatCurrency(itemData?.alimentacion)}</span></div>
                    <Separator className="my-2"/>
                    <div className="flex justify-between items-center font-bold"><span className="text-foreground">Subtotal Tramo:</span> <span className="text-foreground">{formatCurrency(rowTotal)}</span></div>
                 </div>
            </div>
        </div>
      </div>
    );
};

const TotalDisplay = () => {
  const { control, setValue } = useFormContext<ViaticosData>();
  const items = useWatch({ control, name: 'items' });
  
  const totalGeneral = React.useMemo(() => {
    if (!items || !Array.isArray(items)) return 0;
    return items.reduce((acc, item) => {
      const rowTotal = (Number(item.transporteIntermunicipal) || 0) + 
                       (Number(item.transporteUrbano) || 0) + 
                       (Number(item.viaticoPernoctado) || 0) + 
                       (Number(item.viaticosSinPernoctar) || 0) + 
                       (Number(item.alimentacion) || 0);
      return acc + rowTotal;
    }, 0);
  }, [items]);

  React.useEffect(() => {
    const totalInWords = numberToWords(totalGeneral) + ' PESOS M/CTE';
    setValue('valorEnLetras', totalInWords.toUpperCase());
  }, [totalGeneral, setValue]);

  return (
    <>
      <div className="pt-4">
        <h4 className="font-bold text-lg text-right">Total General: {formatCurrency(totalGeneral)}</h4>
      </div>
      <FormField control={control} name="valorEnLetras" render={({ field }) => (
        <FormItem>
          <FormLabel>Valor en letras:</FormLabel>
          <FormControl>
            <Input {...field} readOnly className="bg-muted font-semibold" />
          </FormControl>
          <FormMessage />
        </FormItem>
      )} />
    </>
  );
};

const RateTable = () => {
    const hubCities: { key: CityKey; name: string }[] = [
        { key: 'cartagena', name: 'Cartagena' },
        { key: 'barranquilla', name: 'Barranquilla' },
        { key: 'santaMarta', name: 'Santa Marta' },
        { key: 'monteria', name: 'Montería' },
        { key: 'sincelejo', name: 'Sincelejo' },
        { key: 'elCarmen', name: 'El Carmen' },
        { key: 'magangue', name: 'Magangué' },
    ];

    const groupedData = allViaticosData.reduce((acc, item) => {
        const section = item.section || 'INDEFINIDO';
        if (!acc[section]) {
            acc[section] = [];
        }
        acc[section].push(item);
        return acc;
    }, {} as Record<string, typeof allViaticosData>);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Tabla de Tarifas de Viáticos</CardTitle>
                <CardDescription>Consulta los valores base para los cálculos automáticos.</CardDescription>
            </CardHeader>
            <CardContent>
                <ScrollArea className="h-[400px] border rounded-md">
                    <Table>
                        <TableHeader className="sticky top-0 bg-background z-10">
                            <TableRow>
                                <TableHead className="w-[200px]">Municipio Destino</TableHead>
                                {hubCities.map(hub => (
                                    <TableHead key={hub.key} className="text-center">Desde {hub.name}</TableHead>
                                ))}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {Object.entries(groupedData).map(([section, items]) => (
                                <React.Fragment key={section}>
                                    <TableRow className="bg-muted/50">
                                        <TableCell colSpan={hubCities.length + 1} className="font-semibold text-primary">{section}</TableCell>
                                    </TableRow>
                                    {items.map(item => (
                                        <TableRow key={item.municipio}>
                                            <TableCell className="font-medium">{item.municipio}</TableCell>
                                            {hubCities.map(hub => {
                                                const rates = (item as any)[hub.key];
                                                const displayValue = rates && Array.isArray(rates) && rates.length > 0 ? (
                                                    <div className="text-xs space-y-0.5">
                                                        <p>T: {formatCurrency(rates[2])}</p>
                                                        <p>P: {formatCurrency(rates[0])}</p>
                                                        <p>S/P: {formatCurrency(rates[1])}</p>
                                                    </div>
                                                ) : <span className="text-muted-foreground">-</span>;
                                                return <TableCell key={`${item.municipio}-${hub.key}`} className="text-center">{displayValue}</TableCell>;
                                            })}
                                        </TableRow>
                                    ))}
                                </React.Fragment>
                            ))}
                        </TableBody>
                    </Table>
                </ScrollArea>
            </CardContent>
        </Card>
    );
};


export function ViaticosForm({ initialData, onSubmit, isLoading = false, readOnly, ambito, transporteUrbanoConfig, alimentacionConfig, aplicaHotel }: {
    initialData?: Partial<ViaticosData>;
    onSubmit?: (data: ViaticosData) => Promise<void>;
    isLoading?: boolean;
    readOnly?: boolean;
    ambito: string;
    transporteUrbanoConfig: string | null;
    alimentacionConfig: string | null;
    aplicaHotel: boolean;
}) {
    const router = useRouter();
    const [activeAccordionItem, setActiveAccordionItem] = useState("item-1");

    const form = useForm<ViaticosData>({
        resolver: zodResolver(ViaticosDataSchema),
        defaultValues: initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues,
    });

    const { control, setValue, getValues, watch, handleSubmit } = form;
    const { fields, append, remove } = useFieldArray({ control, name: "items" });
    
    const { toast } = useToast();
    const [isSearching, setIsSearching] = useState(false);
    
    const allLocationsOptions = useMemo(() => {
        const regionalOffices = ['CARTAGENA', 'MONTERIA', 'MAGANGUE', 'EL CARMEN DE BOLIVAR', 'BARRANQUILLA', 'SINCELEJO', 'SANTA MARTA'];
        
        if (ambito === 'interregional') {
            return regionalOffices.map(m => ({ label: m, value: m }));
        }
        
        const uniqueMunicipios = [...new Set(allViaticosData.map(item => item.municipio.toUpperCase()))].sort();
        return uniqueMunicipios.map((m) => ({ label: m, value: m }));
    }, [ambito]);
    
    const regionOptions = useMemo(() => 
        regions.filter(r => r.slug !== 'general').flatMap(region =>
            region.subRegions ? region.subRegions.map(sub => ({ value: sub.name.toUpperCase(), label: sub.name })) : [{ value: region.name.toUpperCase(), label: region.name }]
        ),
        []
    );

    const liderOptions = useMemo(() => lideresDeProceso.map(l => ({ value: l.nombre, label: l.nombre })), []);
    const superiorSeleccionado = watch('nombreSuperior');

    useEffect(() => {
        if (superiorSeleccionado) {
            const lider = lideresDeProceso.find(l => l.nombre === superiorSeleccionado);
            if (lider) {
                setValue('cargoSuperior', lider.cargo);
                setValue('dependencia', lider.area);
            }
        }
    }, [superiorSeleccionado, setValue]);

    const handleSearchByCedula = async () => {
        const cedula = getValues('documentoIdentidad');
        if (!cedula?.trim()) { toast({ title: "Documento Vacío", description: "Por favor, ingrese un número de documento.", variant: "destructive" }); return; }
        setIsSearching(true);
        const result = await findUserByCedula(cedula);
        setIsSearching(false);
        if (result) {
            setValue("nombreTrabajador", result.displayName || '', { shouldValidate: true });
            setValue("cargo", result.cargo || '', { shouldValidate: true });
            setValue("dependencia", result.dependencia || '', { shouldValidate: true });
            setValue("regional", result.regional || '', { shouldValidate: true });
            setValue("ciudadMunicipio", result.location || '', { shouldValidate: true });
            if (fields.length > 0) {
                setValue(`items.0.origen`, result.location || '');
            }
            toast({ title: "Datos Encontrados", description: "La información del solicitante ha sido actualizada." });
        } else { toast({ title: "No Encontrado", description: "No se encontró un registro con ese documento." }); }
    };
    
    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            handleSearchByCedula();
        }
    };
    
   const handleCalculateTotals = useCallback(() => {
    const currentItems = getValues('items');
    currentItems.forEach((item, index) => {
        const { origen, destino, fechaSalida, fechaRetorno } = item;

        if (!origen || !destino || !fechaSalida || !fechaRetorno) {
            toast({ title: `Datos incompletos en Tramo #${index + 1}`, description: "Asegúrate de que el tramo tenga origen, destino y fechas.", variant: "destructive" });
            return;
        }

        const startDate = new Date(fechaSalida);
        const endDate = new Date(fechaRetorno);

        if (!isValid(startDate) || !isValid(endDate) || endDate < startDate) {
            toast({ title: `Fechas inválidas en Tramo #${index + 1}`, description: "La fecha de retorno no puede ser anterior a la de salida.", variant: "destructive" });
            return;
        }
        
        const dias = differenceInCalendarDays(endDate, startDate) + 1;
        const noches = dias > 0 ? dias - 1 : 0;
        const rates = getViaticoRates(origen, destino);

        if (isSameDay(startDate, endDate)) {
            const transporte = (rates?.[2] || 0); 
            setValue(`items.${index}.transporteIntermunicipal`, transporte / 2, { shouldDirty: true });
            setValue(`items.${index}.viaticosSinPernoctar`, rates?.[1] || 30000, { shouldDirty: true });
            setValue(`items.${index}.transporteUrbano`, 0, { shouldDirty: true });
            setValue(`items.${index}.viaticoPernoctado`, 0, { shouldDirty: true });
            setValue(`items.${index}.alimentacion`, 0, { shouldDirty: true });
        } else {
             if (!rates) {
                toast({ title: `Tarifa no encontrada para Tramo #${index + 1}`, description: `No se pudo encontrar una tarifa para la ruta de ${origen} a ${destino}.`, variant: "destructive" });
                return;
            }
            const [pernoctadoRate, , transporteRate] = rates;

            if (ambito === 'interregional') {
                const transporteUrbanoRate = transporteUrbanoConfig ? (transporteUrbanoData.find(d => d.ciudad === transporteUrbanoConfig)?.valorDiario || 0) : 0;
                const alimentacionRate = alimentacionConfig ? (alimentacionData.find(d => d.ciudad === alimentacionConfig)?.valorDiario || 0) : 0;
                
                setValue(`items.${index}.transporteIntermunicipal`, (transporteRate || 0) / 2, { shouldDirty: true });
                setValue(`items.${index}.viaticoPernoctado`, aplicaHotel && noches > 0 ? (pernoctadoRate || 0) * noches : 0, { shouldDirty: true });
                setValue(`items.${index}.transporteUrbano`, transporteUrbanoRate * dias, { shouldDirty: true });
                setValue(`items.${index}.alimentacion`, alimentacionRate * dias, { shouldDirty: true });
                setValue(`items.${index}.viaticosSinPernoctar`, 0, { shouldDirty: true });
            } else {
                const dailyRateTransporteUrbano = transporteUrbanoData.find(d => d.ciudad.toUpperCase() === destino.toUpperCase())?.valorDiario || transporteUrbanoData.find(d => d.ciudad === 'MUNICIPIOS')?.valorDiario || 0;
                const dailyRateAlimentacion = alimentacionData.find(d => d.ciudad.toUpperCase() === destino.toUpperCase())?.valorDiario || alimentacionData.find(d => d.ciudad === 'MUNICIPIOS')?.valorDiario || 0;
    
                setValue(`items.${index}.transporteIntermunicipal`, (transporteRate || 0) / 2, { shouldDirty: true });
                setValue(`items.${index}.viaticoPernoctado`, noches > 0 ? (pernoctadoRate || 0) * noches : 0, { shouldDirty: true });
                setValue(`items.${index}.transporteUrbano`, dailyRateTransporteUrbano * dias, { shouldDirty: true });
                setValue(`items.${index}.alimentacion`, dailyRateAlimentacion * dias, { shouldDirty: true });
                setValue(`items.${index}.viaticosSinPernoctar`, 0, { shouldDirty: true });
            }
        }
    });
    toast({ title: "Cálculo Completo", description: "Se han actualizado los totales de los viáticos." });
}, [getValues, setValue, toast, ambito, transporteUrbanoConfig, alimentacionConfig, aplicaHotel]);


    const handleFormSubmit = (data: ViaticosData) => {
        if (!onSubmit) return;
        onSubmit(data);
    };
    
    const handleAddTramo = () => {
        const lastItem = fields.length > 0 ? getValues(`items.${fields.length - 1}`) : null;
        append({ fechaSalida: lastItem?.fechaRetorno ? new Date(lastItem.fechaRetorno) : new Date(), fechaRetorno: lastItem?.fechaRetorno ? addDays(new Date(lastItem.fechaRetorno), 1) : addDays(new Date(), 1), origen: lastItem?.destino || '', destino: '', transporteIntermunicipal: 0, transporteUrbano: 0, viaticoPernoctado: 0, viaticosSinPernoctar: 0, alimentacion: 0 });
    };
    
    useEffect(() => {
        if (!initialData) {
          const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
              const profile = await getUserProfile(user.uid);
              if (profile) {
                setValue('nombreTrabajador', profile.displayName || '');
                setValue('documentoIdentidad', profile.documentoIdentidad || '');
                setValue('cargo', profile.cargo || '');
                setValue('dependencia', profile.dependencia || '');
                setValue('regional', profile.regional || '');
                setValue('ciudadMunicipio', profile.location || '');
                setValue('firmaSolicitanteNombre', profile.displayName || '');
                if (form.getValues('items').length > 0) {
                    setValue('items.0.origen', profile.location || '');
                }
              }
            }
          });
          return () => unsubscribe();
        }
    }, [initialData, setValue, form]);
    
    useEffect(() => {
        if (!initialData) {
            const savedData = sessionStorage.getItem('viaticosFormData');
            if (savedData) {
                const parsedData = JSON.parse(savedData);
                // Convert date strings back to Date objects
                parsedData.fecha = parsedData.fecha ? new Date(parsedData.fecha) : new Date();
                parsedData.items = parsedData.items.map((item: any) => ({
                    ...item,
                    fechaSalida: item.fechaSalida ? new Date(item.fechaSalida) : undefined,
                    fechaRetorno: item.fechaRetorno ? new Date(item.fechaRetorno) : undefined,
                }));
                form.reset(parsedData);
            }
        }
    }, [initialData, form]);

    useEffect(() => {
        const subscription = watch((value) => {
            sessionStorage.setItem('viaticosFormData', JSON.stringify(value));
        });
        return () => subscription.unsubscribe();
    }, [watch]);
    
    const handleFinalSubmit = (data: ViaticosData) => {
        if (onSubmit) {
            onSubmit(data).then(() => {
                sessionStorage.removeItem('viaticosFormData');
            });
        }
    };

    const handleBack = () => {
        const query = new URLSearchParams({
            ambito,
            transporteUrbano: transporteUrbanoConfig || '',
            aplicaAlimentacion: String(!!alimentacionConfig),
            alimentacion: alimentacionConfig || '',
            aplicaHotel: String(aplicaHotel),
        });
        router.push(`/financiera?${query.toString()}`);
    };

    useEffect(() => {
        if (transporteUrbanoConfig && fields.length > 0) {
            setValue('items.0.destino', transporteUrbanoConfig);
        }
    }, [transporteUrbanoConfig, fields, setValue]);

    return (
        <FormProvider {...form}>
            <form onSubmit={handleSubmit(handleFinalSubmit)} className="space-y-6">
                
                <Card>
                    <CardHeader>
                        <CardTitle>Información General y del Solicitante</CardTitle>
                        <CardDescription>Detalles de la solicitud y de la persona que viaja.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                       <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                            <FormField control={control} name="fecha" render={({ field }) => (
                                <FormItem className="flex flex-col"><FormLabel>Fecha Solicitud</FormLabel>
                                    <Popover><PopoverTrigger asChild><FormControl><Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")}>{field.value ? format(new Date(field.value), "PPP", { locale: es }) : <span>Seleccionar fecha</span>}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" /></Button></FormControl></PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value ? new Date(field.value) : undefined} onSelect={field.onChange} initialFocus locale={es}/></PopoverContent></Popover>
                                <FormMessage /></FormItem>
                            )} />
                            <FormField control={control} name="nombreTrabajador" render={({ field }) => (<FormItem><FormLabel>Nombre del trabajador</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)} />
                             <FormField control={control} name="documentoIdentidad" render={({ field }) => (
                                <FormItem><FormLabel>Documento</FormLabel><div className="flex gap-2"><FormControl><Input {...field} onKeyDown={handleKeyDown} disabled={readOnly} /></FormControl><Button type="button" onClick={handleSearchByCedula} disabled={isSearching || readOnly} size="icon"><Search className="h-4 w-4" /></Button></div><FormMessage /></FormItem>
                            )} />
                       </div>
                       <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                           <FormField control={control} name="cargo" render={({ field }) => (<FormItem><FormLabel>Cargo</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)} />
                           <FormField control={control} name="regional" render={({ field }) => (
                               <FormItem><FormLabel>Regional</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value} disabled={readOnly}>
                                    <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl>
                                    <SelectContent><ScrollArea className="h-[200px]">{regionOptions.map(option => (<SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>))}</ScrollArea></SelectContent>
                                </Select>
                               <FormMessage /></FormItem>
                            )} />
                           <FormField control={control} name="ciudadMunicipio" render={({ field }) => (<FormItem><FormLabel>Ciudad/Municipio Base</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)} />
                           <FormField control={control} name="dependencia" render={({ field }) => (<FormItem><FormLabel>Dependencia/área</FormLabel><FormControl><Input {...field} disabled={readOnly} readOnly className="bg-muted"/></FormControl><FormMessage /></FormItem>)} />
                       </div>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField control={control} name="nombreSuperior" render={({ field }) => (
                                <FormItem><FormLabel>Nombre superior inmediato</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value} disabled={readOnly}>
                                    <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar líder..." /></SelectTrigger></FormControl>
                                    <SelectContent><ScrollArea className="h-[200px]">{liderOptions.map(option => (<SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>))}</ScrollArea></SelectContent>
                                </Select>
                                <FormMessage /></FormItem>
                            )} />
                            <FormField control={control} name="cargoSuperior" render={({ field }) => (<FormItem><FormLabel>Cargo del Superior</FormLabel><FormControl><Input {...field} readOnly className="bg-muted"/></FormControl><FormMessage /></FormItem>)} />
                       </div>
                        <FormField control={control} name="descripcion" render={({ field }) => (<FormItem><FormLabel>Descripción de la Actividad</FormLabel><FormControl><Textarea {...field} rows={3} disabled={readOnly} /></FormControl><FormMessage /></FormItem>)} />
                    </CardContent>
                </Card>

                <Accordion type="single" collapsible onValueChange={setActiveAccordionItem} value={activeAccordionItem}>
                  <AccordionItem value="item-1">
                    <AccordionTrigger onClick={() => setActiveAccordionItem(prev => prev === "item-1" ? "" : "item-1")}>
                      <div className='flex items-center gap-2'>
                        <Building className="h-5 w-5 text-primary"/>
                        <span className="text-lg font-semibold">Consultar Tarifas de Viáticos</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="pt-4">
                      <RateTable />
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
                
                 <Card>
                    <CardHeader>
                        <CardTitle>Itinerario y Costos</CardTitle>
                        <CardDescription>Detalla los tramos del viaje y luego presiona "Calcular Totales".</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {fields.map((field, index) => <ItineraryItem key={field.id} index={index} remove={remove} readOnly={!!readOnly} allLocationsOptions={allLocationsOptions}/>)}
                        {!readOnly && (
                            <div className="flex flex-wrap gap-2 pt-4">
                                <Button type="button" variant="outline" onClick={handleAddTramo} className="flex-1"><PlusCircle className="mr-2 h-4 w-4" /> Añadir Tramo</Button>
                                <Button type="button" onClick={handleCalculateTotals} className="flex-1"><Calculator className="mr-2 h-4 w-4" /> Calcular Totales</Button>
                            </div>
                        )}
                        <TotalDisplay />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader><CardTitle>Firmas de Aprobación</CardTitle></CardHeader>
                    <CardContent className="grid md:grid-cols-2 gap-6">
                        <SignatureFieldWithDialog 
                            label="Firma Solicitante:"
                            nameField={{ control, name: 'firmaSolicitanteNombre' }}
                            signatureField={control.register('firmaSolicitanteFirma')}
                            isReadOnly={readOnly}
                        />
                         <SignatureFieldWithDialog 
                            label="Firma de quien Autoriza:"
                            nameField={{ control, name: 'firmaAutorizaNombre' }}
                            signatureField={control.register('firmaAutorizaFirma')}
                            isReadOnly={readOnly}
                        />
                    </CardContent>
                </Card>

                 {!readOnly && (
                   <div className="fixed bottom-0 right-0 p-4 bg-background/80 backdrop-blur-sm border-t border-l rounded-tl-lg shadow-lg z-50 flex items-center gap-2">
                       <Button type="button" variant="outline" onClick={() => form.reset(defaultFormValues)}>
                           <X className="mr-2 h-4 w-4"/>
                           Cancelar
                       </Button>
                       <Button size="lg" type="submit" disabled={isLoading}>{isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}Guardar</Button>
                   </div>
                )}
            </form>
        </FormProvider>
    );
}

    