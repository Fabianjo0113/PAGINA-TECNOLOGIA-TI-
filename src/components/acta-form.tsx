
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
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "./ui/alert-dialog";
import { DatePicker } from './ui/date-picker';
import { useInventory } from '@/contexts/inventory-context';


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
  const [isSearching, setIsSearching] = useState(false);
  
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
  
  // Handlers and other logic for the form
  
  return (
    <FormProvider {...form}>
      <form>
        {/* Step indicator */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">{actaId ? `Editando Acta: ${form.getValues('consecutivo')}` : 'Crear Nueva Acta de Mantenimiento'}</h2>
          <span className="text-sm font-semibold">Paso {step + 1} de 3</span>
        </div>
        <Progress value={(step + 1) * 33.33} className="w-full h-2 mb-6" />

        {/* Step Content */}
        <div className="min-h-[500px]">
            {step === 0 && <p>Step 1 Content</p> /* Replace with actual Step1 component */}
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
                    <Button type="button" variant="secondary" onClick={form.handleSubmit((data) => onSaveDraft(data, 'Borrador'))} disabled={isLoading}>
                        <Save className="mr-2 h-4 w-4"/> Guardar Borrador
                    </Button>
                )}
                 {step < 2 ? (
                    <Button type="button" onClick={() => setStep(s => Math.min(s + 1, 2))}>
                        Siguiente <ArrowRight className="ml-2 h-4 w-4"/>
                    </Button>
                ) : (
                    !readOnly && onFinalize && (
                        <Button type="button" onClick={form.handleSubmit((data) => onFinalize(data, 'Finalizado'))} disabled={isLoading}>
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <FileSignature className="mr-2 h-4 w-4"/>}
                            Guardar y Finalizar
                        </Button>
                    )
                )}
            </div>
        </div>

      </form>
    </FormProvider>
  );
}

