
"use client";

import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { useForm, useFieldArray, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { RemisionDataSchema, type RemisionData, type InventarioEquipoData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { FileText, MapPin, CalendarIcon, Computer, Receipt, FilePenLine, ListChecks, MessageSquare, PlusCircle, Trash2, UserCheck, Save, Search, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { getUserProfile } from '@/lib/actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { regionalData } from '@/lib/nomenclatura-data';
import { SignatureField } from './signature-field';
import { useInventory } from '@/contexts/inventory-context';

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
  elementos: [],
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
  
  const { products, loading: inventoryLoading } = useInventory();
  const [searchTerm, setSearchTerm] = useState('');

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "elementos",
  });
  
  const filteredProducts = useMemo(() => {
    if (!searchTerm) return [];
    const lowercasedTerm = searchTerm.toLowerCase();
    const currentItemIds = fields.map(field => (field as any).inventarioId);
    return products.filter(p => 
        !currentItemIds.includes(p.id) &&
        (p.serial?.toLowerCase().includes(lowercasedTerm) ||
         p.placa?.toLowerCase().includes(lowercasedTerm) ||
         p.nombreEquipo?.toLowerCase().includes(lowercasedTerm))
    ).slice(0, 5); // Limit results
  }, [searchTerm, products, fields]);

  const handleAddItem = (product: InventarioEquipoData & { id: string }) => {
    append({
        inventarioId: product.id,
        serial: product.serial || product.placa,
        descripcion: product.nombreEquipo || product.nombre,
        cantidad: 1, // Always 1 for unique assets
    });
    setSearchTerm('');
  };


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
              <Accordion type="single" collapsible defaultValue={'item-1'} className="w-full">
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
                      {!readOnly && (
                        <Card>
                          <CardHeader>
                            <CardTitle className="text-base">Buscar y Agregar Activos del Inventario</CardTitle>
                             <div className="relative pt-2">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input 
                                placeholder="Buscar por serial, placa o nombre..." 
                                className="pl-9"
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                />
                            </div>
                          </CardHeader>
                           {searchTerm && (
                            <CardContent>
                                {inventoryLoading ? <Loader2 className="animate-spin" /> :
                                filteredProducts.length > 0 ? (
                                    <ul className="space-y-2 max-h-48 overflow-y-auto">
                                    {filteredProducts.map(p => (
                                        <li key={p.id} className="flex justify-between items-center p-2 border rounded-md">
                                        <div>
                                            <p className="font-semibold">{p.nombreEquipo}</p>
                                            <p className="text-xs text-muted-foreground">S/N: {p.serial} | Placa: {p.placa}</p>
                                        </div>
                                        <Button type="button" size="sm" onClick={() => handleAddItem(p)}>Agregar</Button>
                                        </li>
                                    ))}
                                    </ul>
                                ) : <p className="text-sm text-muted-foreground">No se encontraron activos.</p>
                                }
                            </CardContent>
                            )}
                        </Card>
                      )}
                      
                       <div className="space-y-2">
                            <h4 className="font-semibold">Elementos en esta Remisión: {fields.length}</h4>
                            <div className="table-responsive">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Descripción</TableHead>
                                            <TableHead>Serial/ID</TableHead>
                                            {!readOnly && <TableHead className="w-8"></TableHead>}
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {fields.map((field, index) => {
                                            const item = field as any;
                                            return (
                                                <TableRow key={item.id}>
                                                    <TableCell>{item.descripcion}</TableCell>
                                                    <TableCell>{item.serial}</TableCell>
                                                    {!readOnly && (
                                                        <TableCell>
                                                            <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => remove(index)}>
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </TableCell>
                                                    )}
                                                </TableRow>
                                            )
                                        })}
                                    </TableBody>
                                </Table>
                            </div>
                            {fields.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No hay elementos agregados.</p>}
                        </div>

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
                            nameFieldName="entregaNombre"
                            ccFieldName="entregaCC"
                            signatureFieldName="entregaFirma"
                            isReadOnly={readOnly || !!initialData?.entregaFirma}
                            initialSignature={initialData?.entregaFirma}
                            control={form.control}
                            isRequired
                        />
                        <SignatureField
                            label="RECIBE"
                            nameFieldName="recibeNombre"
                            ccFieldName="recibeCC"
                            signatureFieldName="recibeFirma"
                            isReadOnly={readOnly || !!initialData?.recibeFirma}
                             initialSignature={initialData?.recibeFirma}
                             control={form.control}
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

    