
"use client";

import React, { useRef } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { RemisionDataSchema, type RemisionData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { FileText, MapPin, CalendarIcon, Computer, Receipt, FilePenLine, ListChecks, MessageSquare, PlusCircle, Trash2, UserCheck, Save } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import SignatureCanvas, { type SignatureCanvasRef } from '@/components/sign-ease/signature-canvas';
import Image from 'next/image';

interface RemisionFormProps {
  initialData?: Partial<RemisionData>;
  readOnly?: boolean;
  onSubmit?: (data: RemisionData) => Promise<void>;
  isLoading?: boolean;
}

const defaultFormValues: RemisionData = {
  fechaSolicitud: new Date(),
  origen: '',
  destino: '',
  tiposItems: {
    equipos: false,
    facturas: false,
    otros: false,
  },
  elementos: [{ serial: '', cantidad: 1, descripcion: '' }],
  observaciones: '',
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
    defaultValues: initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues,
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "elementos",
  });
  
  const entregaSignatureCanvasRef = useRef<SignatureCanvasRef>(null);
  const recibeSignatureCanvasRef = useRef<SignatureCanvasRef>(null);

  const handleFormSubmit = (data: RemisionData) => {
    if (readOnly || !onSubmit) return;
    
    const entregaFirma = entregaSignatureCanvasRef.current?.toDataURL();
    const recibeFirma = recibeSignatureCanvasRef.current?.toDataURL();
    
    const finalData = {
        ...data,
        entregaFirma: entregaFirma || initialData?.entregaFirma || '',
        recibeFirma: recibeFirma || initialData?.recibeFirma || '',
    };
    onSubmit(finalData);
  };
  
  const autoGrowTextarea = (element: HTMLTextAreaElement | null) => {
    if (element) {
      element.style.height = 'auto'; 
      element.style.height = `${element.scrollHeight}px`;
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleFormSubmit)} className="w-full space-y-8" id="remision-form">
        
        <Card className="w-full">
            <CardHeader>
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <Image src="https://soportemutualser.firebaseapp.com/images/icontec-iso-9001-logo.png" alt="Icontec ISO 9001 Logo" width={40} height={40} className="object-contain" />
                        <Image src="https://soportemutualser.firebaseapp.com/images/iqnet-certified-logo.png" alt="IQNet Logo" width={40} height={40} className="object-contain" />
                    </div>
                     <Image src="https://soportemutualser.firebaseapp.com/images/mutualser-logo.png" alt="Mutualser Logo" width={120} height={30} className="object-contain" />
                </div>
                 <CardTitle className="flex items-center font-semibold text-center justify-center pt-4" style={{color: 'hsl(var(--primary))'}}>
                    <FileText className="mr-2 h-5 w-5" />
                    Información General
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-8 pt-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6 items-start">
                    {/* Left Column */}
                    <div className="space-y-6">
                        <div className="space-y-2">
                            <FormLabel>Consecutivo</FormLabel>
                            <Input value={initialData?.consecutivo || "REM-XXX"} disabled className="bg-lime-50/50 border-stone-200" />
                            <p className="text-xs text-muted-foreground">
                                El consecutivo final se asigna al generar la remisión.
                            </p>
                        </div>
                        <FormField
                          control={form.control}
                          name="origen"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="flex items-center gap-1.5 text-slate-600"><MapPin className="h-4 w-4" />Oficina Origen</FormLabel>
                              <FormControl><Input {...field} placeholder="Ej: EL CARMEN DE BOLIVAR" disabled={readOnly} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                    </div>
                    {/* Right Column */}
                    <div className="space-y-6">
                         <FormField
                            control={form.control}
                            name="fechaSolicitud"
                            render={({ field }) => (
                                <FormItem className="flex flex-col">
                                <FormLabel>Fecha Solicitud</FormLabel>
                                <Popover>
                                    <PopoverTrigger asChild disabled={readOnly}>
                                    <FormControl>
                                        <Button
                                            variant={"outline"}
                                            className={cn(
                                                "w-full pl-3 text-left font-normal",
                                                !field.value && "text-muted-foreground"
                                            )}
                                        >
                                            {field.value ? (
                                                format(field.value, "dd 'de' MMMM 'de' yyyy", { locale: es })
                                            ) : (
                                                <span>Seleccione una fecha</span>
                                            )}
                                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                        </Button>
                                    </FormControl>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0" align="start">
                                    <Calendar
                                        mode="single"
                                        selected={field.value}
                                        onSelect={field.onChange}
                                        initialFocus
                                        locale={es}
                                        disabled={readOnly}
                                    />
                                    </PopoverContent>
                                </Popover>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                          control={form.control}
                          name="destino"
                          render={({ field }) => (
                            <FormItem>
                                <FormLabel className="flex items-center gap-1.5 text-slate-600"><MapPin className="h-4 w-4" />Destino</FormLabel>
                                <FormControl><Input {...field} placeholder="Ej: CONCEPCION CARTAGENA" disabled={readOnly} className="border-primary ring-offset-2 ring-primary focus-visible:ring-1" /></FormControl>
                                <FormMessage />
                            </FormItem>
                          )}
                        />
                    </div>
                </div>
            
                <div className="space-y-4 pt-4">
                    <FormLabel className="font-semibold">Tipos de Ítems en Remisión (Seleccione uno o más):</FormLabel>
                    <div className="flex flex-row items-center flex-wrap gap-8 pl-1 pt-2">
                        <FormField control={form.control} name="tiposItems.equipos" render={({ field }) => (
                             <FormItem className="flex items-center space-x-3">
                                <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={readOnly} /></FormControl>
                                <FormLabel className="font-normal flex items-center gap-2 cursor-pointer text-slate-700">
                                    <Computer className="h-4 w-4 text-slate-500" /> Equipos de Oficina
                                </FormLabel>
                            </FormItem>
                        )} />
                        <FormField control={form.control} name="tiposItems.facturas" render={({ field }) => (
                             <FormItem className="flex items-center space-x-3">
                                <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={readOnly} /></FormControl>
                                <FormLabel className="font-normal flex items-center gap-2 cursor-pointer text-slate-700">
                                    <Receipt className="h-4 w-4 text-slate-500" /> Facturas
                                </FormLabel>
                            </FormItem>
                        )} />
                        <FormField control={form.control} name="tiposItems.otros" render={({ field }) => (
                            <FormItem className="flex items-center space-x-3">
                                <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={readOnly} /></FormControl>
                                <FormLabel className="font-normal flex items-center gap-2 cursor-pointer text-slate-700">
                                    <FilePenLine className="h-4 w-4 text-slate-500" /> Otros
                                </FormLabel>
                            </FormItem>
                        )} />
                    </div>
                </div>
            </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle className="flex items-center font-semibold" style={{color: 'hsl(var(--primary))'}}>
                    <ListChecks className="mr-2 h-5 w-5" />
                    Listado de Elementos
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                {fields.map((field, index) => (
                    <div key={field.id} className="border p-4 rounded-md relative space-y-4 bg-gray-50/50">
                        <div className="flex justify-between items-center">
                            <FormLabel className="font-semibold text-base text-gray-700">Elemento {index + 1}</FormLabel>
                            {!readOnly && fields.length > 1 && (
                                <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => remove(index)}>
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                            )}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-start">
                            <FormField
                                control={form.control}
                                name={`elementos.${index}.serial`}
                                render={({ field }) => (
                                    <FormItem className="md:col-span-2 space-y-1">
                                        <FormLabel>Serial/No.Parte/Documento</FormLabel>
                                        <FormControl><Input {...field} placeholder="Serial o identificación" disabled={readOnly} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name={`elementos.${index}.cantidad`}
                                render={({ field }) => (
                                    <FormItem className="md:col-span-1 space-y-1">
                                        <FormLabel>Cantidad</FormLabel>
                                        <FormControl><Input type="number" {...field} onChange={e => field.onChange(parseInt(e.target.value, 10) || 1)} min="1" disabled={readOnly} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name={`elementos.${index}.descripcion`}
                                render={({ field }) => (
                                    <FormItem className="md:col-span-2 space-y-1">
                                        <FormLabel>Descripción</FormLabel>
                                        <FormControl>
                                            <Textarea
                                                {...field}
                                                placeholder="Descripción detallada del elemento"
                                                disabled={readOnly}
                                                className="resize-none min-h-[40px]"
                                                onInput={!readOnly ? (e) => autoGrowTextarea(e.currentTarget as HTMLTextAreaElement) : undefined}
                                                ref={(e) => {
                                                    field.ref(e);
                                                    if (e && readOnly && field.value) { setTimeout(() => autoGrowTextarea(e), 0); }
                                                }}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                    </div>
                ))}
                {!readOnly && (
                    <Button type="button" variant="outline" onClick={() => append({ serial: '', cantidad: 1, descripcion: '' })}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Agregar Elemento
                    </Button>
                )}
            </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle className="flex items-center font-semibold" style={{color: 'hsl(var(--primary))'}}>
                    <MessageSquare className="mr-2 h-5 w-5" />
                    Observaciones
                </CardTitle>
            </CardHeader>
            <CardContent>
                <FormField control={form.control} name="observaciones" render={({ field }) => (
                    <FormItem>
                        <FormControl><Textarea {...field} placeholder="Observaciones adicionales sobre la remisión" rows={4} disabled={readOnly} /></FormControl>
                        <FormMessage />
                    </FormItem>
                )} />
            </CardContent>
        </Card>
        
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center font-semibold" style={{color: 'hsl(var(--primary))'}}>
                    <UserCheck className="mr-2 h-5 w-5" />
                    Firmas de Entrega y Recepción
                </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1 border p-4 rounded-md bg-gray-50/50">
                    <h3 className="font-semibold text-center text-gray-700">ENTREGA</h3>
                    <FormField control={form.control} name="entregaNombre" render={({ field }) => (
                        <FormItem><FormLabel>Nombre</FormLabel><FormControl><Input {...field} placeholder="Nombre de quien entrega" disabled={readOnly} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="entregaCC" render={({ field }) => (
                        <FormItem><FormLabel>Cédula</FormLabel><FormControl><Input {...field} placeholder="Cédula de quien entrega" disabled={readOnly} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormItem>
                        <FormLabel>Firma</FormLabel>
                        {readOnly && initialData?.entregaFirma ? (
                            <Image src={initialData.entregaFirma} alt="Firma Entrega" width={280} height={80} className="object-contain border rounded-md" unoptimized/>
                        ) : !readOnly ? (
                            <>
                                <SignatureCanvas ref={entregaSignatureCanvasRef} initialDataURL={initialData?.entregaFirma} width={280} height={80} className="w-full h-auto aspect-[3.5/1] rounded-md border-input" />
                                <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => entregaSignatureCanvasRef.current?.clear()}><Trash2 className="mr-2 h-3 w-3" />Limpiar</Button>
                            </>
                        ) : <p className="text-xs text-muted-foreground p-2">No hay firma.</p>}
                    </FormItem>
                </div>
                <div className="space-y-1 border p-4 rounded-md bg-gray-50/50">
                    <h3 className="font-semibold text-center text-gray-700">RECIBE</h3>
                    <FormField control={form.control} name="recibeNombre" render={({ field }) => (
                        <FormItem><FormLabel>Nombre</FormLabel><FormControl><Input {...field} placeholder="Nombre de quien recibe" disabled={readOnly} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="recibeCC" render={({ field }) => (
                        <FormItem><FormLabel>Cédula</FormLabel><FormControl><Input {...field} placeholder="Cédula de quien recibe" disabled={readOnly} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormItem>
                        <FormLabel>Firma</FormLabel>
                        {readOnly && initialData?.recibeFirma ? (
                            <Image src={initialData.recibeFirma} alt="Firma Recibe" width={280} height={80} className="object-contain border rounded-md" unoptimized/>
                        ) : !readOnly ? (
                            <>
                                <SignatureCanvas ref={recibeSignatureCanvasRef} initialDataURL={initialData?.recibeFirma} width={280} height={80} className="w-full h-auto aspect-[3.5/1] rounded-md border-input" />
                                <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => recibeSignatureCanvasRef.current?.clear()}><Trash2 className="mr-2 h-3 w-3" />Limpiar</Button>
                            </>
                        ) : <p className="text-xs text-muted-foreground p-2">No hay firma.</p>}
                    </FormItem>
                </div>
            </CardContent>
        </Card>

        {!readOnly && (
            <div className="flex justify-end">
                <Button size="lg" type="submit" disabled={isLoading}>
                    {isLoading ? 'Generando...' : <><Save className="mr-2 h-4 w-4" /> Generar Remisión</>}
                </Button>
            </div>
        )}
      </form>
    </Form>
  );
}
