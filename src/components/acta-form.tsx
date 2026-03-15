

"use client";

import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { useForm, Controller, UseFormReturn, useFieldArray, FormProvider, useFormContext, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ActaDataSchema, type ActaData, hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, sanitizeTaskKey, equipoMarcas, equipoTipos, ComponentesEnum } from '@/lib/schema';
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
import { findLatestActaByCedula } from '@/lib/actions/actas';
import { findInventarioByIdentifier, getInventarioEquiposByCedula } from '@/lib/actions/inventory';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SignatureField } from './signature-field';
import { MantenimientoPreview } from './acta/mantenimiento-preview';
import { regionalData } from '@/lib/nomenclatura-data';
import { Progress } from './ui/progress';
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from './ui/dialog';
import { ScrollArea } from './ui/scroll-area';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter as ShadcnAlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "./ui/alert-dialog";
import { DatePicker } from './ui/date-picker';
import { useInventory } from '@/contexts/inventory-context';
import type { Control } from 'react-hook-form';
import StepsTop from '@/components/ui/StepsTop';
import type { InventarioEquipoData } from '@/lib/schema';

interface ActaFormProps {
  initialData?: Partial<ActaData>;
  readOnly?: boolean;
  onSaveDraft?: (data: ActaData, status: 'Borrador') => Promise<void>;
  onFinalize?: (data: ActaData, status: 'Finalizado') => Promise<void>;
  isLoading?: boolean;
  userNameForSignature?: string;
  actaId?: string;
}

const ActaFormSchemaWithRefine = ActaDataSchema.refine(data => {
    if (data.status === 'Finalizado') {
        return !!data.firmaRecibiFirma && data.firmaRecibiFirma.length > 0;
    }
    return true;
}, {
    message: "La firma de quien recibe es requerida para finalizar.",
    path: ["firmaRecibiFirma"],
}).refine(data => {
    if (data.status === 'Finalizado') {
        return !!data.firmaEntregaFirma && data.firmaEntregaFirma.length > 0;
    }
    return true;
}, {
    message: "La firma de quien entrega es requerida para finalizar.",
    path: ["firmaEntregaFirma"],
});


type ModelsByBrandByType = Record<string, Record<string, string[]>>;

const TaskGroup = ({ title, tasks, control, readOnly, taskListName }: { title: string; tasks: string[]; control: Control<ActaData>; readOnly?: boolean; taskListName: keyof ActaData }) => (
  <Card>
      {title && <CardHeader><CardTitle>{title}</CardTitle></CardHeader>}
      <CardContent className={cn("space-y-4", !title && "pt-6")}>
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
    const { control, setValue, getValues, watch, reset } = useFormContext<ActaData>();
    const { toast } = useToast();
    const [isSearching, setIsSearching] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

     const { fields, append, remove } = useFieldArray({
        control,
        name: "equipos",
    });
    
    const normalizeDeviceType = (type?: string): string => {
        if (!type) return '';
        const upperType = type.trim().toUpperCase();
        if (upperType === 'PORTATIL' || upperType === 'PORTÁTIL') return 'LAPTOP';
        const match = equipoTipos.find(t => t.toUpperCase() === upperType);
        return match || 'OTRO';
    };

    const handleSearch = async () => {
        const trimmedSearchTerm = searchTerm.trim();
        if (!trimmedSearchTerm) {
            toast({ title: 'Término de búsqueda vacío', description: 'Por favor ingresa una cédula, serial o placa.', variant: 'destructive' });
            return;
        }
        setIsSearching(true);
        toast({title: "Buscando...", description: "Consultando inventario y actas anteriores."});

        let dataToSet: Partial<ActaData> | null = null;
        
        const equipoPorIdentificador = await findInventarioByIdentifier(trimmedSearchTerm);
        
        // Scenario 1: Search by serial/placa and found a single equipment.
        if (equipoPorIdentificador) {
            const equipo = equipoPorIdentificador;
            const dispositivos = (equipo.dispositivosAdicionales || []).map(d => ({
                ...d,
                tipo: normalizeDeviceType(d.tipo)
            }));
            dataToSet = {
                nombreUsuario: equipo.usuarioAsignado,
                cedula: equipo.cedula,
                cargo: equipo.cargo,
                sede: equipo.ubicacion,
                equipos: [{
                    tipo: normalizeDeviceType(equipo.tipo),
                    marca: equipo.marca || '',
                    modelo: equipo.modelo || '',
                    serial: equipo.serial || '',
                    placa: equipo.placa || '',
                }, ...dispositivos]
            };
            toast({ title: "Equipo Encontrado", description: `Se cargó la información del equipo y sus periféricos.` });

        } else {
            // Scenario 2: Search by cedula (or serial didn't match, so we assume it's a cedula)
            const equiposInventario = await getInventarioEquiposByCedula(trimmedSearchTerm);
            if (equiposInventario.length > 0) {
                const eqPrincipal = equiposInventario.find(e => ["PORTATIL", "ESCRITORIO", "TODO EN UNO"].includes(e.tipo?.toUpperCase() || '')) || equiposInventario[0];
                dataToSet = {
                   nombreUsuario: eqPrincipal.usuarioAsignado,
                   cedula: eqPrincipal.cedula,
                   cargo: eqPrincipal.cargo,
                   sede: eqPrincipal.ubicacion,
                   equipos: equiposInventario.map(e => ({ 
                       tipo: normalizeDeviceType(e.tipo),
                       marca: e.marca, 
                       modelo: e.modelo, 
                       serial: e.serial, 
                       placa: e.placa 
                    }))
               };
               toast({ title: "Datos de Usuario Encontrados", description: `Se encontraron ${equiposInventario.length} equipos para el usuario.` });
            } else {
                // Scenario 3: Fallback to previous acta
                const actaAnterior = await findLatestActaByCedula(trimmedSearchTerm);
                if (actaAnterior) {
                    dataToSet = {
                        ...actaAnterior,
                        equipos: (actaAnterior.equipos || []).map(e => ({
                            ...e,
                            tipo: normalizeDeviceType(e.tipo)
                        }))
                    };
                    toast({ title: "Datos de Acta Anterior Cargados", description: `Se cargó la última acta para la cédula ${trimmedSearchTerm}.` });
                }
            }
        }
        
        if (dataToSet) {
            reset({
              ...getValues(),
              ...dataToSet,
              fechaMantenimiento: getValues('fechaMantenimiento') || new Date(),
              status: 'Borrador'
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
                    <CardTitle>Paso 1: Identificación</CardTitle>
                    <CardDescription>Busca por cédula, serial o placa para autocompletar la información, o diligencia manualmente.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col sm:flex-row gap-2 items-end">
                        <div className="flex-grow w-full sm:w-auto">
                            <Label>Buscar por Cédula, Serial o Placa</Label>
                            <Input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} onKeyDown={(e) => {if(e.key === 'Enter') {e.preventDefault(); handleSearch()}}} placeholder="Cédula, serial o placa..." />
                        </div>
                        <Button type="button" className="w-full sm:w-auto" onClick={handleSearch} disabled={isSearching}>
                            {isSearching ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Search className="mr-2 h-4 w-4"/>}
                            Buscar
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Información del Usuario</CardTitle>
                </CardHeader>
                <CardContent>
                     <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <FormField control={control} name="nombreUsuario" render={({ field }) => (<FormItem className="md:col-span-3"><FormLabel>Nombre de Usuario</FormLabel><FormControl><Input {...field} value={field.value || ''} /></FormControl><FormMessage/></FormItem>)}/>
                        <FormField control={control} name="cedula" render={({ field }) => (<FormItem className="md:col-span-1"><FormLabel>Cédula</FormLabel><FormControl><Input {...field} value={field.value || ''} /></FormControl><FormMessage/></FormItem>)}/>
                        
                        <FormField control={control} name="cargo" render={({ field }) => (<FormItem className="md:col-span-2"><FormLabel>Cargo</FormLabel><FormControl><Input {...field} value={field.value || ''} /></FormControl><FormMessage/></FormItem>)}/>
                        <FormField control={control} name="nivel" render={({ field }) => (<FormItem className="md:col-span-2"><FormLabel>Nivel</FormLabel><FormControl><Input {...field} value={field.value || ''} /></FormControl><FormMessage/></FormItem>)}/>

                        <FormField control={control} name="sede" render={({ field }) => (<FormItem className="md:col-span-2"><FormLabel>Sede</FormLabel><FormControl><Input {...field} value={field.value || ''} /></FormControl><FormMessage/></FormItem>)}/>
                        <FormField control={control} name="piso" render={({ field }) => (<FormItem className="md:col-span-1"><FormLabel>Piso</FormLabel><FormControl><Input {...field} value={field.value || ''} /></FormControl><FormMessage/></FormItem>)}/>
                        <FormField control={control} name="tel" render={({ field }) => (<FormItem className="md:col-span-1"><FormLabel>Teléfono</FormLabel><FormControl><Input {...field} value={field.value || ''} /></FormControl><FormMessage/></FormItem>)}/>
                    </div>
                </CardContent>
            </Card>
            
            <Card>
                <CardHeader>
                    <CardTitle>Equipos Asociados</CardTitle>
                    <CardDescription>Estos son los equipos vinculados al usuario o búsqueda. Puedes editarlos o añadir más.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {fields.length > 0 ? fields.map((field, index) => (
                        <div key={field.id} className="p-4 border rounded-lg bg-muted/50 space-y-3 relative">
                            <div className="flex justify-between items-center">
                                <h4 className="font-semibold text-sm">Equipo #{index + 1}</h4>
                                <Button type="button" variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => remove(index)}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                                 <FormField control={control} name={`equipos.${index}.tipo`} render={({ field: formField }) => (
                                    <FormItem className="md:col-span-2">
                                        <FormLabel className="text-xs">Tipo</FormLabel>
                                        <Select onValueChange={formField.onChange} value={formField.value || ''}>
                                            <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..."/></SelectTrigger></FormControl>
                                            <SelectContent>{equipoTipos.map(tipo => <SelectItem key={tipo} value={tipo}>{tipo}</SelectItem>)}</SelectContent>
                                        </Select>
                                    </FormItem>
                                )} />
                                <FormField control={control} name={`equipos.${index}.marca`} render={({ field: formField }) => (
                                    <FormItem className="md:col-span-2">
                                        <FormLabel className="text-xs">Marca</FormLabel>
                                         <Select onValueChange={formField.onChange} value={formField.value || ''}>
                                            <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..."/></SelectTrigger></FormControl>
                                            <SelectContent>{equipoMarcas.map(marca => <SelectItem key={marca} value={marca}>{marca}</SelectItem>)}</SelectContent>
                                        </Select>
                                    </FormItem>
                                )} />
                                <FormField control={control} name={`equipos.${index}.modelo`} render={({ field: formField }) => (<FormItem className="md:col-span-3"><FormLabel className="text-xs">Modelo</FormLabel><FormControl><Input {...formField} value={formField.value || ''} /></FormControl></FormItem>)} />
                                <FormField control={control} name={`equipos.${index}.serial`} render={({ field: formField }) => (<FormItem className="md:col-span-3"><FormLabel className="text-xs">Serial</FormLabel><FormControl><Input {...formField} value={formField.value || ''} /></FormControl></FormItem>)} />
                                <FormField control={control} name={`equipos.${index}.placa`} render={({ field: formField }) => (<FormItem className="md:col-span-2"><FormLabel className="text-xs">Placa</FormLabel><FormControl><Input {...formField} value={formField.value || ''} /></FormControl></FormItem>)} />
                            </div>
                        </div>
                    )) : <p className="text-sm text-muted-foreground text-center py-4">No hay equipos cargados.</p>}
                    <Button type="button" variant="outline" onClick={() => append({ tipo: '', marca: '', modelo: '', serial: '', placa: '' })}>
                        <PlusCircle className="mr-2 h-4 w-4" /> Añadir Equipo Manualmente
                    </Button>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Componentes</CardTitle>
                    <CardDescription>Selecciona los componentes que se incluyen o revisan con el equipo.</CardDescription>
                </CardHeader>
                <CardContent>
                     <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                        {ComponentesEnum.map((componente) => (
                            <FormField
                                key={componente}
                                control={control}
                                name={`componentes.${componente}`}
                                render={({ field }) => (
                                    <FormItem className="flex flex-row items-center space-x-2 space-y-0 rounded-lg border bg-muted/30 p-3">
                                        <FormControl>
                                            <Checkbox
                                                checked={field.value}
                                                onCheckedChange={field.onChange}
                                                disabled={isReadOnly}
                                            />
                                        </FormControl>
                                        <FormLabel className="text-sm font-normal cursor-pointer">
                                            {componente}
                                        </FormLabel>
                                    </FormItem>
                                )}
                            />
                        ))}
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
      <Tabs defaultValue="hardware" className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 h-auto">
          <TabsTrigger value="hardware">Hardware/Software</TabsTrigger>
          <TabsTrigger value="conectividad">Conectividad</TabsTrigger>
          <TabsTrigger value="capacitacion">Capacitación</TabsTrigger>
          <TabsTrigger value="evidencias">Evidencias</TabsTrigger>
        </TabsList>
        <TabsContent value="hardware" className="mt-4">
          <TaskGroup title="" tasks={hardwareSoftwareTasksList} control={control} taskListName="hardwareSoftwareTasks" readOnly={isReadOnly} />
        </TabsContent>
        <TabsContent value="conectividad" className="mt-4">
          <TaskGroup title="" tasks={conectividadTasksList} control={control} taskListName="conectividadTasks" readOnly={isReadOnly} />
        </TabsContent>
        <TabsContent value="capacitacion" className="mt-4">
          <TaskGroup title="" tasks={capacitacionTasksList} control={control} taskListName="capacitacionTasks" readOnly={isReadOnly} />
        </TabsContent>
        <TabsContent value="evidencias" className="mt-4">
          <TaskGroup title="" tasks={evidenciasTasksList} control={control} taskListName="evidenciasTasks" readOnly={isReadOnly} />
        </TabsContent>
      </Tabs>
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
                  <FormField control={control} name="observaciones" render={({ field }) => ( <FormItem><Textarea {...field} rows={6} disabled={isReadOnly} value={field.value || ''} /></FormItem> )}/>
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
    resolver: zodResolver(ActaFormSchemaWithRefine),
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
    const fieldsToValidate: (keyof ActaData)[][] = [
      ['nombreUsuario', 'cedula', 'cargo', 'sede'],
      ['hardwareSoftwareTasks', 'conectividadTasks', 'capacitacionTasks', 'evidenciasTasks'],
      ['observaciones', 'firmaRecibiFirma']
    ];

    const isValid = await form.trigger(fieldsToValidate[step] as any);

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
  
  const handleStepClick = (newStep: number) => {
    if (newStep < step) {
        setStep(newStep - 1);
    }
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(handleFormSubmit)}>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">{actaId ? `Editando Acta: ${form.getValues('consecutivo')}` : 'Crear Nueva Acta de Mantenimiento'}</h2>
        </div>
        <StepsTop paso={step + 1} setPaso={handleStepClick} />

        <div className="min-h-[500px] mt-6">
            {step === 0 && <Step1 isReadOnly={readOnly} />}
            {step === 1 && <Step2 isReadOnly={readOnly} />}
            {step === 2 && <Step3 isReadOnly={readOnly} />}
        </div>
        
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
