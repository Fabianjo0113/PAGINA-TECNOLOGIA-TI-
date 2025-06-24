
"use client";

import React, { useRef, useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { useForm, Controller, useFieldArray, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { EntregaRetiroActaDataSchema, type EntregaRetiroActaData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Eye, Save, Trash2, ScanLine, PlusCircle, Trash } from 'lucide-react';
import { useRouter } from 'next/navigation';
import SignatureCanvas, { type SignatureCanvasRef } from '@/components/sign-ease/signature-canvas';
import { SignatureAnalysisModal } from '@/components/signature-analysis-modal';
import { useToast } from "@/hooks/use-toast";

interface EntregaRetiroFormProps {
  initialData?: Partial<EntregaRetiroActaData>;
  readOnly?: boolean;
  onSubmit?: (data: EntregaRetiroActaData) => Promise<void>;
  isLoading?: boolean;
  isEditing?: boolean;
}

const defaultFormValues = EntregaRetiroActaDataSchema.parse({});

export function EntregaRetiroForm({ initialData, readOnly = false, onSubmit, isLoading = false, isEditing = false }: EntregaRetiroFormProps) {
  const form = useForm<EntregaRetiroActaData>({
    resolver: zodResolver(EntregaRetiroActaDataSchema),
    defaultValues: initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues,
  });
  const router = useRouter();
  const { toast } = useToast();

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "softwareInstalado",
  });

  const entregadoPorSignatureCanvasRef = useRef<SignatureCanvasRef>(null);
  const recibidoPorSignatureCanvasRef = useRef<SignatureCanvasRef>(null);

  const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState(false);
  const [signatureToAnalyzeUri, setSignatureToAnalyzeUri] = useState<string | undefined>(undefined);
  
  const [entregadoPorSignaturePreviewUrl, setEntregadoPorSignaturePreviewUrl] = useState<string | undefined>(initialData?.entregadoPorFirma);
  const [recibidoPorSignaturePreviewUrl, setRecibidoPorSignaturePreviewUrl] = useState<string | undefined>(initialData?.recibidoPorFirma);

  useEffect(() => {
    form.reset(initialData ? { ...defaultFormValues, ...initialData } : defaultFormValues);
    setEntregadoPorSignaturePreviewUrl(initialData?.entregadoPorFirma);
    setRecibidoPorSignaturePreviewUrl(initialData?.recibidoPorFirma);
  }, [initialData, form]);

  const handleFormSubmit = async (formDataFromHook: EntregaRetiroActaData) => {
    const fullFormData = { ...formDataFromHook };

    if (!readOnly) {
      fullFormData.entregadoPorFirma = entregadoPorSignatureCanvasRef.current?.toDataURL() || initialData?.entregadoPorFirma || '';
      fullFormData.recibidoPorFirma = recibidoPorSignatureCanvasRef.current?.toDataURL() || initialData?.recibidoPorFirma || '';
    }
    
    if (onSubmit) { 
      await onSubmit(fullFormData);
    } else {
      console.warn("EntregaRetiroForm: onSubmit prop was not provided.");
    }
  };
  
  const openSignatureAnalysisModal = (type: 'entregado' | 'recibido') => {
    const canvasRef = type === 'entregado' ? entregadoPorSignatureCanvasRef : recibidoPorSignatureCanvasRef;
    const dataUri = canvasRef.current?.toDataURL();
    if (dataUri) {
      setSignatureToAnalyzeUri(dataUri);
      setIsAnalysisModalOpen(true);
    } else {
      toast({
        title: "Lienzo Vacío",
        description: "Por favor, dibuje una firma antes de analizar.",
        variant: "destructive",
      });
    }
  };

  const handleDrawEnd = useCallback((signatureType: 'entregado' | 'recibido') => (isEmpty: boolean) => {
    const canvasRef = signatureType === 'entregado' ? entregadoPorSignatureCanvasRef : recibidoPorSignatureCanvasRef;
    const setPreviewUrl = signatureType === 'entregado' ? setEntregadoPorSignaturePreviewUrl : setRecibidoPorSignaturePreviewUrl;
    if (!isEmpty) {
      const url = canvasRef.current?.toDataURL();
      setPreviewUrl(url);
    } else {
      setPreviewUrl(undefined);
    }
  }, []);

  const handleClearSignature = (signatureType: 'entregado' | 'recibido') => () => {
    const canvasRef = signatureType === 'entregado' ? entregadoPorSignatureCanvasRef : recibidoPorSignatureCanvasRef;
    const setPreviewUrl = signatureType === 'entregado' ? setEntregadoPorSignaturePreviewUrl : setRecibidoPorSignaturePreviewUrl;
    canvasRef.current?.clear();
    setPreviewUrl(undefined); 
  };
  
  const autoGrowTextarea = (element: HTMLTextAreaElement | null) => {
    if (element) {
      element.style.height = 'auto'; 
      element.style.height = `${element.scrollHeight}px`;
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
        const obsTextarea = document.getElementById('observacionesActaTextarea') as HTMLTextAreaElement;
        autoGrowTextarea(obsTextarea);
    }, 0); 
    return () => clearTimeout(timer);
  }, [initialData, form, readOnly]);


  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleFormSubmit)}>
        <div className="min-h-screen bg-gray-50 p-2 sm:p-4 md:p-8 flex justify-center relative">
          <Card id="entrega-retiro-form-card" className="w-full max-w-5xl shadow-2xl rounded-lg relative">
            <div 
              className="absolute right-0 top-1/2 transform -translate-y-1/2 -mr-3 text-xs font-bold text-gray-400"
              style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg) translateY(50%)', right: '-12px', top: 'auto', bottom: '20%' }}
            >
              VIGILADO Supersalud
            </div>

            <CardHeader className="bg-blue-600 p-3 rounded-t-lg">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Image id="logo-icontec-er" src="https://soportemutualser.firebaseapp.com/images/icontec-iso-9001-logo.png" alt="Icontec ISO 9001 Logo" width={40} height={40} className="object-contain bg-white p-0.5 rounded-sm" unoptimized={true}/>
                  <Image id="logo-iqnet-er" src="https://soportemutualser.firebaseapp.com/images/iqnet-certified-logo.png" alt="IQNet Logo" width={40} height={40} className="object-contain bg-white p-0.5 rounded-sm" unoptimized={true}/>
                </div>
                <Image id="logo-mutualser-er" src="https://soportemutualser.firebaseapp.com/images/mutualser-logo.png" alt="Mutualser Logo" width={120} height={30} className="object-contain" unoptimized={true}/>
              </div>
              <CardTitle className="text-center text-white text-base sm:text-lg md:text-xl font-bold mt-2">
                FORMATO ACTA DE ENTREGA O RETIRO DE EQUIPOS DE CÓMPUTO
                 {readOnly && initialData?.consecutivo && (
                    <span className="block text-sm font-semibold text-gray-200 mt-1">
                      Consecutivo N°: {initialData.consecutivo}
                    </span>
                  )}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 md:p-4 space-y-3">
              <FormField
                control={form.control}
                name="objetivo"
                render={({ field }) => (
                  <FormItem className="bg-gray-100 p-2 rounded-md">
                    <FormLabel className="text-xs font-semibold">Objetivo:</FormLabel>
                    <FormControl>
                      <Textarea {...field} value={field.value || ''} disabled={readOnly || true} className="text-xs leading-tight min-h-[30px]" 
                        onInput={!readOnly ? (e) => autoGrowTextarea(e.currentTarget as HTMLTextAreaElement) : undefined}
                        ref={(e) => { field.ref(e); if (e && readOnly && field.value) { setTimeout(() => autoGrowTextarea(e), 0);} }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="border p-2 rounded-md space-y-2">
                <p className="text-center font-semibold bg-gray-200 text-xs py-1 rounded-sm">DATOS EQUIPO</p>
                <div className="grid grid-cols-1 md:grid-cols-8 gap-x-3 gap-y-2 items-start">
                  <FormField control={form.control} name="fecha" render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel htmlFor="fecha" className="text-xs">Fecha:</FormLabel>
                      <FormControl><Input id="fecha" type="date" {...field} value={field.value || ''} disabled={readOnly} className="h-7 text-xs"/></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="ubicacion" render={({ field }) => (
                    <FormItem className="md:col-span-3">
                      <FormLabel htmlFor="ubicacion" className="text-xs">Ubicación:</FormLabel>
                      <FormControl><Input id="ubicacion" {...field} value={field.value || ''} disabled={readOnly} className="h-7 text-xs"/></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="tipoActa" render={({ field }) => (
                    <FormItem className="md:col-span-3">
                      <FormLabel className="text-xs invisible md:visible">Tipo Acta:</FormLabel> 
                      <FormControl>
                        <RadioGroup
                          onValueChange={field.onChange}
                          value={field.value || ''}
                          disabled={readOnly}
                          className="flex items-center space-x-1 h-7"
                        >
                          <FormItem className="flex items-center space-x-1 space-y-0">
                            <FormControl><RadioGroupItem value="ENTREGA" id="entrega-radio" /></FormControl>
                            <FormLabel htmlFor="entrega-radio" className="text-xs font-normal">ENTREGA</FormLabel>
                          </FormItem>
                          <span className="text-xs px-1 self-center">X</span>
                          <FormItem className="flex items-center space-x-1 space-y-0">
                            <FormControl><RadioGroupItem value="RETIRO" id="retiro-radio" /></FormControl>
                            <FormLabel htmlFor="retiro-radio" className="text-xs font-normal">RETIRO</FormLabel>
                          </FormItem>
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <FormField control={form.control} name="nombreUsuario" render={({ field }) => (
                    <FormItem className="md:col-span-5">
                      <FormLabel className="text-xs">Nombre del usuario:</FormLabel>
                      <FormControl><Input {...field} value={field.value || ''} disabled={readOnly} className="h-7 text-xs"/></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="cedulaUsuario" render={({ field }) => (
                    <FormItem className="md:col-span-3">
                      <FormLabel className="text-xs">C.C:</FormLabel>
                      <FormControl><Input {...field} value={field.value || ''} disabled={readOnly} className="h-7 text-xs"/></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  
                  <FormField control={form.control} name="sede" render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel className="text-xs">Sede:</FormLabel>
                      <FormControl><Input {...field} value={field.value || ''} disabled={readOnly} className="h-7 text-xs"/></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="piso" render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel className="text-xs">Piso:</FormLabel>
                      <FormControl><Input {...field} value={field.value || ''} disabled={readOnly} className="h-7 text-xs"/></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="puesto" render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel className="text-xs">Puesto:</FormLabel>
                      <FormControl><Input {...field} value={field.value || ''} disabled={readOnly} className="h-7 text-xs"/></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="telefono" render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel className="text-xs">Teléfono:</FormLabel>
                      <FormControl><Input {...field} value={field.value || ''} disabled={readOnly} className="h-7 text-xs"/></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  
                  <FormField control={form.control} name="idUsuarioRed" render={({ field }) => (
                    <FormItem className="md:col-span-3">
                      <FormLabel className="text-xs">ID usuario en la red:</FormLabel>
                      <FormControl><Input {...field} value={field.value || ''} disabled={readOnly} className="h-7 text-xs"/></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="nombreEquipo" render={({ field }) => (
                    <FormItem className="md:col-span-5">
                      <FormLabel className="text-xs">Nombre de Equipo:</FormLabel>
                      <FormControl><Input {...field} value={field.value || ''} disabled={readOnly} className="h-7 text-xs"/></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <FormField control={form.control} name="responsable" render={({ field }) => (
                    <FormItem className="md:col-span-6">
                      <FormLabel className="text-xs">Responsable :</FormLabel>
                      <FormControl><Input {...field} value={field.value || ''} disabled={readOnly} className="h-7 text-xs"/></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="md:col-span-2 flex items-end justify-end">
                    <FormItem className="w-full">
                      <FormLabel className="text-xs invisible md:visible">Accesorios</FormLabel> 
                      <div className="h-7 flex items-center justify-end pr-1"> 
                        <Label className="text-xs font-semibold">Accesorios</Label>
                      </div>
                    </FormItem>
                  </div>
                </div>
              </div>

              <div className="border p-2 rounded-md space-y-1">
                <div className="grid grid-cols-6 gap-1 items-start text-xs border-b pb-1">
                  <Label className="col-span-1 font-semibold self-center">Cpu</Label>
                  <FormField control={form.control} name="cpu.placa" render={({ field }) => (<FormItem><FormLabel className="text-xxs">Placa</FormLabel><FormControl><Input {...field} value={field.value?.toString() || ''} disabled={readOnly} className="h-6 text-xxs"/></FormControl></FormItem>)} />
                  <FormField control={form.control} name="cpu.sn" render={({ field }) => (<FormItem><FormLabel className="text-xxs">S/N</FormLabel><FormControl><Input {...field} value={field.value?.toString() || ''} disabled={readOnly} className="h-6 text-xxs"/></FormControl></FormItem>)} />
                  <FormField control={form.control} name="cpu.marca" render={({ field }) => (<FormItem><FormLabel className="text-xxs">Marca</FormLabel><FormControl><Input {...field} value={field.value?.toString() || ''} disabled={readOnly} className="h-6 text-xxs"/></FormControl></FormItem>)} />
                  <FormField control={form.control} name="cpu.modelo" render={({ field }) => (<FormItem><FormLabel className="text-xxs">Modelo</FormLabel><FormControl><Input {...field} value={field.value?.toString() || ''} disabled={readOnly} className="h-6 text-xxs"/></FormControl></FormItem>)} />
                  <div className="col-span-1 space-y-0.5">
                    <Label className="text-xxs font-semibold block text-center">Accesorios</Label>
                    <div className="grid grid-cols-2 gap-0.5">
                      <FormField control={form.control} name="cpu.accesorios.dDuro" render={({ field }) => (<FormItem><FormLabel className="text-xxs">D. Duro</FormLabel><FormControl><Input {...field} value={field.value?.toString() || ''} disabled={readOnly} className="h-6 text-xxs"/></FormControl></FormItem>)} />
                      <FormField control={form.control} name="cpu.accesorios.memoria" render={({ field }) => (<FormItem><FormLabel className="text-xxs">Memoria</FormLabel><FormControl><Input {...field} value={field.value?.toString() || ''} disabled={readOnly} className="h-6 text-xxs"/></FormControl></FormItem>)} />
                      <FormField control={form.control} name="cpu.accesorios.ddExt" render={({ field }) => (<FormItem><FormLabel className="text-xxs">D.D EXT</FormLabel><FormControl><Input {...field} value={field.value?.toString() || ''} disabled={readOnly} className="h-6 text-xxs"/></FormControl></FormItem>)} />
                      <FormField control={form.control} name="cpu.accesorios.memoriaUsb" render={({ field }) => (<FormItem><FormLabel className="text-xxs">Memoria USB</FormLabel><FormControl><Input {...field} value={field.value?.toString() || ''} disabled={readOnly} className="h-6 text-xxs"/></FormControl></FormItem>)} />
                    </div>
                  </div>
                </div>
                 {['monitor', 'portatil', 'impresora', 'otroDispositivo'].map((eqType) => (
                  <div key={eqType} className="grid grid-cols-6 gap-1 items-start text-xs border-b pb-1 last:border-b-0">
                    <Label className="col-span-1 font-semibold self-center capitalize">{eqType.replace(/([A-Z])/g, ' $1')}</Label>
                    <FormField control={form.control} name={`${eqType}.placa` as any} render={({ field }) => (<FormItem><FormLabel className="text-xxs">Placa</FormLabel><FormControl><Input {...field} value={field.value?.toString() || ''} disabled={readOnly} className="h-6 text-xxs"/></FormControl></FormItem>)} />
                    <FormField control={form.control} name={`${eqType}.sn` as any} render={({ field }) => (<FormItem><FormLabel className="text-xxs">S/N</FormLabel><FormControl><Input {...field} value={field.value?.toString() || ''} disabled={readOnly} className="h-6 text-xxs"/></FormControl></FormItem>)} />
                    <FormField control={form.control} name={`${eqType}.marca` as any} render={({ field }) => (<FormItem><FormLabel className="text-xxs">Marca</FormLabel><FormControl><Input {...field} value={field.value?.toString() || ''} disabled={readOnly} className="h-6 text-xxs"/></FormControl></FormItem>)} />
                    <FormField control={form.control} name={`${eqType}.modelo` as any} render={({ field }) => (<FormItem><FormLabel className="text-xxs">Modelo</FormLabel><FormControl><Input {...field} value={field.value?.toString() || ''} disabled={readOnly} className="h-6 text-xxs"/></FormControl></FormItem>)} />
                    
                    {eqType === 'portatil' && (
                       <div className="col-span-1 space-y-0.5">
                         <Label className="text-xxs font-semibold block text-center">Accesorios</Label>
                         <div className="grid grid-cols-2 gap-x-1 gap-y-0.5">
                          {(['maletin', 'guaya', 'adaptador', 'docking', 'baseDisipadora'] as const).map(acc => (
                            <FormField key={acc} control={form.control} name={`portatil.accesorios.${acc}` as any} render={({ field }) => (
                              <FormItem className="flex items-center space-x-1">
                                <FormControl><Checkbox checked={!!field.value} onCheckedChange={field.onChange} disabled={readOnly} className="w-3 h-3"/></FormControl>
                                <FormLabel className="text-xxs font-normal capitalize">{acc.replace('baseDisipadora', 'B.Disip.')}</FormLabel>
                              </FormItem>)} />
                          ))}
                         </div>
                       </div>
                    )}
                    {eqType === 'impresora' && (
                      <div className="col-span-1 space-y-0.5">
                        <Label className="text-xxs font-semibold block text-center">Accesorios</Label>
                        <FormField control={form.control} name="impresora.accesorios.mouse" render={({ field }) => (<FormItem><FormLabel className="text-xxs">Mouse</FormLabel><FormControl><Input {...field} value={field.value?.toString() || ''} disabled={readOnly} className="h-6 text-xxs"/></FormControl></FormItem>)} />
                        <FormField control={form.control} name="impresora.accesorios.teclado" render={({ field }) => (<FormItem><FormLabel className="text-xxs">Teclado</FormLabel><FormControl><Input {...field} value={field.value?.toString() || ''} disabled={readOnly} className="h-6 text-xxs"/></FormControl></FormItem>)} />
                      </div>
                    )}
                     {eqType === 'otroDispositivo' && (
                      <div className="col-span-1 space-y-0.5">
                        <Label className="text-xxs font-semibold block text-center">Accesorios</Label>
                        <FormField control={form.control} name="otroDispositivo.accesorios.otrosPerifericos" render={({ field }) => (
                          <FormItem><FormLabel className="text-xxs">Otros Periféricos</FormLabel><FormControl><Input {...field} value={field.value?.toString() || ''} disabled={readOnly} className="h-6 text-xxs"/></FormControl></FormItem>
                        )} />
                      </div>
                    )}
                    {eqType === 'monitor' && <div className="col-span-1"></div>}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2 border p-2 rounded-md items-start">
                  <FormField control={form.control} name="observacionesActa" render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel htmlFor="observacionesActaTextarea" className="text-xs font-semibold">OBSERVACIONES:</FormLabel>
                      <FormControl><Textarea id="observacionesActaTextarea" {...field} value={field.value || ''} placeholder="SE ENTREGA EQUIPO DE COMPUTO PARA ANALISTA DE MERCADEO MAGANGUE" disabled={readOnly} className="text-xs min-h-[35px]" 
                        onInput={!readOnly ? (e) => autoGrowTextarea(e.currentTarget as HTMLTextAreaElement) : undefined}
                        ref={(e) => { field.ref(e); if (e && readOnly && field.value) { setTimeout(() => autoGrowTextarea(e), 0);} }}
                      /></FormControl>
                    </FormItem>
                  )} />
                  <div className="md:col-span-1 space-y-1">
                    <FormField control={form.control} name="formateoDiscoTipo" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-semibold">FORMATEO DISCO</FormLabel>
                        <FormControl><Input {...field} value={field.value || ''} placeholder="BAJO NIVEL" disabled={readOnly} className="h-7 text-xs"/></FormControl>
                      </FormItem>
                    )} />
                    <p className="text-xxs text-gray-600">Aplica para todos los equipos retirados según procedimiento de formateo</p>
                  </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2 border p-2 rounded-md">
                <div className="md:col-span-2 border rounded-md">
                  <h3 className="text-center font-semibold bg-gray-200 text-xs py-1 px-2 rounded-t-sm">SOFTWARE INSTALADO</h3>
                  <div className="grid grid-cols-12 gap-1 items-center text-xs font-semibold bg-gray-100 p-1 border-b">
                    <div className="col-span-7 text-center">Software</div>
                    <div className="col-span-4 text-center">Versión</div>
                    <div className="col-span-1">
                      {!readOnly && (
                        <Button type="button" size="icon" variant="ghost" onClick={() => append({ software: '', version: '' })} className="h-5 w-5 ml-auto block">
                          <PlusCircle className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                  </div>
                  <div className="p-1 space-y-1 max-h-48 overflow-y-auto">
                    {fields.map((item, index) => (
                      <div key={item.id} className="grid grid-cols-12 gap-1 items-center">
                        <FormField control={form.control} name={`softwareInstalado.${index}.software`} render={({ field }) => (
                          <FormControl><Input {...field} value={field.value || ''} disabled={readOnly} className="col-span-7 h-6 text-xs"/></FormControl>
                        )} />
                        <FormField control={form.control} name={`softwareInstalado.${index}.version`} render={({ field }) => (
                          <FormControl><Input {...field} value={field.value || ''} disabled={readOnly} className="col-span-4 h-6 text-xs"/></FormControl>
                        )} />
                        {!readOnly && (
                          <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} className="col-span-1 h-6 w-6 text-destructive hover:text-destructive">
                            <Trash className="h-3 w-3" />
                          </Button>
                        )}
                        {readOnly && <div className="col-span-1"></div>}
                      </div>
                    ))}
                    {fields.length === 0 && !readOnly && <p className="text-xs text-muted-foreground text-center py-2">Añadir software</p>}
                    {fields.length === 0 && readOnly && <p className="text-xs text-muted-foreground text-center py-2">No hay software listado</p>}
                  </div>
                </div>
                <div className="md:col-span-1 border p-1 rounded-md text-xs bg-gray-50">
                   <h3 className="text-center font-semibold bg-gray-200 text-xs py-1 px-2 rounded-sm mb-1">Valor Total del equipo</h3>
                   <p className="text-xxs leading-tight">
                      Todos los equipos de cómputo tienen una vida útil de 5 años, por lo anterior se describe la siguiente regla para el descuento al empleado responsable:
                   </p>
                   <ul className="list-disc list-inside text-xxs ml-1 my-0.5 leading-tight">
                      <li>Menos de 1 año de uso: Valor a descontar será 100%</li>
                      <li>Más de un año de uso:</li>
                   </ul>
                   <p className="text-xxs text-center font-medium my-0.5">Valor de tiempo de uso = (Tiempo de uso / Vida útil) x Valor del equipo</p>
                   <p className="text-xxs text-center font-medium">Valor que descontar = Valor del equipo - Valor depreciación</p>
                </div>
              </div>

              <p className="text-xxs border p-2 rounded-md bg-gray-50 leading-tight">
                El equipo de cómputo, accesorios y disco duro externo (en caso que se asigne) relacionado anteriormente se me entrega en condición de trabajo, el mismo estará bajo mi responsabilidad y cuidado. Me comprometo no instalar ningún software que no esté autorizado por la Gerencia de Tecnología de la Información de MUTUAL SER EPS-S.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border p-2 rounded-md">
                <div className="space-y-1">
                  <FormField control={form.control} name="entregadoPorNombre" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-semibold">Entregado por:</FormLabel>
                      <FormControl><Input {...field} value={field.value || ''} placeholder="FABIAN CARBAL GONZALEZ" disabled={readOnly} className="h-7 text-xs"/></FormControl>
                    </FormItem>
                  )} />
                  <Label className="text-xs font-semibold">Firma:</Label>
                  {readOnly && initialData?.entregadoPorFirma ? (
                    <Image src={initialData.entregadoPorFirma} alt="Firma Entregado Por" width={200} height={100} className="object-contain border rounded-md bg-white" unoptimized={true} />
                  ) : !readOnly ? (
                    <div className="space-y-1">
                      <SignatureCanvas 
                        ref={entregadoPorSignatureCanvasRef} 
                        width={280} height={100} 
                        className="rounded-md border-input"
                        initialDataURL={initialData?.entregadoPorFirma}
                        onDrawEnd={handleDrawEnd('entregado')}
                      />
                      {entregadoPorSignaturePreviewUrl && <Image src={entregadoPorSignaturePreviewUrl} alt="Vista previa Firma Entregado" width={150} height={60} className="object-contain border rounded-md bg-white" unoptimized={true} />}
                      <div className="flex gap-1">
                        <Button type="button" variant="outline" size="sm" onClick={handleClearSignature('entregado')} className="h-6 px-1.5 py-0.5 text-xxs"><Trash2 className="mr-1 h-2.5 w-2.5" /> Limpiar</Button>
                        <Button type="button" variant="outline" size="sm" onClick={() => openSignatureAnalysisModal('entregado')} disabled={!entregadoPorSignaturePreviewUrl} className="h-6 px-1.5 py-0.5 text-xxs"><ScanLine className="mr-1 h-2.5 w-2.5" /> Analizar</Button>
                      </div>
                    </div>
                  ) : <p className="text-xs text-muted-foreground p-1">No hay firma.</p>}
                </div>
                <div className="space-y-1">
                  <FormField control={form.control} name="recibidoPorNombre" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-semibold">Recibido a conformidad por:</FormLabel>
                      <FormControl><Input {...field} value={field.value || ''} placeholder="ANA MARCELA CARCAMO ROMERO" disabled={readOnly} className="h-7 text-xs"/></FormControl>
                    </FormItem>
                  )} />
                  <Label className="text-xs font-semibold">Firma:</Label>
                   {readOnly && initialData?.recibidoPorFirma ? (
                    <Image src={initialData.recibidoPorFirma} alt="Firma Recibido Por" width={200} height={100} className="object-contain border rounded-md bg-white" unoptimized={true} />
                  ) : !readOnly ? (
                    <div className="space-y-1">
                      <SignatureCanvas 
                        ref={recibidoPorSignatureCanvasRef} 
                        width={280} height={100} 
                        className="rounded-md border-input"
                        initialDataURL={initialData?.recibidoPorFirma}
                        onDrawEnd={handleDrawEnd('recibido')}
                      />
                      {recibidoPorSignaturePreviewUrl && <Image src={recibidoPorSignaturePreviewUrl} alt="Vista previa Firma Recibido" width={150} height={60} className="object-contain border rounded-md bg-white" unoptimized={true} />}
                      <div className="flex gap-1">
                        <Button type="button" variant="outline" size="sm" onClick={handleClearSignature('recibido')} className="h-6 px-1.5 py-0.5 text-xxs"><Trash2 className="mr-1 h-2.5 w-2.5" /> Limpiar</Button>
                        <Button type="button" variant="outline" size="sm" onClick={() => openSignatureAnalysisModal('recibido')} disabled={!recibidoPorSignaturePreviewUrl} className="h-6 px-1.5 py-0.5 text-xxs"><ScanLine className="mr-1 h-2.5 w-2.5" /> Analizar</Button>
                      </div>
                    </div>
                  ) : <p className="text-xs text-muted-foreground p-1">No hay firma.</p>}
                </div>
              </div>
              
              {!readOnly && onSubmit && (
                <div className="flex justify-center items-center gap-4 mt-4 print-hide">
                  <Button type="button" variant="outline" onClick={() => router.push('/actas-entrega-retiro')}>
                      <Eye className="mr-2 h-4 w-4" /> Ver Actas de Entrega/Retiro
                  </Button>
                  <Button type="submit" disabled={isLoading} className="bg-blue-600 hover:bg-blue-700">
                    {isLoading ? (
                      isEditing ? 'Actualizando...' : 'Guardando...'
                    ) : (
                      <>
                        <Save className="mr-2 h-4 w-4" />
                        {isEditing ? 'Actualizar Acta' : 'Guardar Acta'}
                      </>
                    )}
                  </Button>
                </div>
              )}


              <div className="text-center text-xs text-blue-700 font-semibold mt-3">
                <p>FOR-TIC-07 Versión 02 Aprobado 2019-09-27 | Aprueba: Junta Directiva</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </form>
      {isAnalysisModalOpen && signatureToAnalyzeUri && (
        <SignatureAnalysisModal
          isOpen={isAnalysisModalOpen}
          onClose={() => setIsAnalysisModalOpen(false)}
          signatureDataUri={signatureToAnalyzeUri}
        />
      )}
    </Form>
  );
}
