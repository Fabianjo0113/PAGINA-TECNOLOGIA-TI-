
"use client";

import React, { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { InventarioEquipoSchema, type InventarioEquipoData, equipoTipos, equipoMarcas, equipoEstados, sistemaOperativoOptions } from '@/lib/schema';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from "@/hooks/use-toast";
import { saveInventarioEquipo, updateInventarioEquipo } from '@/lib/actions';
import { Loader2, Save } from 'lucide-react';
import { regions } from '@/lib/regional-data';
import { DatePicker } from './ui/date-picker';

interface InventarioFormProps {
    initialData?: Partial<InventarioEquipoData> & { id?: string };
    onSuccess: () => void;
}

export function InventarioForm({ initialData, onSuccess }: InventarioFormProps) {
    const { toast } = useToast();
    const [isLoading, setIsLoading] = React.useState(false);
    const [isFechaCompraOpen, setIsFechaCompraOpen] = React.useState(false);
    const [isFechaGarantiaOpen, setIsFechaGarantiaOpen] = React.useState(false);

    const isEditing = !!initialData?.id;

    const form = useForm<InventarioEquipoData>({
        resolver: zodResolver(InventarioEquipoSchema),
        defaultValues: {
            tipo: '',
            marca: '',
            modelo: '',
            serial: '',
            nombreEquipo: '',
            usuarioAsignado: '',
            ubicacion: '',
            regional: '',
            estado: '',
            sistemaOperativo: '',
            ip: '',
            observaciones: '',
            ...initialData,
            fechaCompra: initialData?.fechaCompra ? new Date(initialData.fechaCompra) : undefined,
            fechaGarantia: initialData?.fechaGarantia ? new Date(initialData.fechaGarantia) : undefined,
        },
    });
    
    useEffect(() => {
        form.reset({
            tipo: '',
            marca: '',
            modelo: '',
            serial: '',
            nombreEquipo: '',
            usuarioAsignado: '',
            ubicacion: '',
            regional: '',
            estado: '',
            sistemaOperativo: '',
            ip: '',
            observaciones: '',
            ...initialData,
            fechaCompra: initialData?.fechaCompra ? new Date(initialData.fechaCompra) : undefined,
            fechaGarantia: initialData?.fechaGarantia ? new Date(initialData.fechaGarantia) : undefined,
        });
    }, [initialData, form]);

    const onSubmit = async (data: InventarioEquipoData) => {
        setIsLoading(true);
        
        const result = isEditing 
            ? await updateInventarioEquipo(initialData!.id!, data)
            : await saveInventarioEquipo(data);

        if (result.success || result.id) {
            toast({
                title: `Equipo ${isEditing ? 'Actualizado' : 'Registrado'}`,
                description: `El equipo ha sido ${isEditing ? 'actualizado' : 'registrado'} con éxito.`,
            });
            onSuccess();
        } else {
            toast({
                title: "Error",
                description: result.error || `No se pudo ${isEditing ? 'actualizar' : 'registrar'} el equipo`,
                variant: "destructive",
            });
        }
        setIsLoading(false);
    };
    
    const regionOptions = useMemo(() => regions.filter(r => r.slug !== 'general').map(r => ({ label: r.name, value: r.name })), []);

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <FormField control={form.control} name="tipo" render={({ field }) => (
                        <FormItem><FormLabel>Tipo de Equipo</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{equipoTipos.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>
                    )} />
                     <FormField control={form.control} name="marca" render={({ field }) => (
                        <FormItem><FormLabel>Marca</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{equipoMarcas.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>
                    )} />
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="modelo" render={({ field }) => (
                        <FormItem><FormLabel>Modelo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="serial" render={({ field }) => (
                        <FormItem><FormLabel>Serial</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
                 <FormField control={form.control} name="nombreEquipo" render={({ field }) => (
                    <FormItem><FormLabel>Nombre del Equipo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <FormField control={form.control} name="usuarioAsignado" render={({ field }) => (
                        <FormItem><FormLabel>Usuario Asignado</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                     <FormField control={form.control} name="ubicacion" render={({ field }) => (
                        <FormItem><FormLabel>Ubicación (Sede/Municipio)</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="regional" render={({ field }) => (
                        <FormItem><FormLabel>Regional</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{regionOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="estado" render={({ field }) => (
                        <FormItem><FormLabel>Estado</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{equipoEstados.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>
                    )} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="sistemaOperativo" render={({ field }) => (
                        <FormItem><FormLabel>Sistema Operativo</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{sistemaOperativoOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="ip" render={({ field }) => (
                        <FormItem><FormLabel>Dirección IP</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="fechaCompra" render={({ field }) => (
                        <FormItem><FormLabel>Fecha de Compra</FormLabel>
                            <DatePicker date={field.value || undefined} setDate={field.onChange} isOpen={isFechaCompraOpen} setIsOpen={setIsFechaCompraOpen} />
                        <FormMessage /></FormItem>
                    )} />
                     <FormField control={form.control} name="fechaGarantia" render={({ field }) => (
                        <FormItem><FormLabel>Vencimiento de Garantía</FormLabel>
                             <DatePicker date={field.value || undefined} setDate={field.onChange} isOpen={isFechaGarantiaOpen} setIsOpen={setIsFechaGarantiaOpen} />
                        <FormMessage /></FormItem>
                    )} />
                </div>
                <FormField control={form.control} name="observaciones" render={({ field }) => (
                    <FormItem><FormLabel>Observaciones</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
                )} />

                <div className="flex justify-end pt-4">
                    <Button type="submit" disabled={isLoading}>
                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                        {isEditing ? 'Guardar Cambios' : 'Registrar Equipo'}
                    </Button>
                </div>
            </form>
        </Form>
    );
}
