
"use client";

import React, { useEffect, useState } from 'react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { PrestamoEquipoDataSchema, type PrestamoEquipoData, OtrosDispositivosEnum, EscenarioPrestamoEnum } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, PlusCircle, Save, Trash2, Loader2, Laptop, Monitor, Printer, Scan, Projector, Phone } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { savePrestamoEquipo, getUserProfile } from '@/lib/actions';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const defaultFormValues: Partial<PrestamoEquipoData> = {
  fechaPrestamo: new Date(),
  usuarioSolicitante: '',
  cargo: '',
  usuarioResponsable: '',
  area: '',
  sede: '',
  puesto: '',
  piso: '',
  tel: '',
  casoZonaTic: '',
  observacionesPrestamo: '',
  observacionesDevolucion: '',
  equipos: [],
  otrosDispositivos: {},
  escenarioPrestamo: {},
  datosFuncionario: {
    entrega: { nombre: '' },
    recibe: { nombre: '' },
  },
  status: 'Pendiente',
};

const equipoTipos = [
    { id: "Portátil", label: "Portátil", icon: Laptop },
    { id: "Desktop", label: "Desktop", icon: Monitor },
    { id: "Impresora", label: "Impresora", icon: Printer },
    { id: "Escaner", label: "Escaner", icon: Scan },
    { id: "Video Beam", label: "Video Beam", icon: Projector },
    { id: "Teléfono IP", label: "Teléfono IP", icon: Phone }
] as const;


export default function SolicitudPrestamoPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [isLoading, setIsLoading] = React.useState(false);
  const [isUserLoading, setIsUserLoading] = useState(true);

  const form = useForm<PrestamoEquipoData>({
    resolver: zodResolver(PrestamoEquipoDataSchema),
    defaultValues: {
        ...defaultFormValues,
        equipos: equipoTipos.map(eq => ({ tipo: eq.id, selected: false, cantidad: 1, accesorios: '' })),
    },
  });
  
  const { fields, update } = useFieldArray({
    control: form.control,
    name: "equipos",
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const profile = await getUserProfile(user.uid);
        if (profile) {
          form.setValue('usuarioSolicitante', profile.displayName || user.displayName || '');
          form.setValue('cargo', profile.cargo || '');
          form.setValue('usuarioResponsable', profile.displayName || user.displayName || '');
          form.setValue('area', profile.dependencia || '');
          form.setValue('sede', profile.location || '');
          form.setValue('tel', profile.phoneNumber || '');
        } else {
          form.setValue('usuarioSolicitante', user.displayName || '');
        }
      }
      setIsUserLoading(false);
    });
    return () => unsubscribe();
  }, [form]);

  const onSubmit = async (data: PrestamoEquipoData) => {
    setIsLoading(true);
    
    // Filtrar solo los equipos seleccionados antes de enviar
    const dataToSubmit = {
        ...data,
        equipos: data.equipos.filter(eq => eq.selected),
    };

    if (dataToSubmit.equipos.length === 0) {
        toast({
            title: "Error de validación",
            description: "Debe seleccionar al menos un equipo para solicitar.",
            variant: "destructive",
        });
        setIsLoading(false);
        return;
    }
    
    const result = await savePrestamoEquipo(dataToSubmit);
    setIsLoading(false);

    if (result.id) {
      toast({
        title: "Solicitud Enviada",
        description: `Tu solicitud de préstamo (${result.consecutivoPlaceholder}) ha sido registrada.`,
      });
      router.push('/prestamos/historial');
    } else {
      toast({
        title: "Error al Enviar",
        description: result.error || "No se pudo registrar la solicitud.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="w-full">
      <header
        className="relative w-full h-52 bg-cover bg-center rounded-lg overflow-hidden flex flex-col justify-center items-center text-white mb-8"
        style={{ backgroundImage: "url('https://i.ibb.co/xSCfT7qv/hardware1.png')" }}
        data-ai-hint="laptop loan"
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-black/30 z-0" />
        <div className="relative z-10 text-center">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Solicitud de Préstamo de Equipos</h1>
          <p className="mt-2 text-lg text-white/90">Completa el formulario para solicitar los equipos que necesitas.</p>
        </div>
      </header>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Información del Solicitante</CardTitle>
              <CardDescription>Tus datos se cargan automáticamente desde tu perfil.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {isUserLoading ? (
                Array.from({ length: 9 }).map((_, i) => (
                    <div key={i} className="space-y-2"><div className="h-4 w-20 bg-gray-200 rounded animate-pulse"></div><div className="h-10 w-full bg-gray-200 rounded animate-pulse"></div></div>
                ))
              ) : (
                <>
                  <FormField control={form.control} name="usuarioSolicitante" render={({ field }) => (
                    <FormItem><FormLabel>Usuario Solicitante</FormLabel><FormControl><Input {...field} readOnly className="bg-muted" /></FormControl><FormMessage /></FormItem>
                  )} />
                   <FormField control={form.control} name="cargo" render={({ field }) => (
                    <FormItem><FormLabel>Cargo</FormLabel><FormControl><Input {...field} readOnly className="bg-muted" /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="usuarioResponsable" render={({ field }) => (
                    <FormItem><FormLabel>Usuario Responsable</FormLabel><FormControl><Input {...field} readOnly className="bg-muted" /></FormControl><FormMessage /></FormItem>
                  )} />
                   <FormField control={form.control} name="area" render={({ field }) => (
                    <FormItem><FormLabel>Área</FormLabel><FormControl><Input {...field} readOnly className="bg-muted" /></FormControl><FormMessage /></FormItem>
                  )} />
                   <FormField control={form.control} name="sede" render={({ field }) => (
                    <FormItem><FormLabel>Sede</FormLabel><FormControl><Input {...field} readOnly className="bg-muted" /></FormControl><FormMessage /></FormItem>
                  )} />
                   <FormField control={form.control} name="puesto" render={({ field }) => (
                    <FormItem><FormLabel>Puesto</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                   <FormField control={form.control} name="piso" render={({ field }) => (
                    <FormItem><FormLabel>Piso</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                   <FormField control={form.control} name="tel" render={({ field }) => (
                    <FormItem><FormLabel>Teléfono</FormLabel><FormControl><Input {...field} readOnly className="bg-muted" /></FormControl><FormMessage /></FormItem>
                  )} />
                </>
              )}
            </CardContent>
          </Card>
          
            <Card>
                <CardHeader>
                    <CardTitle>Equipos Solicitados</CardTitle>
                    <CardDescription>Selecciona los equipos que necesitas y especifica la cantidad.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {fields.map((item, index) => {
                            const Icon = equipoTipos.find(eq => eq.id === item.tipo)?.icon || Laptop;
                            return (
                                <div key={item.id} className={cn("border rounded-lg transition-all", form.watch(`equipos.${index}.selected`) ? 'border-primary shadow-lg' : 'border-border')}>
                                    <FormField
                                        control={form.control}
                                        name={`equipos.${index}.selected`}
                                        render={({ field }) => (
                                            <FormItem className="flex flex-row items-center justify-between p-3 cursor-pointer">
                                                <div className="flex items-center gap-2">
                                                    <Icon className="h-5 w-5 text-muted-foreground" />
                                                    <FormLabel className="font-medium cursor-pointer">{item.tipo}</FormLabel>
                                                </div>
                                                <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                                            </FormItem>
                                        )}
                                    />
                                    {form.watch(`equipos.${index}.selected`) && (
                                        <div className="p-3 border-t bg-muted/50 space-y-2">
                                             <FormField
                                                control={form.control}
                                                name={`equipos.${index}.cantidad`}
                                                render={({ field }) => (
                                                    <FormItem className="space-y-1">
                                                        <FormLabel className="text-xs">Cantidad</FormLabel>
                                                        <FormControl><Input type="number" min={1} {...field} className="h-8" /></FormControl>
                                                    </FormItem>
                                                )}
                                            />
                                             <FormField
                                                control={form.control}
                                                name={`equipos.${index}.accesorios`}
                                                render={({ field }) => (
                                                    <FormItem className="space-y-1">
                                                        <FormLabel className="text-xs">Accesorios (Opcional)</FormLabel>
                                                        <FormControl><Input {...field} className="h-8" placeholder="Ej: Cargador, Guaya..." /></FormControl>
                                                    </FormItem>
                                                )}
                                            />
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </CardContent>
            </Card>


           <Card>
            <CardHeader>
              <CardTitle>Detalles del Préstamo</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                 <FormField control={form.control} name="casoZonaTic" render={({ field }) => (
                    <FormItem><FormLabel>Caso Zona Tic</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                <FormField control={form.control} name="fechaPrestamo" render={({ field }) => (
                  <FormItem className="flex flex-col"><FormLabel>Fecha de Préstamo</FormLabel>
                    <Popover><PopoverTrigger asChild><FormControl><Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")}>
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {field.value ? format(new Date(field.value), "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                    </Button></FormControl></PopoverTrigger>
                      <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={field.value ? new Date(field.value) : undefined} onSelect={field.onChange} initialFocus locale={es} /></PopoverContent>
                    </Popover><FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="fechaDevolucion" render={({ field }) => (
                  <FormItem className="flex flex-col"><FormLabel>Fecha de Devolución</FormLabel>
                    <Popover><PopoverTrigger asChild><FormControl><Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")}>
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {field.value ? format(new Date(field.value), "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                    </Button></FormControl></PopoverTrigger>
                      <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={field.value ? new Date(field.value) : undefined} onSelect={field.onChange} initialFocus locale={es} /></PopoverContent>
                    </Popover><FormMessage />
                  </FormItem>
                )} />
              </div>
            </CardContent>
           </Card>
           
           <Card>
             <CardHeader>
                <CardTitle>Otros Dispositivos y Escenario</CardTitle>
             </CardHeader>
             <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <FormLabel>Otros Dispositivos</FormLabel>
                   <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-2 p-4 border rounded-md">
                      {OtrosDispositivosEnum.map((item) => (
                        <FormField key={item} control={form.control} name={`otrosDispositivos.${item}`} render={({ field }) => (
                            <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                                <FormLabel className="font-normal capitalize text-sm">{item.replace(/([A-Z])/g, ' $1').toLowerCase()}</FormLabel>
                            </FormItem>
                        )} />
                      ))}
                   </div>
                   <div className="grid grid-cols-2 gap-4 mt-2">
                       <FormField control={form.control} name="otrosDispositivos.cuales" render={({ field }) => (<FormItem><FormLabel className="text-xs">Cuáles (Otros)</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)} />
                       <FormField control={form.control} name="otrosDispositivos.serial" render={({ field }) => (<FormItem><FormLabel className="text-xs">Serial (Otros)</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)} />
                   </div>
                </div>
                 <div>
                  <FormLabel>Escenario del Préstamo</FormLabel>
                   <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-2 p-4 border rounded-md">
                      {EscenarioPrestamoEnum.map((item) => (
                        <FormField key={item} control={form.control} name={`escenarioPrestamo.${item}`} render={({ field }) => (
                            <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                                <FormLabel className="font-normal capitalize text-sm">{item.replace(/([A-Z])/g, ' $1').toLowerCase()}</FormLabel>
                            </FormItem>
                        )} />
                      ))}
                   </div>
                </div>
             </CardContent>
           </Card>

           <Card>
                <CardHeader><CardTitle>Observaciones</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <FormField control={form.control} name="observacionesPrestamo" render={({ field }) => (
                        <FormItem><FormLabel>Observaciones de Préstamo</FormLabel><FormControl><Textarea {...field} rows={4} placeholder="Describe el motivo del préstamo y cualquier otra observación relevante..." /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="observacionesDevolucion" render={({ field }) => (
                        <FormItem><FormLabel>Observaciones de Devolución</FormLabel><FormControl><Textarea {...field} rows={4} placeholder="Este campo se llena al momento de la devolución..." /></FormControl><FormMessage /></FormItem>
                      )} />
                </CardContent>
           </Card>

          <div className="flex justify-end">
            <Button type="submit" size="lg" disabled={isLoading}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              {isLoading ? 'Enviando Solicitud...' : 'Enviar Solicitud'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
