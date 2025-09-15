
"use client";

import React, { useEffect, useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { PrestamoEquipoDataSchema, type PrestamoEquipoData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, PlusCircle, Save, Trash2, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { savePrestamoEquipo, getUserProfile } from '@/app/actions';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';

const defaultFormValues: Partial<PrestamoEquipoData> = {
  fechaSolicitud: new Date(),
  solicitanteNombre: '',
  solicitanteCedula: '',
  solicitanteCargo: '',
  fechaInicio: undefined,
  fechaFin: undefined,
  justificacion: '',
  equipos: [{ tipo: '', cantidad: 1, accesorios: '' }],
  status: 'Pendiente',
};

export default function SolicitudPrestamoPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [isLoading, setIsLoading] = React.useState(false);
  const [isUserLoading, setIsUserLoading] = useState(true);

  const form = useForm<PrestamoEquipoData>({
    resolver: zodResolver(PrestamoEquipoDataSchema),
    defaultValues: defaultFormValues,
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "equipos",
  });
  
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const profile = await getUserProfile(user.uid);
        if (profile) {
          form.setValue('solicitanteNombre', profile.displayName || user.displayName || '');
          form.setValue('solicitanteCedula', profile.documentoIdentidad || '');
          form.setValue('solicitanteCargo', profile.cargo || '');
        } else {
          form.setValue('solicitanteNombre', user.displayName || '');
        }
      }
      setIsUserLoading(false);
    });
    return () => unsubscribe();
  }, [form]);

  const onSubmit = async (data: PrestamoEquipoData) => {
    setIsLoading(true);
    const result = await savePrestamoEquipo(data);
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
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {isUserLoading ? (
                <>
                    <div className="space-y-2"><div className="h-4 w-20 bg-gray-200 rounded animate-pulse"></div><div className="h-10 w-full bg-gray-200 rounded animate-pulse"></div></div>
                    <div className="space-y-2"><div className="h-4 w-20 bg-gray-200 rounded animate-pulse"></div><div className="h-10 w-full bg-gray-200 rounded animate-pulse"></div></div>
                    <div className="space-y-2"><div className="h-4 w-20 bg-gray-200 rounded animate-pulse"></div><div className="h-10 w-full bg-gray-200 rounded animate-pulse"></div></div>
                </>
              ) : (
                <>
                  <FormField control={form.control} name="solicitanteNombre" render={({ field }) => (
                    <FormItem><FormLabel>Nombre Completo</FormLabel><FormControl><Input {...field} readOnly className="bg-muted" /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="solicitanteCedula" render={({ field }) => (
                    <FormItem><FormLabel>Cédula</FormLabel><FormControl><Input {...field} readOnly className="bg-muted" /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="solicitanteCargo" render={({ field }) => (
                    <FormItem><FormLabel>Cargo</FormLabel><FormControl><Input {...field} readOnly className="bg-muted" /></FormControl><FormMessage /></FormItem>
                  )} />
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Detalles del Préstamo</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField control={form.control} name="fechaInicio" render={({ field }) => (
                  <FormItem className="flex flex-col"><FormLabel>Fecha de Inicio</FormLabel>
                    <Popover><PopoverTrigger asChild><FormControl><Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")}>
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {field.value ? format(new Date(field.value), "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                    </Button></FormControl></PopoverTrigger>
                      <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={field.value ? new Date(field.value) : undefined} onSelect={field.onChange} initialFocus locale={es} /></PopoverContent>
                    </Popover><FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="fechaFin" render={({ field }) => (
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
              <FormField control={form.control} name="justificacion" render={({ field }) => (
                <FormItem><FormLabel>Justificación de la Solicitud</FormLabel><FormControl><Textarea {...field} rows={4} placeholder="Describe el motivo del préstamo..." /></FormControl><FormMessage /></FormItem>
              )} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Equipos Solicitados</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {fields.map((field, index) => (
                <div key={field.id} className="flex flex-col md:flex-row gap-4 p-4 border rounded-md relative">
                  <FormField control={form.control} name={`equipos.${index}.tipo`} render={({ field }) => (
                    <FormItem className="flex-1"><FormLabel>Tipo de Equipo</FormLabel><FormControl><Input {...field} placeholder="Ej: Laptop, Proyector..." /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name={`equipos.${index}.cantidad`} render={({ field }) => (
                    <FormItem className="w-full md:w-24"><FormLabel>Cantidad</FormLabel><FormControl><Input type="number" {...field} onChange={e => field.onChange(parseInt(e.target.value, 10))} min="1" /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name={`equipos.${index}.accesorios`} render={({ field }) => (
                    <FormItem className="flex-1"><FormLabel>Accesorios Requeridos</FormLabel><FormControl><Input {...field} placeholder="Ej: Mouse, Adaptador HDMI..." /></FormControl><FormMessage /></FormItem>
                  )} />
                  <Button type="button" variant="ghost" size="icon" className="absolute top-2 right-2 h-7 w-7 text-destructive" onClick={() => remove(index)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button type="button" variant="outline" onClick={() => append({ tipo: '', cantidad: 1, accesorios: '' })}>
                <PlusCircle className="mr-2 h-4 w-4" /> Agregar Equipo
              </Button>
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
