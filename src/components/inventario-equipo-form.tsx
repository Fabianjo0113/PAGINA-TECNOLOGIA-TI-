
"use client";

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { InventarioEquipoSchema, type InventarioEquipoData } from '@/lib/schema';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Save, Loader2, CalendarIcon } from 'lucide-react';
import { Textarea } from './ui/textarea';
import { DatePicker } from './ui/date-picker';

interface InventarioEquipoFormProps {
  initialData?: Partial<InventarioEquipoData>;
  onSubmit: (data: InventarioEquipoData) => Promise<void>;
  isLoading?: boolean;
  isEditing?: boolean;
}

export function InventarioEquipoForm({ initialData, onSubmit, isLoading, isEditing = false }: InventarioEquipoFormProps) {
  const form = useForm<InventarioEquipoData>({
    resolver: zodResolver(InventarioEquipoSchema),
    defaultValues: {
      ...initialData,
      fechaCompra: initialData?.fechaCompra ? new Date(initialData.fechaCompra) : undefined,
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
                <CardHeader><CardTitle>Información del Equipo</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                    <FormField control={form.control} name="nombreEquipo" render={({ field }) => (<FormItem><FormLabel>Nombre del Equipo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="serial_no" render={({ field }) => (<FormItem><FormLabel>Número de Serie</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <div className="grid grid-cols-2 gap-4">
                        <FormField control={form.control} name="tipo" render={({ field }) => (<FormItem><FormLabel>Tipo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                        <FormField control={form.control} name="modelo" render={({ field }) => (<FormItem><FormLabel>Modelo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                    </div>
                     <div className="grid grid-cols-2 gap-4">
                        <FormField control={form.control} name="manufacturer" render={({ field }) => (<FormItem><FormLabel>Fabricante</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                        <FormField control={form.control} name="placa" render={({ field }) => (<FormItem><FormLabel>Placa</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                    </div>
                    <FormField control={form.control} name="estado" render={({ field }) => (<FormItem><FormLabel>Estado</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                </CardContent>
            </Card>

            <Card>
                <CardHeader><CardTitle>Información del Responsable</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                    <FormField control={form.control} name="usuario" render={({ field }) => (<FormItem><FormLabel>Usuario Responsable</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="cedula" render={({ field }) => (<FormItem><FormLabel>Cédula</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <div className="grid grid-cols-2 gap-4">
                        <FormField control={form.control} name="regional" render={({ field }) => (<FormItem><FormLabel>Regional</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                        <FormField control={form.control} name="area" render={({ field }) => (<FormItem><FormLabel>Área</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                    </div>
                    <FormField control={form.control} name="localizacion" render={({ field }) => (<FormItem><FormLabel>Localización/Ubicación</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                </CardContent>
            </Card>
        </div>

        <Card>
            <CardHeader><CardTitle>Detalles Adicionales y Dispositivos Asociados</CardTitle></CardHeader>
            <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                     <FormField control={form.control} name="fechaCompra" render={({ field }) => (<FormItem className="flex flex-col"><FormLabel>Fecha de Compra</FormLabel><DatePicker date={field.value ? new Date(field.value) : undefined} setDate={(date) => field.onChange(date?.toISOString())} /><FormMessage /></FormItem>)} />
                     <FormField control={form.control} name="garantia" render={({ field }) => (<FormItem><FormLabel>Garantía</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                     <FormField control={form.control} name="memory" render={({ field }) => (<FormItem><FormLabel>Memoria RAM</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                     <FormField control={form.control} name="processorType" render={({ field }) => (<FormItem><FormLabel>Procesador</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                </div>
                <FormField control={form.control} name="so" render={({ field }) => (<FormItem><FormLabel>Sistema Operativo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                
                <div className="space-y-4 pt-4 border-t">
                    <CardDescription>Dispositivos Asociados (opcional)</CardDescription>
                    {['monitor', 'impresora', 'escaner', 'telefonoIp'].map(device => (
                        <div key={device} className="p-4 border rounded-lg">
                            <h4 className="font-semibold capitalize mb-2">{device.replace(/([A-Z])/g, ' $1')}</h4>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <FormField control={form.control} name={`${device}.modelo` as any} render={({ field }) => (<FormItem><FormLabel>Modelo</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)} />
                                <FormField control={form.control} name={`${device}.serial` as any} render={({ field }) => (<FormItem><FormLabel>Serial</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)} />
                                <FormField control={form.control} name={`${device}.placa` as any} render={({ field }) => (<FormItem><FormLabel>Placa</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)} />
                            </div>
                        </div>
                    ))}
                </div>
                 <div className="space-y-4 pt-4 border-t">
                    <FormField control={form.control} name="observaciones" render={({ field }) => (<FormItem><FormLabel>Observaciones</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="notas" render={({ field }) => (<FormItem><FormLabel>Notas</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>)} />
                </div>
            </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={isLoading} size="lg">
            <Save className="mr-2 h-4 w-4" />
            {isLoading ? 'Guardando...' : (isEditing ? 'Guardar Cambios' : 'Añadir Equipo')}
          </Button>
        </div>
      </form>
    </Form>
  );
}

