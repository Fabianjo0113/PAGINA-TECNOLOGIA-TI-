
"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { useForm, Controller, useFieldArray, type UseFormReturn, FormProvider, useFormContext, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { EntregaRetiroActaDataSchema, type EntregaRetiroActaData } from "@/lib/schema";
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

interface EntregaRetiroFormProps {
  initialData?: Partial<EntregaRetiroActaData>;
  readOnly?: boolean;
  onSubmit?: (data: EntregaRetiroActaData) => Promise<void>;
  isLoading?: boolean;
  isEditing?: boolean;
}

const defaultFormValues: Partial<EntregaRetiroActaData> = {
  fecha: new Date().toISOString().split('T')[0],
  objetivo: 'ENTREGA DE EQUIPO DE CÓMPUTO, HERRAMIENTAS Y ACCESORIOS DE TRABAJO',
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
  equiposEntregados: [{ tipo: '', marca: '', modelo: '', serial: '', placa: '', nombreRed: '', ubicacion: '' }],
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

const AccesoriosSection = ({ readOnly }: { readOnly?: boolean }) => {
    const { control } = useFormContext<EntregaRetiroActaData>();
    
    const accessoryCheckboxes = [
        { name: "accesorios.dDuro", label: "D. Duro" },
        { name: "accesorios.memoria", label: "Memoria" },
        { name: "accesorios.ddExt", label: "D.D EXT" },
        { name: "accesorios.memoriaUsb", label: "Memoria USB" },
        { name: "accesorios.maletin", label: "Maletín" },
        { name: "accesorios.guaya", label: "Guaya" },
        { name: "accesorios.adaptador", label: "Adaptador" },
        { name: "accesorios.dokinq", label: "Docking" },
        { name: "accesorios.baseDisipadora", label: "Base disipadora" },
    ] as const;

    return (
        <Card>
            <CardHeader><CardTitle>Accesorios Adicionales</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="col-span-2 md:col-span-4 grid grid-cols-2 md:grid-cols-5 gap-4">
                  {accessoryCheckboxes.map(item => (
                      <FormField
                          key={item.name}
                          control={control}
                          name={item.name}
                          render={({ field }) => (
                              <FormItem className="flex items-center space-x-2">
                                  <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={readOnly} /></FormControl>
                                  <FormLabel className="text-sm font-normal">{item.label}</FormLabel>
                              </FormItem>
                          )}
                      />
                  ))}
                </div>
                <div className="col-span-2 md:col-span-2">
                    <FormField control={control} name="accesorios.mouse" render={({ field }) => (<FormItem><FormLabel>Mouse</FormLabel><FormControl><Input {...field} disabled={readOnly} placeholder="Marca/Modelo..."/></FormControl></FormItem>)} />
                </div>
                <div className="col-span-2 md:col-span-2">
                    <FormField control={control} name="accesorios.teclado" render={({ field }) => (<FormItem><FormLabel>Teclado</FormLabel><FormControl><Input {...field} disabled={readOnly} placeholder="Marca/Modelo..."/></FormControl></FormItem>)} />
                </div>
                <div className="col-span-2 md:col-span-4">
                    <FormField control={control} name="accesorios.otrosPerifericos" render={({ field }) => (<FormItem><FormLabel>Otros Periféricos</FormLabel><FormControl><Textarea {...field} disabled={readOnly} placeholder="Describa otros periféricos incluidos..."/></FormControl></FormItem>)} />
                </div>
            </CardContent>
        </Card>
    );
};

export function EntregaRetiroForm({ initialData, readOnly = false, onSubmit, isLoading = false, isEditing = false }: EntregaRetiroFormProps) {
    const { toast } = useToast();
    const [isSearching, setIsSearching] = useState(false);
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [alertInfo, setAlertInfo] = useState({ title: '', description: '' });

    const form = useForm<EntregaRetiroActaData>({
        resolver: zodResolver(EntregaRetiroActaDataSchema),
        defaultValues: initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues,
        mode: 'onChange',
    });

    const { control, handleSubmit: handleHookSubmit, getValues, setValue, reset, trigger } = form;
    const { fields: equiposFields, append: appendEquipo, remove: removeEquipo } = useFieldArray({ control, name: "equiposEntregados" });
    const { fields: softwareFields, append: appendSoftware, remove: removeSoftware } = useFieldArray({ control, name: "softwareInstalado" });
    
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
      } else {
        setAlertInfo({ title: "No encontrado", description: "No se encontró ningún usuario con ese documento en la planta de personal." });
        setIsAlertOpen(true);
      }
    };
    
    useEffect(() => {
        const dataToReset = initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues;
        if (!initialData || !initialData.equiposEntregados || initialData.equiposEntregados.length === 0) {
            dataToReset.equiposEntregados = [{ tipo: 'Portátil', marca: '', modelo: '', serial: '', placa: '', nombreRed: '', ubicacion: '' }];
        }
        reset(dataToReset);
    }, [initialData, reset]);
  
    const handleFormSubmit = (data: EntregaRetiroActaData) => {
      if (readOnly || !onSubmit) return;
      onSubmit(data);
    };

    return (
        <FormProvider {...form}>
            <form onSubmit={handleHookSubmit(handleFormSubmit)} className="space-y-4">
                <Accordion type="multiple" defaultValue={['item-1', 'item-2', 'item-3', 'item-4', 'item-5']} className="w-full space-y-4">
                    <AccordionItem value="item-1">
                        <AccordionTrigger className="font-semibold text-lg p-4 bg-muted rounded-t-lg">Datos del Usuario y Equipo</AccordionTrigger>
                        <AccordionContent className="border border-t-0 p-4 rounded-b-lg">
                           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                                <FormField name="cedulaUsuario" control={control} render={({field}) => (
                                    <FormItem className="lg:col-span-2"><FormLabel>Cédula del Usuario</FormLabel><div className="flex gap-2"><FormControl><Input {...field} /></FormControl><Button type="button" size="icon" onClick={handleSearch} disabled={isSearching}>{isSearching ? <Loader2 className="h-4 w-4 animate-spin"/> : <Search className="h-4 w-4"/>}</Button></div><FormMessage /></FormItem>
                                )}/>
                                <FormField name="nombreUsuario" control={control} render={({field}) => (
                                    <FormItem className="lg:col-span-2"><FormLabel>Nombre del Usuario</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )}/>
                                 <FormField name="responsable" control={control} render={({field}) => (
                                    <FormItem className="lg:col-span-4"><FormLabel>Responsable</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )}/>
                                 <FormField name="ubicacion" control={control} render={({field}) => (<FormItem><FormLabel>Ubicación/Área</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)}/>
                                 <FormField name="sede" control={control} render={({field}) => (<FormItem><FormLabel>Sede</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)}/>
                                 <FormField name="piso" control={control} render={({field}) => (<FormItem><FormLabel>Piso</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)}/>
                                 <FormField name="puesto" control={control} render={({field}) => (<FormItem><FormLabel>Puesto</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)}/>
                                 <FormField name="idUsuarioRed" control={control} render={({field}) => (<FormItem><FormLabel>ID Usuario en Red</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)}/>
                                 <FormField name="nombreEquipo" control={control} render={({field}) => (<FormItem><FormLabel>Nombre del Equipo</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)}/>
                                 <FormField name="tel" control={control} render={({field}) => (<FormItem><FormLabel>Teléfono</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)}/>
                           </div>
                        </AccordionContent>
                    </AccordionItem>
                    
                    <AccordionItem value="item-2">
                         <AccordionTrigger className="font-semibold text-lg p-4 bg-muted rounded-t-lg">Detalles de la Operación</AccordionTrigger>
                         <AccordionContent className="border border-t-0 p-4 rounded-b-lg space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <FormField name="tipoActa" control={control} render={({field}) => (
                                    <FormItem><FormLabel>Tipo de Acta</FormLabel><FormControl><RadioGroup onValueChange={field.onChange} value={field.value || ''} className="flex items-center space-x-4 pt-2"><FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="ENTREGA"/></FormControl><FormLabel className="font-normal">Entrega</FormLabel></FormItem><FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="RETIRO"/></FormControl><FormLabel className="font-normal">Retiro</FormLabel></FormItem></RadioGroup></FormControl><FormMessage /></FormItem>
                                )}/>
                                <FormField name="noCasoZonatic" control={control} render={({field}) => (<FormItem><FormLabel>Nº Caso Zonatic</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)}/>
                                <FormField name="fecha" control={control} render={({field}) => (<FormItem className="flex flex-col"><FormLabel>Fecha</FormLabel><DatePicker date={field.value ? new Date(field.value) : undefined} setDate={(d) => field.onChange(d?.toISOString().split('T')[0])}/></FormItem>)}/>
                            </div>
                             <div>
                                <Label className="font-semibold">Equipos y Accesorios</Label>
                                <div className="space-y-2 mt-2">
                                    {equiposFields.map((field, index) => (
                                         <Card key={field.id} className="bg-muted/50 p-3 relative">
                                             {!readOnly && (
                                                <Button type="button" variant="ghost" size="icon" className="absolute top-1 right-1 h-7 w-7 text-destructive" onClick={() => removeEquipo(index)}>
                                                    <Trash2 className="h-4 w-4"/>
                                                </Button>
                                             )}
                                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                                                 <FormField name={`equiposEntregados.${index}.tipo`} control={control} render={({field}) => (<FormItem><FormLabel className="text-xs">Tipo</FormLabel><FormControl><Input {...field} className="h-8"/></FormControl></FormItem>)}/>
                                                 <FormField name={`equiposEntregados.${index}.marca`} control={control} render={({field}) => (<FormItem><FormLabel className="text-xs">Marca</FormLabel><FormControl><Input {...field} className="h-8"/></FormControl></FormItem>)}/>
                                                 <FormField name={`equiposEntregados.${index}.modelo`} control={control} render={({field}) => (<FormItem><FormLabel className="text-xs">Modelo</FormLabel><FormControl><Input {...field} className="h-8"/></FormControl></FormItem>)}/>
                                                 <FormField name={`equiposEntregados.${index}.serial`} control={control} render={({field}) => (<FormItem><FormLabel className="text-xs">Serial</FormLabel><FormControl><Input {...field} className="h-8"/></FormControl></FormItem>)}/>
                                                 <FormField name={`equiposEntregados.${index}.placa`} control={control} render={({field}) => (<FormItem><FormLabel className="text-xs">Placa</FormLabel><FormControl><Input {...field} className="h-8"/></FormControl></FormItem>)}/>
                                                 <FormField name={`equiposEntregados.${index}.nombreRed`} control={control} render={({field}) => (<FormItem><FormLabel className="text-xs">Nombre Red</FormLabel><FormControl><Input {...field} className="h-8"/></FormControl></FormItem>)}/>
                                                 <FormField name={`equiposEntregados.${index}.ubicacion`} control={control} render={({field}) => (<FormItem className="col-span-2"><FormLabel className="text-xs">Ubicación</FormLabel><FormControl><Input {...field} className="h-8"/></FormControl></FormItem>)}/>
                                            </div>
                                         </Card>
                                    ))}
                                </div>
                                {!readOnly && <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => appendEquipo({ tipo: '', marca: '', modelo: '', serial: '', placa: '', nombreRed: '', ubicacion: '' })}><PlusCircle className="h-4 w-4 mr-2"/>Agregar Equipo</Button>}
                           </div>
                         </AccordionContent>
                    </AccordionItem>

                     <AccordionItem value="item-accessories">
                        <AccordionTrigger className="font-semibold text-lg p-4 bg-muted rounded-t-lg">Accesorios Adicionales</AccordionTrigger>
                        <AccordionContent className="border border-t-0 p-4 rounded-b-lg"><AccesoriosSection /></AccordionContent>
                    </AccordionItem>

                     <AccordionItem value="item-software">
                        <AccordionTrigger className="font-semibold text-lg p-4 bg-muted rounded-t-lg">Software y Detalles Finales</AccordionTrigger>
                        <AccordionContent className="border border-t-0 p-4 rounded-b-lg space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <Label className="font-semibold">Software Instalado</Label>
                                    <div className="border rounded-lg mt-2 overflow-hidden">
                                        <Table>
                                            <TableHeader><TableRow><TableHead>Software</TableHead><TableHead>Versión</TableHead><TableHead className="w-12"></TableHead></TableRow></TableHeader>
                                            <TableBody>
                                                 {softwareFields.map((field, index) => (
                                                    <TableRow key={field.id}>
                                                        <TableCell><FormField name={`softwareInstalado.${index}.software`} control={control} render={({field}) => <Input {...field} placeholder="Ej: Office 365" className="h-8 text-xs"/>}/></TableCell>
                                                        <TableCell><FormField name={`softwareInstalado.${index}.version`} control={control} render={({field}) => <Input {...field} placeholder="Ej: 2024" className="h-8 text-xs"/>}/></TableCell>
                                                        <TableCell><Button type="button" size="icon" variant="ghost" onClick={() => removeSoftware(index)} className="h-8 w-8"><Trash2 className="h-4 w-4 text-destructive"/></Button></TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                    <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => appendSoftware({ software: '', version: ''})}><PlusCircle className="h-4 w-4 mr-2"/>Añadir Software</Button>
                                </div>
                                 <div className="space-y-4">
                                     <FormField name="observacionesActa" control={control} render={({field}) => (<FormItem><FormLabel>Observaciones</FormLabel><FormControl><Textarea {...field} rows={4} placeholder="Cualquier detalle adicional sobre el estado de los equipos..."/></FormControl></FormItem>)}/>
                                     <FormField name="formateoBajoNivel" control={control} render={({field}) => (<FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl><div className="space-y-1 leading-none"><FormLabel>Se realizó formateo a bajo nivel</FormLabel></div></FormItem>)}/>
                                 </div>
                            </div>
                             <div className="mt-4">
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
                        </AccordionContent>
                    </AccordionItem>

                    <AccordionItem value="item-5">
                        <AccordionTrigger className="font-semibold text-lg p-4 bg-muted rounded-t-lg">Firmas y Legalización</AccordionTrigger>
                        <AccordionContent className="border border-t-0 p-4 rounded-b-lg space-y-4">
                            <p className="text-xs text-muted-foreground italic p-4 text-center border rounded-lg bg-background">
                                El equipo de cómputo, accesorios y disco duro externo (en caso que se asigne) relacionado anteriormente se me entrega en condición de trabajo, el mismo estará bajo mi responsabilidad y cuidado. Me comprometo no instalar ningún software que no esté autorizado por la Gerencia de Tecnología de la información de MUTUAL SER EPS-S.
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                                 <SignatureField label="Entregado por:" nameFieldName="entregadoPorNombre" ccFieldName={null} signatureFieldName="entregadoPorFirma" isReadOnly={readOnly} control={control} />
                                 <SignatureField label="Recibido a conformidad por:" nameFieldName="recibidoPorNombre" ccFieldName={null} signatureFieldName="recibidoPorFirma" isReadOnly={readOnly} control={control} />
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
                
                {!readOnly && (
                    <div className="flex justify-end">
                        <Button size="lg" type="submit" disabled={isLoading}>{isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}{isEditing ? 'Actualizar Acta' : 'Guardar y Finalizar Acta'}</Button>
                    </div>
                )}
            </form>
             <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{alertInfo.title}</AlertDialogTitle>
                        <AlertDialogDescription>{alertInfo.description}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogAction onClick={() => setIsAlertOpen(false)}>Cerrar</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </FormProvider>
    );
}
