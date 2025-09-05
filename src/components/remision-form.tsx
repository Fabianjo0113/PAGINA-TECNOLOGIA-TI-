
"use client";

import React, { useRef, useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { RemisionDataSchema, type RemisionData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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


interface RemisionFormProps {
  initialData?: Partial<RemisionData>;
  readOnly?: boolean;
  onSubmit?: (data: RemisionData) => Promise<void>;
  isLoading?: boolean;
}

const SignatureField = ({
  label,
  nameField,
  ccField,
  signatureField,
  initialSignature,
  isReadOnly,
}: {
  label: string,
  nameField: any,
  ccField: any,
  signatureField: any,
  initialSignature?: string | null,
  isReadOnly?: boolean,
}) => {
    const signatureCanvasRef = useRef<SignatureCanvasRef>(null);
    const [signature, setSignature] = useState<string | null>(initialSignature || null);
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    useEffect(() => {
        setSignature(initialSignature || null);
    }, [initialSignature]);

    const handleSaveSignature = () => {
        const dataUrl = signatureCanvasRef.current?.toDataURL();
        if (dataUrl) {
            setSignature(dataUrl);
            signatureField.onChange(dataUrl);
        }
        setIsDialogOpen(false);
    };
    
    const handleClear = () => {
        setSignature(null);
        signatureField.onChange('');
    };

    if (isReadOnly) {
      return (
        <div className="space-y-1">
          <p className="font-semibold text-center text-gray-700 text-sm">{label}</p>
          {signature ? (
            <div className="border rounded-md p-2 bg-muted flex justify-center h-[100px]">
              <Image src={signature} alt={`Firma de ${label}`} width={200} height={100} className="object-contain" />
            </div>
          ) : <div className="border rounded-md p-2 bg-muted text-center text-xs text-muted-foreground h-[100px] flex items-center justify-center">No hay firma.</div>}
          <p className="h-8 text-xs p-1 border-t text-center">{nameField.value || 'N/A'}</p>
          <p className="h-8 text-xs p-1 border-t text-center">{ccField.value || 'N/A'}</p>
        </div>
      );
    }
    
    return (
        <div className="space-y-1">
            <h3 className="font-semibold text-center text-gray-700 text-sm">{label}</h3>
            <FormField control={nameField.control} name={nameField.name} render={({ field }) => (
                <FormItem><FormLabel className="text-xs">Nombre</FormLabel><FormControl><Input {...field} placeholder="Nombre completo" className="h-8 text-xs" /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={ccField.control} name={ccField.name} render={({ field }) => (
                <FormItem><FormLabel className="text-xs">Cédula</FormLabel><FormControl><Input {...field} placeholder="Número de cédula" className="h-8 text-xs" /></FormControl><FormMessage /></FormItem>
            )} />
            <FormItem>
                <FormLabel className="text-xs">Firma</FormLabel>
                 <div className="border rounded-md p-2 min-h-[70px] flex items-center justify-center bg-muted">
                    {signature ? (
                        <div className="relative">
                            <Image src={signature} alt="Firma" width={150} height={75} className="object-contain" />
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
                        <DialogDescription>Dibuja en el recuadro de abajo. La página no se moverá.</DialogDescription>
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

  const handleFormSubmit = (data: RemisionData) => {
    if (readOnly || !onSubmit) return;
    onSubmit(data);
  };
  
  const autoGrowTextarea = (element: HTMLTextAreaElement | null) => {
    if (element) {
      element.style.height = 'auto'; 
      element.style.height = `${element.scrollHeight}px`;
    }
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleFormSubmit)}
        className="w-full space-y-4 bg-white"
        id="remision-form"
      >
        {readOnly && (
          <div
            className="h-[120px] w-full bg-cover bg-no-repeat bg-top relative"
            style={{ backgroundImage: `url('https://i.ibb.co/hRmNq6qD/Imagen4.png')` }}
          >
            {initialData?.consecutivo && (
              <div className="absolute bottom-1 right-4 text-right">
                <p className="text-xs text-black font-sans">SC-CER812220 CO-SC-CER812220</p>
                <div className="flex justify-end items-baseline gap-2">
                  <p className="text-sm font-bold text-gray-700 font-sans">REMISION DE ELEMENTOS</p>
                  <p className="text-lg font-bold text-red-600 font-sans">
                    {initialData.consecutivo}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
        
        <Card className={cn("w-full", readOnly && "bg-transparent border-0 shadow-none")}>
            {!readOnly && (
              <CardHeader className="p-4">
                  <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                          <Image src="https://firebasestorage.googleapis.com/v0/b/soportemutualser.appspot.com/o/images%2Ficontec-iso-9001-logo.png?alt=media" alt="Icontec ISO 9001 Logo" width={40} height={40} className="object-contain" />
                          <Image src="https://firebasestorage.googleapis.com/v0/b/soportemutualser.appspot.com/o/images%2Fiqnet-certified-logo.png?alt=media" alt="IQNet Logo" width={40} height={40} className="object-contain" />
                      </div>
                       <Image src="https://firebasestorage.googleapis.com/v0/b/soportemutualser.appspot.com/o/images%2Fmutualser-logo.png?alt=media" alt="Mutualser Logo" width={120} height={30} className="object-contain" />
                  </div>
                   <CardTitle className="flex items-center font-semibold text-center justify-center pt-2" style={{color: 'hsl(var(--primary))'}}>
                      <FileText className="mr-2 h-5 w-5" />
                      Información General
                  </CardTitle>
              </CardHeader>
            )}
            <CardContent className={cn("space-y-4 p-4", !readOnly && "pt-2")}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-3 items-start">
                    {/* Left Column */}
                    <div className="space-y-3">
                        <div className="space-y-1">
                            <FormLabel className="text-xs">Consecutivo</FormLabel>
                            <p className={cn("flex items-center h-8 text-xs p-2 border rounded-md", readOnly ? "bg-transparent border-gray-400" : "bg-lime-50/50 border-stone-200")}>{initialData?.consecutivo || "REM-XXX"}</p>
                            <p className="text-xs text-muted-foreground">
                                El consecutivo final se asigna al generar la remisión.
                            </p>
                        </div>
                        <FormField
                          control={form.control}
                          name="origen"
                          render={({ field }) => (
                            <FormItem className="space-y-1">
                              <FormLabel className="flex items-center gap-1.5 text-slate-600 text-xs"><MapPin className="h-4 w-4" />Oficina Origen</FormLabel>
                              {readOnly ? <p className="h-8 text-xs flex items-center">{field.value || 'N/A'}</p> : <FormControl><Input {...field} placeholder="Ej: EL CARMEN DE BOLIVAR" className="h-8 text-xs" /></FormControl>}
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                    </div>
                    {/* Right Column */}
                    <div className="space-y-3">
                         <FormField
                            control={form.control}
                            name="fechaSolicitud"
                            render={({ field }) => (
                                <FormItem className="flex flex-col space-y-1">
                                <FormLabel className="text-xs">Fecha Solicitud</FormLabel>
                                {readOnly ? (
                                    <p className="h-8 text-xs flex items-center">
                                        {field.value ? format(new Date(field.value), "dd 'de' MMMM 'de' yyyy", { locale: es }) : 'N/A'}
                                    </p>
                                ) : (
                                    <Popover>
                                        <PopoverTrigger asChild>
                                        <FormControl>
                                            <Button
                                                variant={"outline"}
                                                className={cn(
                                                    "w-full pl-3 text-left font-normal h-8 text-xs",
                                                    !field.value && "text-muted-foreground"
                                                )}
                                            >
                                                {field.value ? (
                                                    format(new Date(field.value), "dd 'de' MMMM 'de' yyyy", { locale: es })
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
                                        />
                                        </PopoverContent>
                                    </Popover>
                                )}
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                          control={form.control}
                          name="destino"
                          render={({ field }) => (
                            <FormItem className="space-y-1">
                                <FormLabel className="flex items-center gap-1.5 text-slate-600 text-xs"><MapPin className="h-4 w-4" />Destino</FormLabel>
                                {readOnly ? <p className="h-8 text-xs flex items-center">{field.value || 'N/A'}</p> : <FormControl><Input {...field} placeholder="Ej: CONCEPCION CARTAGENA" className="border-primary ring-offset-2 ring-primary focus-visible:ring-1 h-8 text-xs" /></FormControl>}
                                <FormMessage />
                            </FormItem>
                          )}
                        />
                    </div>
                </div>
            
                <div className="space-y-2 pt-2">
                    <FormLabel className="font-semibold text-xs">Tipos de Ítems en Remisión (Seleccione uno o más):</FormLabel>
                    <div className="flex flex-row items-center flex-wrap gap-x-6 gap-y-2 pl-1 pt-1">
                        <FormField control={form.control} name="tiposItems.equipos" render={({ field }) => (
                             <FormItem className="flex items-center space-x-2">
                                {readOnly ? (<div className={`h-4 w-4 flex items-center justify-center border rounded-sm ${field.value ? 'bg-primary border-primary' : 'border-input'}`}><Check className={`h-3 w-3 ${field.value ? 'text-primary-foreground' : 'text-transparent'}`} /></div>) : <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl>}
                                <FormLabel className="font-normal flex items-center gap-1.5 cursor-pointer text-slate-700 text-xs">
                                    <Computer className="h-4 w-4 text-slate-500" /> Equipos de Oficina
                                </FormLabel>
                            </FormItem>
                        )} />
                        <FormField control={form.control} name="tiposItems.facturas" render={({ field }) => (
                             <FormItem className="flex items-center space-x-2">
                                {readOnly ? (<div className={`h-4 w-4 flex items-center justify-center border rounded-sm ${field.value ? 'bg-primary border-primary' : 'border-input'}`}><Check className={`h-3 w-3 ${field.value ? 'text-primary-foreground' : 'text-transparent'}`} /></div>) : <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl>}
                                <FormLabel className="font-normal flex items-center gap-1.5 cursor-pointer text-slate-700 text-xs">
                                    <Receipt className="h-4 w-4 text-slate-500" /> Facturas
                                </FormLabel>
                            </FormItem>
                        )} />
                        <FormField control={form.control} name="tiposItems.otros" render={({ field }) => (
                            <FormItem className="flex items-center space-x-2">
                                {readOnly ? (<div className={`h-4 w-4 flex items-center justify-center border rounded-sm ${field.value ? 'bg-primary border-primary' : 'border-input'}`}><Check className={`h-3 w-3 ${field.value ? 'text-primary-foreground' : 'text-transparent'}`} /></div>) : <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl>}
                                <FormLabel className="font-normal flex items-center gap-1.5 cursor-pointer text-slate-700 text-xs">
                                    <FilePenLine className="h-4 w-4 text-slate-500" /> Otros
                                </FormLabel>
                            </FormItem>
                        )} />
                    </div>
                </div>
            </CardContent>
        </Card>

        <Card className={cn(readOnly && "bg-transparent border-0 shadow-none")}>
            <CardHeader className="p-4">
                <CardTitle className="flex items-center font-semibold" style={{color: 'hsl(var(--primary))'}}>
                    <ListChecks className="mr-2 h-5 w-5" />
                    Listado de Elementos
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 p-4">
                {fields.map((field, index) => (
                    <div key={field.id} className={cn("border p-3 rounded-md relative space-y-2", readOnly ? "bg-transparent border-gray-400" : "bg-gray-50/50")}>
                        <div className="flex justify-between items-center mb-1">
                            <FormLabel className="font-semibold text-sm text-gray-700">Elemento {index + 1}</FormLabel>
                            {!readOnly && fields.length > 1 && (
                                <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => remove(index)}>
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                            )}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-x-3 gap-y-2 items-start">
                            <FormField
                                control={form.control}
                                name={`elementos.${index}.serial`}
                                render={({ field }) => (
                                    <FormItem className="md:col-span-4 space-y-1">
                                        <FormLabel className="text-xs">Serial/No.Parte/Documento</FormLabel>
                                        {readOnly ? <p className="h-8 text-xs flex items-center">{field.value || 'N/A'}</p> : <FormControl><Input {...field} placeholder="Serial o identificación" className="h-8 text-xs" /></FormControl>}
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name={`elementos.${index}.cantidad`}
                                render={({ field }) => (
                                    <FormItem className="md:col-span-2 space-y-1">
                                        <FormLabel className="text-xs">Cantidad</FormLabel>
                                        {readOnly ? <p className="h-8 text-xs flex items-center">{field.value}</p> : <FormControl><Input type="number" {...field} onChange={e => field.onChange(parseInt(e.target.value, 10) || 1)} min="1" className="h-8 text-xs" /></FormControl>}
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name={`elementos.${index}.descripcion`}
                                render={({ field }) => (
                                    <FormItem className="md:col-span-6 space-y-1">
                                        <FormLabel className="text-xs">Descripción</FormLabel>
                                        {readOnly ? <p className="text-xs min-h-[32px] whitespace-pre-wrap">{field.value || 'N/A'}</p> :
                                            <FormControl>
                                                <Textarea
                                                    {...field}
                                                    placeholder="Descripción detallada del elemento"
                                                    className="resize-none min-h-[32px] text-xs"
                                                    onInput={(e) => autoGrowTextarea(e.currentTarget as HTMLTextAreaElement)}
                                                    ref={(e) => {
                                                        field.ref(e);
                                                        if (e && readOnly && field.value) { setTimeout(() => autoGrowTextarea(e), 0); }
                                                    }}
                                                />
                                            </FormControl>
                                        }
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

        <Card className={cn(readOnly && "bg-transparent border-0 shadow-none")}>
            <CardHeader className="p-4">
                <CardTitle className="flex items-center font-semibold" style={{color: 'hsl(var(--primary))'}}>
                    <MessageSquare className="mr-2 h-5 w-5" />
                    Observaciones
                </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
                <FormField control={form.control} name="observaciones" render={({ field }) => (
                    <FormItem>
                        {readOnly ? <p className="text-xs min-h-[40px] whitespace-pre-wrap">{field.value || 'N/A'}</p> : <FormControl><Textarea {...field} placeholder="Observaciones adicionales sobre la remisión" rows={2} className="text-xs" /></FormControl>}
                        <FormMessage />
                    </FormItem>
                )} />
            </CardContent>
        </Card>
        
        <Card className={cn(readOnly && "bg-transparent border-0 shadow-none")}>
            <CardHeader className="p-4">
                <CardTitle className="flex items-center font-semibold" style={{color: 'hsl(var(--primary))'}}>
                    <UserCheck className="mr-2 h-5 w-5" />
                    Firmas de Entrega y Recepción
                </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4">
               <SignatureField
                  label="ENTREGA"
                  nameField={{ control: form.control, name: 'entregaNombre' }}
                  ccField={{ control: form.control, name: 'entregaCC' }}
                  signatureField={{ control: form.control, name: 'entregaFirma' }}
                  initialSignature={initialData?.entregaFirma}
                  isReadOnly={readOnly}
                />
                <SignatureField
                  label="RECIBE"
                  nameField={{ control: form.control, name: 'recibeNombre' }}
                  ccField={{ control: form.control, name: 'recibeCC' }}
                  signatureField={{ control: form.control, name: 'recibeFirma' }}
                  initialSignature={initialData?.recibeFirma}
                  isReadOnly={readOnly}
                />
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
