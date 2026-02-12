
"use client";

import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { useForm, Controller, UseFormReturn, useFieldArray, FormProvider, useFormContext, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ActaDataSchema, type ActaData, hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, sanitizeTaskKey, equipoMarcas } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Eye, Save, Trash2, CalendarIcon, PlusCircle, Loader2, Search, Check, X, Pencil, FileSignature, ArrowRight, ArrowLeft, Settings, Laptop, Monitor, Printer, Scan, Cpu as CpuIcon, ClipboardList, ShieldCheck, HeartPulse, Package, FileText } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from "@/hooks/use-toast";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue, SelectLabel } from "@/components/ui/select";
import { findLatestActaByCedula, findInventarioBySerial, getInventarioEquiposByCedula } from '@/lib/actions/actas';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SignatureField } from './signature-field';
import { MantenimientoPreview } from './acta/mantenimiento-preview';
import { regionalData } from '@/lib/nomenclatura-data';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import { Progress } from './ui/progress';
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from './ui/dialog';
import { ScrollArea } from './ui/scroll-area';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "./ui/alert-dialog";
import { DatePicker } from './ui/date-picker';
import { useInventory } from '@/contexts/inventory-context';
import type { Control } from 'react-hook-form';

interface ActaFormProps {
  initialData?: Partial<ActaData>;
  readOnly?: boolean;
  onSaveDraft?: (data: ActaData, status: 'Borrador') => Promise<void>;
  onFinalize?: (data: ActaData, status: 'Finalizado') => Promise<void>;
  isLoading?: boolean;
  userNameForSignature?: string;
  actaId?: string;
}

type ModelsByBrandByType = Record<string, Record<string, string[]>>;

const tiposEquipoDisponibles = [
    { id: 'CPU', label: 'CPU', icon: CpuIcon },
    { id: 'LAPTOP', label: 'Laptop', icon: Laptop },
    { id: 'MONITOR', label: 'Monitor', icon: Monitor },
    { id: 'IMPRESORA', label: 'Impresora', icon: Printer },
    { id: 'ESCANER', label: 'Escaner', icon: Scan },
];

const TaskGroup = ({ title, tasks, control, readOnly, taskListName }: { title: string; tasks: string[]; control: Control<ActaData>; readOnly?: boolean; taskListName: keyof ActaData }) => (
  <Card>
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      <CardContent className="space-y-4">
          {tasks.map((task) => {
              const taskKey = sanitizeTaskKey(task);
              const fieldName = `${taskListName}.${taskKey}` as any;
              
              return (
                  <div key={taskKey} className="flex items-center justify-between p-3 border rounded-lg">
                      <Label htmlFor={`${fieldName}.aplica`} className="text-sm cursor-pointer flex-1">{task}</Label>
                      <div className="flex gap-4">
                           <FormField
                              control={control}
                              name={`${fieldName}.aplica`}
                              render={({ field }) => (
                                  <FormItem className="flex items-center gap-2 space-y-0">
                                      <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} id={`${fieldName}.aplica`} disabled={readOnly} /></FormControl>
                                      <FormLabel className="text-xs">Aplica</FormLabel>
                                  </FormItem>
                              )}
                          />
                          <FormField
                              control={control}
                              name={`${fieldName}.noAplica`}
                              render={({ field }) => (
                                  <FormItem className="flex items-center gap-2 space-y-0">
                                      <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={readOnly} /></FormControl>
                                      <FormLabel className="text-xs">No Aplica</FormLabel>
                                  </FormItem>
                              )}
                          />
                      </div>
                  </div>
              );
          })}
      </CardContent>
  </Card>
);

const Step1 = ({ isReadOnly }: { isReadOnly?: boolean }) => {
    const { control, setValue, getValues, watch } = useFormContext<ActaData>();
    const { toast } = useToast();
    const [isSearching, setIsSearching] = useState(false);
    const [searchType, setSearchType] = useState<'cedula' | 'serial'>('cedula');
    const [searchTerm, setSearchTerm] = useState('');

    const { fields, append, remove, replace } = useFieldArray({
        control,
        name: "equipos",
    });

    const handleSearch = async () => {
        if (!searchTerm.trim()) {
            toast({ title: 'Error', description: 'Por favor ingresa un término de búsqueda.', variant: 'destructive' });
            return;
        }
        setIsSearching(true);
        let dataToSet: Partial<ActaData> | null = null;
        if (searchType === 'cedula') {
            const acta = await findLatestActaByCedula(searchTerm);
            const equiposInventario = await getInventarioEquiposByCedula(searchTerm);
            if (acta) {
                dataToSet = acta;
                toast({ title: "Datos encontrados", description: `Se cargó la última acta para la cédula ${searchTerm}.` });
            } else if (equiposInventario.length > 0) {
                const eqPrincipal = equiposInventario.find(e => ["PORTATIL", "ESCRITORIO", "TODO EN UNO"].includes(e.tipo || '')) || equiposInventario[0];
                dataToSet = {
                    nombreUsuario: eqPrincipal.usuarioAsignado,
                    cedula: eqPrincipal.cedula,
                    cargo: eqPrincipal.cargo,
                    sede: eqPrincipal.ubicacion,
                    equipos: equiposInventario.map(e => ({ tipo: e.tipo, marca: e.marca, modelo: e.modelo, serial: e.serial, placa: e.placa }))
                };
                toast({ title: "Datos encontrados", description: `Se cargó la información desde el inventario para la cédula ${searchTerm}.` });
            }
        } else { // search by serial
            const acta = await findLatestActaBySerial(searchTerm);
            const equipoInventario = await findInventarioBySerial(searchTerm);
            if (acta) {
                dataToSet = acta;
                toast({ title: "Datos encontrados", description: `Se cargó la última acta para el serial ${searchTerm}.` });
            } else if (equipoInventario) {
                dataToSet = {
                    nombreUsuario: equipoInventario.usuarioAsignado,
                    cedula: equipoInventario.cedula,
                    cargo: equipoInventario.cargo,
                    sede: equipoInventario.ubicacion,
                    equipos: [equipoInventario, ...(equipoInventario.dispositivosAdicionales || [])].map(e => ({ tipo: e.tipo, marca: e.marca, modelo: e.modelo, serial: e.serial, placa: e.placa }))
                };
                toast({ title: "Datos encontrados", description: `Se cargó la información desde el inventario para el serial ${searchTerm}.` });
            }
        }

        if (dataToSet) {
            Object.entries(dataToSet).forEach(([key, value]) => {
                if (key === 'equipos' && Array.isArray(value)) {
                    replace(value);
                } else if (key === 'fechaMantenimiento' && value) {
                    setValue(key as keyof ActaData, new Date(value as string));
                } else {
                    setValue(key as keyof ActaData, value);
                }
            });
        } else {
            toast({ title: "Sin resultados", description: "No se encontró información para la búsqueda.", variant: "default" });
        }
        setIsSearching(false);
    };

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Paso 1: Datos del Usuario y Equipo</CardTitle>
                    <CardDescription>Busca por cédula o serial para precargar datos, o diligencia manualmente.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                     <div className="flex flex-col sm:flex-row gap-2">
                        <Select value={searchType} onValueChange={(v) => setSearchType(v as any)}>
                            <SelectTrigger className="w-full sm:w-[120px]">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="cedula">Cédula</SelectItem>
                                <SelectItem value="serial">Serial</SelectItem>
                            </SelectContent>
                        </Select>
                        <div className="relative flex-grow">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                            <Input
                                placeholder={`Buscar por ${searchType}...`}
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10"
                                onKeyDown={(e) => { if(e.key === 'Enter') { e.preventDefault(); handleSearch(); }}}
                            />
                        </div>
                        <Button type="button" onClick={handleSearch} disabled={isSearching} className="w-full sm:w-auto">
                            {isSearching ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Search className="mr-2 h-4 w-4"/>}
                            Buscar
                        </Button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <FormField control={control} name="nombreUsuario" render={({ field }) => ( <FormItem><FormLabel>Nombre de Usuario</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl><FormMessage /></FormItem> )}/>
                        <FormField control={control} name="cedula" render={({ field }) => ( <FormItem><FormLabel>Cédula</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl><FormMessage /></FormItem> )}/>
                        <FormField control={control} name="cargo" render={({ field }) => ( <FormItem><FormLabel>Cargo</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl><FormMessage /></FormItem> )}/>
                        <FormField control={control} name="sede" render={({ field }) => ( <FormItem><FormLabel>Sede</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl><FormMessage /></FormItem> )}/>
                        <FormField control={control} name="piso" render={({ field }) => ( <FormItem><FormLabel>Piso</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl><FormMessage /></FormItem> )}/>
                        <FormField control={control} name="tel" render={({ field }) => ( <FormItem><FormLabel>Teléfono</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl><FormMessage /></FormItem> )}/>
                    </div>

                    <div>
                        <h4 className="font-semibold mb-2">Equipos y Dispositivos</h4>
                        <div className="space-y-2">
                        {fields.map((field, index) => (
                             <Card key={field.id} className="p-3 bg-muted/50 relative">
                                 {!isReadOnly && <Button type="button" variant="ghost" size="icon" className="absolute top-1 right-1 h-7 w-7 text-destructive" onClick={() => remove(index)}><Trash2 className="h-4 w-4"/></Button>}
                                 <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-2">
                                     <FormField control={control} name={`equipos.${index}.tipo`} render={({ field }) => (<FormItem><FormLabel className="text-xs">Tipo</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl></FormItem>)} />
                                     <FormField control={control} name={`equipos.${index}.marca`} render={({ field }) => (<FormItem><FormLabel className="text-xs">Marca</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl></FormItem>)} />
                                     <FormField control={control} name={`equipos.${index}.modelo`} render={({ field }) => (<FormItem><FormLabel className="text-xs">Modelo</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl></FormItem>)} />
                                     <FormField control={control} name={`equipos.${index}.serial`} render={({ field }) => (<FormItem><FormLabel className="text-xs">Serial</FormLabel><FormControl><Input {...field} disabled={isReadOnly} /></FormControl></FormItem>)} />
                                 </div>
                             </Card>
                         ))}
                         {!isReadOnly && <Button type="button" variant="outline" size="sm" onClick={() => append({ tipo: '', marca: '', modelo: '', serial: '', placa: '' })}><PlusCircle className="h-4 w-4 mr-2"/>Añadir Equipo</Button>}
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

const Step2 = ({ isReadOnly }: { isReadOnly?: boolean }) => {
  const { control } = useFormContext<ActaData>();
  return (
      <div className="space-y-6">
          <Accordion type="multiple" defaultValue={['item-1', 'item-2']} className="w-full space-y-4">
              <AccordionItem value="item-1"><AccordionTrigger>HARDWARE - SOFTWARE</AccordionTrigger><AccordionContent><TaskGroup title="" tasks={hardwareSoftwareTasksList} control={control} taskListName="hardwareSoftwareTasks" readOnly={isReadOnly} /></AccordionContent></AccordionItem>
              <AccordionItem value="item-2"><AccordionTrigger>CONECTIVIDAD - DATACENTER</AccordionTrigger><AccordionContent><TaskGroup title="" tasks={conectividadTasksList} control={control} taskListName="conectividadTasks" readOnly={isReadOnly} /></AccordionContent></AccordionItem>
              <AccordionItem value="item-3"><AccordionTrigger>CAPACITACION Y ORIENTACION</AccordionTrigger><AccordionContent><TaskGroup title="" tasks={capacitacionTasksList} control={control} taskListName="capacitacionTasks" readOnly={isReadOnly} /></AccordionContent></AccordionItem>
              <AccordionItem value="item-4"><AccordionTrigger>EVIDENCIAS</AccordionTrigger><AccordionContent><TaskGroup title="" tasks={evidenciasTasksList} control={control} taskListName="evidenciasTasks" readOnly={isReadOnly} /></AccordionContent></AccordionItem>
          </Accordion>
      </div>
  )
}

const Step3 = ({ isReadOnly }: { isReadOnly?: boolean }) => {
  const { control } = useFormContext<ActaData>();
  return (
      <div className="space-y-6">
          <Card>
              <CardHeader><CardTitle>Observaciones</CardTitle></CardHeader>
              <CardContent>
                  <FormField control={control} name="observaciones" render={({ field }) => ( <FormItem><Textarea {...field} rows={6} disabled={isReadOnly} /></FormItem> )}/>
              </CardContent>
          </Card>
           <Card>
              <CardHeader><CardTitle>Firmas</CardTitle></CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <SignatureField label="Recibí a conformidad" nameFieldName="firmaRecibiNombre" ccFieldName={null} signatureFieldName="firmaRecibiFirma" isReadOnly={isReadOnly} control={control} />
                  <SignatureField label="Entregué a conformidad" nameFieldName="firmaEntregaNombre" ccFieldName={null} signatureFieldName="firmaEntregaFirma" isReadOnly={isReadOnly} control={control} />
              </CardContent>
          </Card>
      </div>
  )
}


export function ActaForm({ initialData, readOnly, onSaveDraft, onFinalize, isLoading = false, userNameForSignature, actaId }: ActaFormProps) {
  const [step, setStep] = useState(0);
  const { toast } = useToast();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  
  const form = useForm<ActaData>({
    resolver: zodResolver(ActaDataSchema),
    defaultValues: {
        ...initialData,
        fechaMantenimiento: initialData?.fechaMantenimiento ? new Date(initialData.fechaMantenimiento as string) : new Date(),
        firmaEntregaNombre: userNameForSignature || initialData?.firmaEntregaNombre || '',
        equipos: initialData?.equipos || [],
    },
    mode: 'onChange'
  });

  useEffect(() => {
    form.reset({
        ...initialData,
        fechaMantenimiento: initialData?.fechaMantenimiento ? new Date(initialData.fechaMantenimiento as string) : new Date(),
        firmaEntregaNombre: userNameForSignature || initialData?.firmaEntregaNombre || '',
        equipos: initialData?.equipos || [],
    });
  }, [initialData, userNameForSignature, form]);
  
  const handleFormSubmit = async (data: ActaData) => {
    if (onFinalize) {
      onFinalize(data, 'Finalizado');
    }
  };

  const handleSaveDraftClick = () => {
    if (onSaveDraft) {
      form.handleSubmit((data) => onSaveDraft(data, 'Borrador'))();
    }
  };

  const nextStep = async () => {
    const fieldsToValidate: (keyof ActaData)[] = [
      ['nombreUsuario', 'cedula', 'cargo', 'sede', 'equipos'],
      ['hardwareSoftwareTasks', 'conectividadTasks', 'capacitacionTasks', 'evidenciasTasks'],
      ['observaciones', 'firmaRecibiFirma']
    ][step];

    const isValid = await form.trigger(fieldsToValidate as any);

    if (isValid) {
      setStep(s => Math.min(s + 1, 2));
    } else {
      toast({
        title: "Campos Incompletos",
        description: "Por favor, completa todos los campos requeridos para continuar.",
        variant: "destructive",
      });
    }
  };

  
  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(handleFormSubmit)}>
        {/* Step indicator */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">{actaId ? `Editando Acta: ${form.getValues('consecutivo')}` : 'Crear Nueva Acta de Mantenimiento'}</h2>
          <span className="text-sm font-semibold">Paso {step + 1} de 3</span>
        </div>
        <Progress value={(step + 1) * 33.33} className="w-full h-2 mb-6" />

        {/* Step Content */}
        <div className="min-h-[500px]">
            {step === 0 && <Step1 isReadOnly={readOnly} />}
            {step === 1 && <Step2 isReadOnly={readOnly} />}
            {step === 2 && <Step3 isReadOnly={readOnly} />}
        </div>
        
        {/* Navigation and Submission Buttons */}
        <div className="flex justify-between mt-8">
            <Button type="button" variant="outline" onClick={() => setStep(s => Math.max(s - 1, 0))} disabled={step === 0}>
                <ArrowLeft className="mr-2 h-4 w-4"/>
                Anterior
            </Button>
            
            <div className="flex gap-2">
                {!readOnly && onSaveDraft && (
                    <Button type="button" variant="secondary" onClick={handleSaveDraftClick} disabled={isLoading}>
                        <Save className="mr-2 h-4 w-4"/> Guardar Borrador
                    </Button>
                )}
                 {step < 2 ? (
                    <Button type="button" onClick={nextStep}>
                        Siguiente <ArrowRight className="ml-2 h-4 w-4"/>
                    </Button>
                ) : (
                    !readOnly && onFinalize && (
                      <AlertDialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
                          <AlertDialogTrigger asChild>
                              <Button type="button" disabled={isLoading}>
                                  <FileSignature className="mr-2 h-4 w-4"/>
                                  Guardar y Finalizar
                              </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                              <AlertDialogHeader>
                                  <AlertDialogTitle>¿Estás seguro de finalizar el acta?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                      Una vez finalizada, el acta no podrá ser editada y se generará un registro permanente.
                                  </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                  <AlertDialogAction onClick={form.handleSubmit(handleFormSubmit)} disabled={isLoading}>
                                      {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                      Confirmar y Finalizar
                                  </AlertDialogAction>
                              </AlertDialogFooter>
                          </AlertDialogContent>
                      </AlertDialog>
                    )
                )}
            </div>
        </div>

      </form>
    </FormProvider>
  );
}
