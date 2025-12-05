"use client";

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { type ViaticoRate } from '@/lib/actions';
import { DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, Save } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { nomenclatureData, regionalData } from '@/lib/nomenclatura-data';

const formSchema = z.object({
  municipio: z.string().min(1, "El nombre del municipio es requerido."),
  section: z.string().min(1, "La sección es requerida."),
  cartagena: z.array(z.coerce.number().optional()).optional(),
  barranquilla: z.array(z.coerce.number().optional()).optional(),
  santamarta: z.array(z.coerce.number().optional()).optional(),
  monteria: z.array(z.coerce.number().optional()).optional(),
  sincelejo: z.array(z.coerce.number().optional()).optional(),
  elcarmendebolivar: z.array(z.coerce.number().optional()).optional(),
  magangue: z.array(z.coerce.number().optional()).optional(),
});

type ViaticoRateFormValues = z.infer<typeof formSchema>;

interface ViaticoRateFormProps {
  rate: (ViaticoRate & { id: string }) | null;
  onSave: (data: ViaticoRate) => Promise<void>;
  onCancel: () => void;
  isSaving: boolean;
}

const cities = ['cartagena', 'barranquilla', 'santamarta', 'monteria', 'sincelejo', 'elcarmendebolivar', 'magangue'] as const;

export function ViaticoRateForm({ rate, onSave, onCancel, isSaving }: ViaticoRateFormProps) {
  const form = useForm<ViaticoRateFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {},
  });
  
  const uniqueSections = [...new Set(regionalData.map(item => item.departamento))];

  useEffect(() => {
    if (rate) {
      const defaultValues: any = {
        municipio: rate.municipio,
        section: rate.section,
      };
      cities.forEach(city => {
        defaultValues[city] = rate[city as keyof ViaticoRate] || [0, 0, 0];
      });
      form.reset(defaultValues);
    } else {
      const defaultValues: any = {
        municipio: '',
        section: '',
      };
      cities.forEach(city => {
        defaultValues[city] = [0, 0, 0];
      });
      form.reset(defaultValues);
    }
  }, [rate, form]);
  
  const onSubmit = (data: ViaticoRateFormValues) => {
    onSave(data as ViaticoRate);
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{rate ? 'Editar Tarifa' : 'Nueva Tarifa'}</DialogTitle>
        <DialogDescription>
          {rate ? `Modifica los detalles para ${rate.municipio}.` : 'Completa los detalles para una nueva tarifa de viático.'}
        </DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 p-6 max-h-[70vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-4">
             <FormField
                control={form.control}
                name="municipio"
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>Municipio</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
            <FormField
                control={form.control}
                name="section"
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>Sección</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl>
                            <SelectContent>{uniqueSections.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                )}
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {cities.map((city) => (
                <div key={city} className="p-4 border rounded-md">
                    <h4 className="font-semibold capitalize mb-2">{city.replace('elcarmendebolivar', 'El Carmen')}</h4>
                    <div className="space-y-2">
                        <FormField
                            control={form.control}
                            name={`${city}.2`}
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs">Transporte</FormLabel>
                                    <FormControl><Input type="number" {...field} value={field.value ?? 0} /></FormControl>
                                </FormItem>
                            )}
                        />
                         <FormField
                            control={form.control}
                            name={`${city}.0`}
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs">Pernoctado</FormLabel>
                                    <FormControl><Input type="number" {...field} value={field.value ?? 0} /></FormControl>
                                </FormItem>
                            )}
                        />
                         <FormField
                            control={form.control}
                            name={`${city}.1`}
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs">Sin Pernotar</FormLabel>
                                    <FormControl><Input type="number" {...field} value={field.value ?? 0} /></FormControl>
                                </FormItem>
                            )}
                        />
                    </div>
                </div>
            ))}
          </div>
        </form>
      </Form>
      <DialogFooter className="p-6 border-t">
        <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
        <Button type="submit" form="viatico-rate-form" onClick={form.handleSubmit(onSubmit)} disabled={isSaving}>
            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Guardar
        </Button>
      </DialogFooter>
    </>
  );
}
