"use client";

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useForm, useFieldArray, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { RemisionDataSchema, type RemisionData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { FileText, MapPin, CalendarIcon, Computer, Receipt, FilePenLine, ListChecks, MessageSquare, PlusCircle, Trash2, UserCheck, Save } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { getUserProfile } from '@/app/actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { regionalData } from '@/lib/nomenclatura-data';
import { SignatureField } from './signature-field';


interface RemisionFormProps {
  initialData?: Partial<RemisionData>;
  readOnly?: boolean;
  onSubmit?: (data: RemisionData) => Promise<void>;
  isLoading?: boolean;
}

const defaultFormValues: Partial<RemisionData> = {
  fechaSolicitud: new Date(),
  origen: '',
  destino: '',
  tiposItems: { equipos: false, facturas: false, otros: false },
  elementos: [{ serial: '', cantidad: 1, descripcion: '' }],
  observaciones: '',
  estado: 'Pendiente',
  entregaNombre: '',
  entregaCC: '',
  entregaFirma: '',
  recibeNombre: '',
  recibeCC: '',
  recibeFirma: '',
};

export function RemisionForm({ initialData, readOnly = false, onSubmit, isLoading = false }: RemisionFormProps) {
  const form = useForm<RemisionData>({
    resolver: zodResolver(RemisionDataSchema),
    defaultValues: defaultFormValues,
    mode: 'onChange', // Validate on change to enable/disable button
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "elementos",
  });

  const allMunicipios = React.useMemo(() => {
    const unique = [...new Set(regionalData.map(item => item.municipio.trim()))];
    return unique.sort().map(m => ({ label: m, value: m }));
  }, []);
  
  useEffect(() => {
    form.reset(initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues);
  }, [initialData, form]);

  useEffect(() => {
    if (!initialData) {
      const unsubscribe = onAuthStateChanged(auth, async (user) => {
        if (user) {
          const profile = await getUserProfile(user.uid);
          if (profile) {
            form.setValue('entregaNombre', profile.displayName || user.displayName || '');
            form.setValue('entregaCC', profile.documentoIdentidad || '');
            form.setValue('origen', profile.location || '');
          }
        }
      });
      return () => unsubscribe();
    }
  }, [initialData, form]);

  const handleFormSubmit = (data: RemisionData) => {
    if (readOnly || !onSubmit) return;
    onSubmit(data);
  };
  
  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleFormSubmit)}
        className="w-full"
        id="remision-form"
      >
        <Card className={cn("w-full max-w-4xl mx-auto", readOnly && "bg-transparent border-0 shadow-none")}>
            <CardHeader className="text-center">
                <CardTitle className="text-2xl font-bold">Guía de Remisión</CardTitle>
                <CardDescription>
                  {readOnly ? `Detalles de la remisión ${initialData?.consecutivo || ''}` : 'Complete la información para generar una nueva guía de remisión.'}
                </CardDescription>
            </CardHeader>
            <CardContent className="p-4 sm:p-6">
              <Accordion type="multiple" defaultValue={['item-1', 'item-2']} className="w-full">
                <AccordionItem value="item-1">
                  <AccordionTrigger className="text-lg font-semibold">Información General</AccordionTrigger>
                  <AccordionContent className="pt-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4">
                      <FormField control={form.control} name="fechaSolicitud" render={({ field }) => (
                        <FormItem className="flex flex-col"><FormLabel>Fecha Solicitud</FormLabel>
                          {readOnly ? (<p className="text-sm pt-2">{field.value ? format(new Date(field.value), "PPP", { locale: es }) : 'N/A'}</p>) : (
                            <Popover><PopoverTrigger asChild><FormControl><Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")}>{field.value ? format(new Date(field.value), "PPP", { locale: es }) : <span>Seleccione una fecha</span>}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" /></Button></FormControl></PopoverTrigger>
                              <PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value ? new Date(field.value) : undefined} onSelect={field.onChange} initialFocus locale={es}/></PopoverContent>
                            </Popover>
                          )}
                        <FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="origen" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Oficina Origen <span className="text-red-500">*</span></FormLabel>
                          {readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : 
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar origen..." /></SelectTrigger></FormControl>
                              <SelectContent><ScrollArea className="h-[200px]">{allMunicipios.map(m => <SelectItem key={`origen-${m.value}`} value={m.value}>{m.label}</SelectItem>)}</ScrollArea></SelectContent>
                            </Select>
                          }
                        <FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="destino" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Destino <span className="text-red-500">*</span></FormLabel>
                          {readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : 
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar destino..." /></SelectTrigger></FormControl>
                              <SelectContent><ScrollArea className="h-[200px]">{allMunicipios.map(m => <SelectItem key={`destino-${m.value}`} value={m.value}>{m.label}</SelectItem>)}</ScrollArea></SelectContent>
                            </Select>
                          }
                        <FormMessage /></FormItem>
                      )} />
                      <div className="md:col-span-3">
                        <FormLabel className="text-sm font-medium">Tipos de Ítems en Remisión</FormLabel>
                        <div className="flex flex-row items-center flex-wrap gap-x-6 gap-y-2 pt-2">
                            <FormField control={form.control} name="tiposItems.equipos" render={({ field }) => (
                                <FormItem className="flex items-center space-x-2"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={readOnly}/></FormControl><FormLabel className="font-normal flex items-center gap-1.5 cursor-pointer"><Computer className="h-4 w-4" /> Equipos</FormLabel></FormItem>
                            )} />
                            <FormField control={form.control} name="tiposItems.facturas" render={({ field }) => (
                                <FormItem className="flex items-center space-x-2"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={readOnly}/></FormControl><FormLabel className="font-normal flex items-center gap-1.5 cursor-pointer"><Receipt className="h-4 w-4" /> Facturas</FormLabel></FormItem>
                            )} />
                            <FormField control={form.control} name="tiposItems.otros" render={({ field }) => (
                                <FormItem className="flex items-center space-x-2"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={readOnly}/></FormControl><FormLabel className="font-normal flex items-center gap-1.5 cursor-pointer"><FilePenLine className="h-4 w-4" /> Otros</FormLabel></FormItem>
                            )} />
                        </div>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-2">
                    <AccordionTrigger className="text-lg font-semibold">Listado de Elementos</AccordionTrigger>
                    <AccordionContent className="pt-4 space-y-4">
                      {fields.map((field, index) => (
                          <div key={field.id} className="border p-4 rounded-lg bg-muted/50 relative">
                              {!readOnly && (
                                  <Button type="button" variant="ghost" size="icon" className="absolute top-2 right-2 h-7 w-7 text-destructive" onClick={() => remove(index)}>
                                      <Trash2 className="h-4 w-4" />
                                  </Button>
                              )}
                              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                                  <FormField control={form.control} name={`elementos.${index}.serial`} render={({ field }) => (
                                      <FormItem className="md:col-span-3"><FormLabel>Serial/ID</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}<FormMessage /></FormItem>
                                  )}/>
                                  <FormField control={form.control} name={`elementos.${index}.cantidad`} render={({ field }) => (
                                      <FormItem className="md:col-span-2"><FormLabel>Cantidad</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value}</p> : <FormControl><Input type="number" {...field} onChange={e => field.onChange(parseInt(e.target.value, 10) || 1)} min="1" /></FormControl>}<FormMessage /></FormItem>
                                  )}/>
                                   <FormField control={form.control} name={`elementos.${index}.descripcion`} render={({ field }) => (
                                      <FormItem className="md:col-span-7"><FormLabel>Descripción</FormLabel>{readOnly ? <p className="text-sm pt-2">{field.value}</p> : <FormControl><Input {...field} value={field.value || ''} /></FormControl>}<FormMessage /></FormItem>
                                  )}/>
                              </div>
                          </div>
                      ))}
                      {!readOnly && (
                          <Button type="button" variant="outline" size="sm" onClick={() => append({ serial: '', cantidad: 1, descripcion: '' })}>
                              <PlusCircle className="mr-2 h-4 w-4" /> Agregar Elemento
                          </Button>
                      )}
                    </AccordionContent>
                </AccordionItem>
                 <AccordionItem value="item-3">
                    <AccordionTrigger className="text-lg font-semibold">Observaciones</AccordionTrigger>
                    <AccordionContent className="pt-4">
                       <FormField control={form.control} name="observaciones" render={({ field }) => (
                          <FormItem><FormLabel>Observaciones adicionales</FormLabel>{readOnly ? <p className="text-sm pt-2 whitespace-pre-wrap">{field.value || 'N/A'}</p> : <FormControl><Textarea {...field} rows={3} value={field.value || ''} /></FormControl>}<FormMessage /></FormItem>
                       )} />
                    </AccordionContent>
                </AccordionItem>
                 <AccordionItem value="item-4">
                    <AccordionTrigger className="text-lg font-semibold">Firmas</AccordionTrigger>
                    <AccordionContent className="pt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                       <SignatureField
                            label="ENTREGA"
                            nameField={form.register('entregaNombre')}
                            ccField={form.register('entregaCC')}
                            signatureField={form.control.getFieldState('entregaFirma')}
                            setSignatureValue={(value) => form.setValue('entregaFirma', value, { shouldValidate: true })}
                            isReadOnly={readOnly || !!initialData?.entregaFirma}
                            initialSignature={initialData?.entregaFirma}
                            isRequired
                        />
                        <SignatureField
                            label="RECIBE"
                            nameField={form.register('recibeNombre')}
                            ccField={form.register('recibeCC')}
                            signatureField={form.control.getFieldState('recibeFirma')}
                            setSignatureValue={(value) => form.setValue('recibeFirma', value, { shouldValidate: true })}
                            isReadOnly={readOnly || !!initialData?.recibeFirma}
                             initialSignature={initialData?.recibeFirma}
                        />
                    </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
            {!readOnly && (
              <CardFooter className="justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => form.reset(defaultFormValues)}>
                    <Trash2 className="mr-2 h-4 w-4"/>
                    Limpiar
                </Button>
                <Button size="lg" type="submit" disabled={isLoading || !form.formState.isValid}>
                  <Save className="mr-2 h-4 w-4" />
                  {isLoading ? 'Generando...' : 'Generar Remisión'}
                </Button>
              </CardFooter>
            )}
        </Card>
      </form>
    </Form>
  );
}
