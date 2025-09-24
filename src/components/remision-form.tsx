

"use client";

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useForm, useFieldArray, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { RemisionDataSchema, type RemisionData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { FileText, MapPin, CalendarIcon, Computer, Receipt, FilePenLine, ListChecks, MessageSquare, PlusCircle, Trash2, UserCheck, Save, Pencil } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import SignatureCanvas, { type SignatureCanvasRef } from '@/components/signature-canvas';
import Image from 'next/image';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { getUserProfile } from '@/app/actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { regionalData } from '@/lib/nomenclatura-data';

interface RemisionFormProps {
  initialData?: Partial<RemisionData>;
  readOnly?: boolean;
  onSubmit?: (data: RemisionData) => Promise<void>;
  isLoading?: boolean;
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
        <div className="space-y-2">
            <h3 className="font-semibold text-center text-gray-700 text-sm">{label}</h3>
            <FormField control={nameField.control} name={nameField.name} render={({ field }) => (
                <FormItem><FormLabel className="text-xs">Nombre</FormLabel><FormControl><Input {...field} placeholder="Nombre completo" className="h-8 text-xs" value={field.value || ''}/></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={ccField.control} name={ccField.name} render={({ field }) => (
                <FormItem><FormLabel className="text-xs">Cédula</FormLabel><FormControl><Input {...field} placeholder="Número de cédula" className="h-8 text-xs" value={field.value || ''}/></FormControl><FormMessage /></FormItem>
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
                        <FormItem><FormLabel>Oficina Origen</FormLabel>
                          {readOnly ? <p className="text-sm pt-2">{field.value || 'N/A'}</p> : 
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar origen..." /></SelectTrigger></FormControl>
                              <SelectContent><ScrollArea className="h-[200px]">{allMunicipios.map(m => <SelectItem key={`origen-${m.value}`} value={m.value}>{m.label}</SelectItem>)}</ScrollArea></SelectContent>
                            </Select>
                          }
                        <FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="destino" render={({ field }) => (
                        <FormItem><FormLabel>Destino</FormLabel>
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
                        <FormField control={form.control} name="entregaFirma" render={({ field }) => (
                           <SignatureFieldWithDialog 
                             label="ENTREGA"
                             nameField={{ control: form.control, name: 'entregaNombre' }}
                             ccField={{ control: form.control, name: 'entregaCC' }}
                             signatureField={field}
                             isReadOnly={readOnly}
                           />
                        )}/>
                        <FormField control={form.control} name="recibeFirma" render={({ field }) => (
                             <SignatureFieldWithDialog 
                             label="RECIBE"
                             nameField={{ control: form.control, name: 'recibeNombre' }}
                             ccField={{ control: form.control, name: 'recibeCC' }}
                             signatureField={field}
                             isReadOnly={readOnly}
                           />
                        )}/>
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
                <Button size="lg" type="submit" disabled={isLoading}>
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
