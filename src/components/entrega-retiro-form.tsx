
"use client";

import React, { useRef, useState, useEffect, useCallback, useMemo } from "react";
import { useForm, Controller, useFieldArray, type UseFormReturn, FormProvider, useFormContext, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { EntregaRetiroActaDataSchema, type EntregaRetiroActaData, equipoTipos as allEquipoTipos } from "@/lib/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Save, Check, Pencil, X, PlusCircle, ArrowLeft, ArrowRight, Search, Loader2, Trash2 } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { cn } from '@/lib/utils';
import { SignatureField } from './signature-field';
import { findPersonalByCedula } from '@/lib/actions/planta-personal';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "./ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { DatePicker } from "./ui/date-picker";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import { Progress } from "./ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { useInventory } from '@/contexts/inventory-context';
import { useActa } from "@/store/actaStore";

interface EntregaRetiroFormProps {
  initialData?: Partial<EntregaRetiroActaData>;
  readOnly?: boolean;
  onSubmit?: (data: EntregaRetiroActaData) => Promise<void>;
  isLoading?: boolean;
  isEditing?: boolean;
}

const defaultFormValues: Partial<EntregaRetiroActaData> = {
  fecha: new Date().toISOString().split('T')[0],
  objetivo: 'Registrar informacion de equipos de computo, dispositivos y periféricos de carácter tecnológico suministrado/retirado por Mutual Ser Epss a los empleados de la organización.',
  cedulaUsuario: '',
  nombreUsuario: '',
  responsable: '',
  ubicacion: '',
  sede: '',
  piso: '',
  puesto: '',
  tel: '',
  idUsuarioRed: '',
  nombreEquipo: '',
  tipoActa: undefined,
  noCasoZonatic: '',
  equiposEntregados: [{ tipo: 'Portátil', marca: '', modelo: '', serial: '', placa: '', nombreRed: '', ubicacion: '' }],
  accesorios: {},
  softwareInstalado: [],
  observacionesActa: '',
  formateoBajoNivel: false,
  valorTotalEquipo: '',
  entregadoPorNombre: '',
  entregadoPorFirma: '',
  recibidoPorNombre: '',
  recibidoPorFirma: '',
};

const Stepper = ({ currentStep, setStep }: { currentStep: number; setStep: (step: number) => void }) => {
  const steps = ["Información", "Equipos", "Software y Detalles", "Firmas"];
  return (
    <div className="flex items-center mb-8 w-full max-w-xl mx-auto">
      {steps.map((label, index) => (
        <React.Fragment key={label}>
          <div
            className="flex flex-col items-center cursor-pointer"
            onClick={() => setStep(index)}
          >
            <div
              className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all",
                index === currentStep
                  ? "border-primary bg-primary text-primary-foreground scale-110"
                  : index < currentStep
                  ? "border-green-500 bg-green-500 text-white"
                  : "border-border bg-muted"
              )}
            >
              {index < currentStep ? <Check className="h-5 w-5" /> : index + 1}
            </div>
            <p
              className={cn(
                "text-xs mt-1 text-center",
                index === currentStep
                  ? "text-primary font-semibold"
                  : "text-muted-foreground"
              )}
            >
              {label}
            </p>
          </div>
          {index < steps.length - 1 && <div className={cn("flex-1 h-px mx-2", index < currentStep ? 'bg-green-500' : 'bg-border')} />}
        </React.Fragment>
      ))}
    </div>
  );
};


const Step1 = ({ isReadOnly }: { isReadOnly?: boolean }) => {
  const { control, getValues, setValue } = useFormContext<EntregaRetiroActaData>();
  const [isSearching, setIsSearching] = useState(false);
  const [isAlertOpen, setIsAlertOpen] = useState(false);
  const [alertInfo, setAlertInfo] = useState({ title: '', description: '' });
  const { toast } = useToast();

  const handleSearch = async () => {
    const cedula = getValues("cedulaUsuario");
    if (!cedula) {
      setAlertInfo({ title: "Error", description: "Por favor ingrese un documento de identidad." });
      setIsAlertOpen(true);
      return;
    }
    setIsSearching(true);
    const result = await findPersonalByCedula(cedula);
    setIsSearching(false);
    if (result) {
      setValue("nombreUsuario", `${result.nombres || ''} ${result.apellidos || ''}`.trim());
      setValue("responsable", `${result.nombres || ''} ${result.apellidos || ''}`.trim());
      setValue("ubicacion", result.nombre_centro_costo || "");
      toast({ title: 'Usuario Encontrado', description: `Se han precargado los datos de ${result.nombres}.`});
    } else {
        setAlertInfo({ title: "No encontrado", description: "No se encontró ningún usuario con ese documento en la planta de personal." });
        setIsAlertOpen(true);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Paso 1: Información General</CardTitle>
        <CardDescription>Diligencia los datos del usuario, el equipo y la operación.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
            <FormField name="cedulaUsuario" control={control} render={({field}) => (
                <FormItem className="lg:col-span-1"><FormLabel>Cédula del Usuario</FormLabel><div className="flex gap-2"><FormControl><Input {...field} disabled={isReadOnly} /></FormControl>{!isReadOnly && <Button type="button" size="icon" onClick={handleSearch} disabled={isSearching}><Search className="h-4 w-4"/></Button>}</div><FormMessage /></FormItem>
            )}/>
            <FormField name="nombreUsuario" control={control} render={({field}) => (
                <FormItem className="lg:col-span-2"><FormLabel>Nombre del Usuario</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl><FormMessage /></FormItem>
            )}/>
            <FormField name="responsable" control={control} render={({field}) => (
                <FormItem className="lg:col-span-3"><FormLabel>Responsable</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl><FormMessage /></FormItem>
            )}/>
            <FormField name="ubicacion" control={control} render={({field}) => (<FormItem><FormLabel>Ubicación/Área</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl></FormItem>)}/>
            <FormField name="sede" control={control} render={({field}) => (<FormItem><FormLabel>Sede</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl></FormItem>)}/>
            <FormField name="piso" control={control} render={({field}) => (<FormItem><FormLabel>Piso</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl></FormItem>)}/>
            <FormField name="puesto" control={control} render={({field}) => (<FormItem><FormLabel>Puesto</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl></FormItem>)}/>
            <FormField name="idUsuarioRed" control={control} render={({field}) => (<FormItem><FormLabel>ID Usuario en Red</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl></FormItem>)}/>
            <FormField name="nombreEquipo" control={control} render={({field}) => (<FormItem><FormLabel>Nombre del Equipo</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl></FormItem>)}/>
            <FormField name="tel" control={control} render={({field}) => (<FormItem><FormLabel>Teléfono</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl></FormItem>)}/>
        </div>
         <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField name="tipoActa" control={control} render={({field}) => (
                <FormItem><FormLabel>Tipo de Acta</FormLabel><FormControl><RadioGroup onValueChange={field.onChange} value={field.value || ''} className="flex items-center space-x-4 pt-2"><FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="ENTREGA" disabled={isReadOnly}/></FormControl><FormLabel className="font-normal">Entrega</FormLabel></FormItem><FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="RETIRO" disabled={isReadOnly}/></FormControl><FormLabel className="font-normal">Retiro</FormLabel></FormItem></RadioGroup></FormControl><FormMessage /></FormItem>
            )}/>
            <FormField name="noCasoZonatic" control={control} render={({field}) => (<FormItem><FormLabel>Nº Caso Zonatic</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl></FormItem>)}/>
            <FormField name="fecha" control={control} render={({field}) => (<FormItem className="flex flex-col"><FormLabel>Fecha</FormLabel><DatePicker date={field.value ? new Date(field.value) : undefined} setDate={(d) => field.onChange(d?.toISOString().split('T')[0])} disabled={isReadOnly}/></FormItem>)}/>
        </div>
      </CardContent>
    </Card>
  );
};

const EquipoEntregadoCard = ({ index, control, remove, isReadOnly }: { index: number; control: any; remove: (index: number) => void; isReadOnly?: boolean }) => {
    const { products: inventario } = useInventory();
    const { watch, setValue } = useFormContext<EntregaRetiroActaData>();
    
    const tipoSeleccionado = watch(`equiposEntregados.${index}.tipo`);
    const marcaSeleccionada = watch(`equiposEntregados.${index}.marca`);

    const marcasDisponibles = useMemo(() => {
        if (!tipoSeleccionado || !inventario) return [];
        const marcas = inventario
            .filter(p => p.tipo === tipoSeleccionado && p.marca)
            .map(p => p.marca!);
        return [...new Set(marcas)].sort();
    }, [tipoSeleccionado, inventario]);

    const modelosDisponibles = useMemo(() => {
        if (!tipoSeleccionado || !marcaSeleccionada || !inventario) return [];
        const modelos = inventario
            .filter(p => p.tipo === tipoSeleccionado && p.marca === marcaSeleccionada && p.modelo)
            .map(p => p.modelo!);
        return [...new Set(modelos)].sort();
    }, [tipoSeleccionado, marcaSeleccionada, inventario]);
    
    const handleMarcaChange = (value: string) => {
        setValue(`equiposEntregados.${index}.marca`, value);
        setValue(`equiposEntregados.${index}.modelo`, '');
        setValue(`equiposEntregados.${index}.serial`, '');
        setValue(`equiposEntregados.${index}.placa`, '');
    };

    const handleModeloChange = (value: string) => {
        setValue(`equiposEntregados.${index}.modelo`, value);
        const equipoEncontrado = inventario.find(p => 
            p.tipo === tipoSeleccionado &&
            p.marca === marcaSeleccionada &&
            p.modelo === value
        );
        if (equipoEncontrado) {
            setValue(`equiposEntregados.${index}.serial`, equipoEncontrado.serial || '');
            setValue(`equiposEntregados.${index}.placa`, equipoEncontrado.placa || '');
        }
    };

    return (
        <div className="equipo-card">
            <Accordion type="single" collapsible defaultValue="item-1">
                <AccordionItem value="item-1" className="border-none">
                    <AccordionTrigger className="equipo-header">
                        <span className="equipo-titulo">Equipo #{index + 1}</span>
                    </AccordionTrigger>
                    <AccordionContent className="equipo-body">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                             <FormField name={`equiposEntregados.${index}.tipo`} control={control} render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs">Tipo</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value} disabled={isReadOnly}>
                                        <FormControl><SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl>
                                        <SelectContent>
                                            {(allEquipoTipos as readonly string[]).map(tipo => (
                                                <SelectItem key={tipo} value={tipo}>{tipo}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </FormItem>
                            )} />
                            <FormField name={`equiposEntregados.${index}.marca`} control={control} render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs">Marca</FormLabel>
                                    <Select onValueChange={handleMarcaChange} value={field.value || ''} disabled={isReadOnly || !tipoSeleccionado}>
                                        <FormControl><SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Marca..." /></SelectTrigger></FormControl>
                                        <SelectContent>
                                            {marcasDisponibles.map(marca => (
                                                <SelectItem key={marca} value={marca}>{marca}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </FormItem>
                            )} />
                            <FormField name={`equiposEntregados.${index}.modelo`} control={control} render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs">Modelo</FormLabel>
                                     <Select onValueChange={handleModeloChange} value={field.value || ''} disabled={isReadOnly || !marcaSeleccionada}>
                                        <FormControl><SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Modelo..." /></SelectTrigger></FormControl>
                                        <SelectContent>
                                            {modelosDisponibles.map(modelo => (
                                                <SelectItem key={modelo} value={modelo}>{modelo}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </FormItem>
                            )} />
                            <FormField name={`equiposEntregados.${index}.serial`} control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Serial</FormLabel><FormControl><Input {...field} className="h-8" disabled={isReadOnly}/></FormControl></FormItem>)} />
                            <FormField name={`equiposEntregados.${index}.placa`} control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Placa</FormLabel><FormControl><Input {...field} className="h-8" disabled={isReadOnly}/></FormControl></FormItem>)} />
                            <FormField name={`equiposEntregados.${index}.nombreRed`} control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Nombre Red</FormLabel><FormControl><Input {...field} className="h-8" disabled={isReadOnly}/></FormControl></FormItem>)} />
                            <FormField name={`equiposEntregados.${index}.ubicacion`} control={control} render={({ field }) => (<FormItem><FormLabel className="text-xs">Ubicación</FormLabel><FormControl><Input {...field} className="h-8" disabled={isReadOnly}/></FormControl></FormItem>)} />
                        </div>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
            {!isReadOnly && 
                <Button type="button" variant="ghost" size="icon" className="absolute top-2 right-2 h-7 w-7" onClick={() => remove(index)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
            }
        </div>
    );
};

const Step2 = ({ isReadOnly }: { isReadOnly?: boolean }) => {
    const { control } = useFormContext<EntregaRetiroActaData>();
    const { fields, append, remove } = useFieldArray({ control, name: "equiposEntregados" });

    return (
        <Card>
            <CardHeader>
                <CardTitle>Paso 2: Equipos y Accesorios</CardTitle>
                <CardDescription>Detalla los equipos principales y los accesorios involucrados en la operación.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div>
                    <h3 className="font-semibold mb-2">Equipos Principales</h3>
                    <div className="space-y-4">
                     {fields.map((field, index) => (
                         <EquipoEntregadoCard key={field.id} index={index} control={control} remove={remove} isReadOnly={isReadOnly} />
                    ))}
                    </div>
                    {!isReadOnly && (
                        <Button type="button" className="btn-add mt-4" onClick={() => append({ tipo: 'Portátil', marca: '', modelo: '', serial: '', placa: '', nombreRed: '', ubicacion: '' })}>
                            <PlusCircle className="h-4 w-4 mr-2"/>Agregar otro equipo
                        </Button>
                    )}
                </div>
                 <div>
                    <h3 className="font-semibold mb-2">Accesorios Adicionales</h3>
                    <div className="p-4 border rounded-lg bg-muted/50 space-y-4">
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                           {['dDuro', 'memoria', 'ddExt', 'memoriaUsb', 'maletin', 'guaya', 'adaptador', 'dokinq', 'baseDisipadora'].map(name => (
                             <FormField key={name} control={control} name={`accesorios.${name}` as any} render={({ field }) => (
                               <FormItem className="flex items-center gap-2"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={isReadOnly} /></FormControl><FormLabel className="text-sm font-normal capitalize">{name.replace('dDuro', 'D. Duro').replace('ddExt', 'DD Ext.')}</FormLabel></FormItem>
                             )}/>
                           ))}
                        </div>
                         <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                             <FormField control={control} name="accesorios.mouse" render={({ field }) => (<FormItem><FormLabel>Mouse</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl></FormItem>)} />
                             <FormField control={control} name="accesorios.teclado" render={({ field }) => (<FormItem><FormLabel>Teclado</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl></FormItem>)} />
                         </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

const Step3 = ({ isReadOnly }: { isReadOnly?: boolean }) => {
    const { control } = useFormContext<EntregaRetiroActaData>();
    const { fields: softwareFields, append: appendSoftware, remove: removeSoftware } = useFieldArray({ control, name: "softwareInstalado" });
    return (
         <Card>
            <CardHeader>
                <CardTitle>Paso 3: Software y Detalles Finales</CardTitle>
                <CardDescription>Especifica el software instalado y añade observaciones.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div>
                    <h3 className="font-semibold">Software Instalado</h3>
                    <div className="border rounded-lg mt-2">
                        <Table>
                            <TableHeader><TableRow><TableHead>Software</TableHead><TableHead>Versión</TableHead><TableHead className="w-12"></TableHead></TableRow></TableHeader>
                            <TableBody>
                                {softwareFields.map((field, index) => (
                                <TableRow key={field.id}>
                                    <TableCell><FormField name={`softwareInstalado.${index}.software`} control={control} render={({ field }) => <Input {...field} placeholder="Ej: Office 365" className="h-8 text-xs" disabled={isReadOnly}/>}/></TableCell>
                                    <TableCell><FormField name={`softwareInstalado.${index}.version`} control={control} render={({ field }) => <Input {...field} placeholder="Ej: 2024" className="h-8 text-xs" disabled={isReadOnly}/>}/></TableCell>
                                    <TableCell><Button type="button" size="icon" variant="ghost" onClick={() => removeSoftware(index)} className="h-8 w-8" disabled={isReadOnly}><Trash2 className="h-4 w-4 text-destructive"/></Button></TableCell>
                                </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                    {!isReadOnly && <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => appendSoftware({ software: '', version: ''})}><PlusCircle className="h-4 w-4 mr-2"/>Añadir Software</Button>}
                </div>
                <FormField name="observacionesActa" control={control} render={({field}) => (<FormItem><FormLabel>Observaciones Generales</FormLabel><FormControl><Textarea {...field} rows={4} disabled={isReadOnly} /></FormControl></FormItem>)}/>
                <FormField name="formateoBajoNivel" control={control} render={({field}) => (<FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={isReadOnly} /></FormControl><div className="space-y-1 leading-none"><FormLabel>Se realizó formateo a bajo nivel</FormLabel><FormDescription className="text-xs">Aplica para todos los equipos retirados según procedimiento de formateo.</FormDescription></div></FormItem>)}/>
                 <div>
                    <h4 className="font-semibold">Valor Total del Equipo</h4>
                    <div className="text-xs text-muted-foreground space-y-2 border p-3 rounded-lg mt-2">
                        <p>Todos los equipos de computo tienen una vida útil de 5 años, por lo anterior se describe la siguiente regla para el descuento al empleado responsable:</p>
                        <ul className="list-disc pl-5">
                            <li>Menos de 1 año de uso: Valor a descontar será 100%</li>
                            <li>Más de un año de uso:<br/>
                                Valor de tiempo de uso = (Tiempo de uso / Vida útil) x Valor del equipo<br/>
                                Valor que descontar = Valor del equipo - Valor depreciación
                            </li>
                        </ul>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

const Step4 = ({ isReadOnly }: { isReadOnly?: boolean }) => {
    const { control } = useFormContext<EntregaRetiroActaData>();
    return (
        <Card>
            <CardHeader>
                <CardTitle>Paso 4: Firmas y Legalización</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <p className="text-xs text-muted-foreground italic p-4 text-center border rounded-lg bg-background">
                    El equipo de cómputo, accesorios y disco duro externo (en caso que se asigne) relacionado anteriormente se me entrega en condición de trabajo, el mismo estará bajo mi responsabilidad y cuidado. Me comprometo no instalar ningún software que no esté autorizado por la Gerencia de Tecnología de la información de MUTUAL SER EPS-S.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                     <SignatureField label="ENTREGA" nameFieldName="entregadoPorNombre" ccFieldName={null} signatureFieldName="entregadoPorFirma" isReadOnly={isReadOnly} control={control} />
                     <SignatureField label="RECIBE" nameFieldName="recibidoPorNombre" ccFieldName={null} signatureFieldName="recibidoPorFirma" isReadOnly={isReadOnly} control={control} />
                </div>
            </CardContent>
        </Card>
    );
};


export function EntregaRetiroForm({ initialData, readOnly = false, onSubmit, isLoading = false, isEditing = false }: EntregaRetiroFormProps) {
    const { step, setStep, resetStep } = useActa();
    const { toast } = useToast();
    
    useEffect(() => {
        return () => {
            resetStep();
        };
    }, [resetStep]);
    
    const form = useForm<EntregaRetiroActaData>({
        resolver: zodResolver(EntregaRetiroActaDataSchema),
        defaultValues: initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues,
        mode: 'onChange',
    });

    const { trigger, handleSubmit: handleHookSubmit } = form;

    const stepsFields: (keyof EntregaRetiroActaData)[][] = [
        ['cedulaUsuario', 'nombreUsuario', 'responsable', 'ubicacion', 'sede', 'piso', 'puesto', 'tel', 'idUsuarioRed', 'nombreEquipo', 'tipoActa', 'noCasoZonatic', 'fecha'],
        ['equiposEntregados', 'accesorios'],
        ['softwareInstalado', 'observacionesActa'],
        ['entregadoPorNombre', 'entregadoPorFirma', 'recibidoPorNombre', 'recibidoPorFirma']
    ];
    
    const nextStep = async () => {
        const fieldsToValidate = stepsFields[step];
        const isValid = await trigger(fieldsToValidate as any, { shouldFocus: true });
        
        if (isValid) {
            setStep(Math.min(step + 1, 3));
        } else {
            toast({
                title: "Campos Incompletos",
                description: "Por favor, completa todos los campos requeridos para continuar.",
                variant: "destructive",
            });
        }
    };
    const prevStep = () => setStep(Math.max(step - 1, 0));
    
    const handleFormSubmit = (data: EntregaRetiroActaData) => {
      if (readOnly || !onSubmit) return;
      onSubmit(data);
    };

    return (
        <FormProvider {...form}>
            <form onSubmit={handleHookSubmit(handleFormSubmit)} className="space-y-4">
                
                <Stepper currentStep={step} setStep={setStep}/>

                <div>
                    {step === 0 && <Step1 isReadOnly={readOnly} />}
                    {step === 1 && <Step2 isReadOnly={readOnly} />}
                    {step === 2 && <Step3 isReadOnly={readOnly} />}
                    {step === 3 && <Step4 isReadOnly={readOnly} />}
                </div>

                <div className="flex justify-between items-center mt-8">
                    <Button type="button" variant="outline" onClick={prevStep} disabled={step === 0}>
                       <ArrowLeft className="mr-2 h-4 w-4" /> Anterior
                    </Button>
                    
                    {step < 3 ? (
                        <Button type="button" onClick={nextStep}>
                            Siguiente <ArrowRight className="mr-2 h-4 w-4" />
                        </Button>
                    ) : (
                         !readOnly && <Button size="lg" type="submit" disabled={isLoading}>{isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}{isEditing ? 'Actualizar Acta' : 'Guardar y Finalizar Acta'}</Button>
                    )}
                </div>
            </form>
        </FormProvider>
    );
}
