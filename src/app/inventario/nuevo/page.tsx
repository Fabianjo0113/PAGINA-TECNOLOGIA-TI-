
"use client";

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { InventarioEquipoSchema, type InventarioEquipoData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Save, CalendarIcon, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import { saveInventarioEquipo } from '@/app/actions';

export default function NuevoEquipoPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  
  const form = useForm<InventarioEquipoData>({
    resolver: zodResolver(InventarioEquipoSchema),
    defaultValues: {
      nombreEquipo: '',
      numeroSerie: '',
      activoFijo: '',
      modelo: '',
      marca: '',
      tipoEquipo: '',
      estado: '',
      enServicio: false,
      responsable: '',
      cedula: '',
      cargo: '',
      regional: '',
      ubicacion: '',
      precioCompra: 0,
      monitor: { marcaModelo: '', placa: '', serial: '', estado: '' },
      impresora: { marcaModelo: '', placa: '', serial: '', estado: '' },
      escaner: { marcaModelo: '', placa: '', serial: '', estado: '' },
      telefonoIp: { marcaModelo: '', placa: '', serial: '', estado: '' },
      otroDispositivo: { marcaModelo: '', placa: '', serial: '', estado: '' },
    },
  });

  async function onSubmit(data: InventarioEquipoData) {
    setIsLoading(true);
    const result = await saveInventarioEquipo(data);
    setIsLoading(false);

    if (result.id) {
      toast({
        title: "Equipo Guardado",
        description: `El equipo "${data.nombreEquipo}" ha sido guardado en el inventario.`,
      });
      router.push('/inventario');
    } else {
      toast({
        title: "Error al Guardar",
        description: result.error || "No se pudo guardar el equipo.",
        variant: "destructive",
      });
    }
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Agregar Nuevo Equipo al Inventario</h1>
        <Button asChild variant="outline">
          <Link href="/inventario">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Inventario
          </Link>
        </Button>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Información Principal */}
          <Card>
            <CardHeader>
              <CardTitle>Información Principal del Equipo</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <FormField control={form.control} name="nombreEquipo" render={({ field }) => (
                <FormItem><FormLabel>Nombre del Equipo</FormLabel><FormControl><Input placeholder="Ej: PC de escritorio Dell Optiplex" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="activoFijo" render={({ field }) => (
                <FormItem><FormLabel>Activo Fijo</FormLabel><FormControl><Input placeholder="Número de activo fijo" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="numeroSerie" render={({ field }) => (
                <FormItem><FormLabel>Número de Serie</FormLabel><FormControl><Input placeholder="Número de serie del equipo" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="modelo" render={({ field }) => (
                <FormItem><FormLabel>Modelo</FormLabel><FormControl><Input placeholder="Modelo específico del equipo" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="marca" render={({ field }) => (
                <FormItem><FormLabel>Marca</FormLabel><FormControl><Input placeholder="Ej: Dell, HP, Lenovo" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="tipoEquipo" render={({ field }) => (
                <FormItem><FormLabel>Tipo de Equipo</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar tipo" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="computador">Computador</SelectItem>
                      <SelectItem value="portatil">Portátil</SelectItem>
                      <SelectItem value="impresora">Impresora</SelectItem>
                      <SelectItem value="escaner">Escáner</SelectItem>
                      <SelectItem value="monitor">Monitor</SelectItem>
                      <SelectItem value="telefono_ip">Teléfono IP</SelectItem>
                      <SelectItem value="otro">Otro</SelectItem>
                    </SelectContent>
                  </Select><FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="estado" render={({ field }) => (
                <FormItem><FormLabel>Estado</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar estado" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="nuevo">Nuevo</SelectItem>
                      <SelectItem value="bueno">Bueno</SelectItem>
                      <SelectItem value="regular">Regular</SelectItem>
                      <SelectItem value="malo">Malo</SelectItem>
                      <SelectItem value="en_reparacion">En Reparación</SelectItem>
                    </SelectContent>
                  </Select><FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="enServicio" render={({ field }) => (
                <FormItem className="flex items-center space-x-2 pt-6"><FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl><Label>¿Está en servicio?</Label><FormMessage /></FormItem>
              )} />
            </CardContent>
          </Card>

          {/* Información de Asignación */}
          <Card>
            <CardHeader><CardTitle>Información de Asignación</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <FormField control={form.control} name="responsable" render={({ field }) => (
                <FormItem><FormLabel>Responsable</FormLabel><FormControl><Input placeholder="Nombre del responsable" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="cedula" render={({ field }) => (
                <FormItem><FormLabel>Cédula</FormLabel><FormControl><Input placeholder="Cédula del responsable" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="cargo" render={({ field }) => (
                <FormItem><FormLabel>Cargo</FormLabel><FormControl><Input placeholder="Cargo del responsable" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="regional" render={({ field }) => (
                <FormItem><FormLabel>Regional</FormLabel><FormControl><Input placeholder="Ej: Atlántico, Bolívar" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="ubicacion" render={({ field }) => (
                <FormItem><FormLabel>Ubicación</FormLabel><FormControl><Input placeholder="Sede o área específica" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
            </CardContent>
          </Card>

          {/* Información de Compra */}
          <Card>
            <CardHeader><CardTitle>Información de Compra</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <FormField control={form.control} name="precioCompra" render={({ field }) => (
                <FormItem><FormLabel>Precio de Compra</FormLabel><FormControl><Input type="number" placeholder="0.00" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="fechaCompra" render={({ field }) => (
                <FormItem><FormLabel>Fecha de Compra</FormLabel>
                  <Popover><PopoverTrigger asChild><FormControl><Button variant={"outline"} className="w-full justify-start text-left font-normal">{field.value ? format(field.value, "PPP", { locale: es }) : <span>Seleccionar fecha</span>}<CalendarIcon className="ml-auto h-4 w-4" /></Button></FormControl></PopoverTrigger>
                    <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent>
                  </Popover><FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="fechaGarantia" render={({ field }) => (
                <FormItem><FormLabel>Fecha de Garantía</FormLabel>
                   <Popover><PopoverTrigger asChild><FormControl><Button variant={"outline"} className="w-full justify-start text-left font-normal">{field.value ? format(field.value, "PPP", { locale: es }) : <span>Seleccionar fecha</span>}<CalendarIcon className="ml-auto h-4 w-4" /></Button></FormControl></PopoverTrigger>
                    <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent>
                  </Popover><FormMessage />
                </FormItem>
              )} />
            </CardContent>
          </Card>

          {/* Dispositivos Asociados */}
          <Card>
            <CardHeader><CardTitle>Dispositivos Asociados</CardTitle><CardDescription>Información de periféricos vinculados al equipo principal.</CardDescription></CardHeader>
            <CardContent className="space-y-6">
              {[ "monitor", "impresora", "escaner", "telefonoIp", "otroDispositivo"].map(device => (
                 <div className="space-y-4 p-4 border rounded-lg" key={device}>
                   <h3 className="font-semibold capitalize">{device.replace(/([A-Z])/g, ' $1').replace('Ip', ' IP')}</h3>
                   <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                     <FormField control={form.control} name={`${device}.marcaModelo` as any} render={({ field }) => (
                       <FormItem><FormLabel>Marca/Modelo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                     )} />
                      <FormField control={form.control} name={`${device}.placa` as any} render={({ field }) => (
                       <FormItem><FormLabel>Placa</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                     )} />
                     <FormField control={form.control} name={`${device}.serial` as any} render={({ field }) => (
                       <FormItem><FormLabel>Serial</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                     )} />
                     <FormField control={form.control} name={`${device}.estado` as any} render={({ field }) => (
                       <FormItem><FormLabel>Estado</FormLabel>
                         <Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Estado" /></SelectTrigger></FormControl>
                           <SelectContent>
                             <SelectItem value="n/a">N/A</SelectItem><SelectItem value="bueno">Bueno</SelectItem><SelectItem value="regular">Regular</SelectItem><SelectItem value="malo">Malo</SelectItem>
                           </SelectContent>
                         </Select><FormMessage />
                       </FormItem>
                     )} />
                   </div>
                 </div>
              ))}
            </CardContent>
          </Card>
          
          <div className="flex justify-end">
            <Button type="submit" disabled={isLoading}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              {isLoading ? 'Guardando...' : 'Guardar Equipo'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
