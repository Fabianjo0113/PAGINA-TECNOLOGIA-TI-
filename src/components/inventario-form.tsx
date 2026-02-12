
"use client";

import React, { useState } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { InventarioEquipoSchema, type InventarioEquipoData, equipoMarcas, equipoTipos, equipoEstados, sistemaOperativoOptions, processorOptions, memoryOptions } from '@/lib/schema';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Save, Loader2 } from 'lucide-react';
import { DialogFooter } from './ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { DatePicker } from './ui/date-picker';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select';
import { saveInventarioEquipo } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { useInventory } from '@/contexts/inventory-context';

interface InventarioFormProps {
    initialData?: Partial<InventarioEquipoData>;
    onSuccess: () => void;
    onCancel: () => void;
    userId?: string;
}

export function InventarioForm({ initialData, onSuccess, onCancel, userId }: InventarioFormProps) {
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();
    const { refreshProducts } = useInventory();
    
    const form = useForm<InventarioEquipoData>({
      resolver: zodResolver(InventarioEquipoSchema),
      defaultValues: {
        ...initialData,
        fechaCompra: initialData?.fechaCompra ? new Date(initialData.fechaCompra) : undefined,
        fechaGarantia: initialData?.fechaGarantia ? new Date(initialData.fechaGarantia) : undefined,
      },
    });
    
    const { control, handleSubmit } = form;
    
    const handleSave = async (data: InventarioEquipoData) => {
        setIsSaving(true);
        const { id, ...saveData } = data;
        
        // This is a simplified call, assuming your action handles create/update based on ID presence
        // You might need a specific `updateInventarioEquipo` action.
        const result = await saveInventarioEquipo(saveData, userId);
        
        if (result.success) {
            toast({ title: "Guardado!", description: "El equipo ha sido registrado/actualizado exitosamente." });
            await refreshProducts();
            onSuccess();
        } else {
            toast({ title: "Error", description: result.error, variant: "destructive" });
        }
        setIsSaving(false);
    };

    return (
        <FormProvider {...form}>
            <form onSubmit={handleSubmit(handleSave)} id="inventario-form" className="space-y-4">
                <Tabs defaultValue="general" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="general">Información General</TabsTrigger>
                        <TabsTrigger value="tecnica">Información Técnica</TabsTrigger>
                    </TabsList>
                    <TabsContent value="general" className="space-y-4 pt-4">
                        <Card>
                            <CardHeader><CardTitle>Información Básica</CardTitle></CardHeader>
                            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormField name="nombreEquipo" control={control} render={({ field }) => (<FormItem><FormLabel>Nombre del Equipo</FormLabel><FormControl><Input {...field}/></FormControl><FormMessage /></FormItem>)} />
                                <FormField name="tipo" control={control} render={({ field }) => (<FormItem><FormLabel>Tipo de Equipo</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent>{equipoTipos.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} />
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader><CardTitle>Identificación del Activo</CardTitle></CardHeader>
                            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormField name="marca" control={control} render={({ field }) => (<FormItem><FormLabel>Marca</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar Marca..." /></SelectTrigger></FormControl><SelectContent>{equipoMarcas.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} />
                                <FormField name="modelo" control={control} render={({ field }) => (<FormItem><FormLabel>Modelo</FormLabel><FormControl><Input {...field}/></FormControl><FormMessage /></FormItem>)} />
                                <FormField name="serial" control={control} render={({ field }) => (<FormItem><FormLabel>Serial</FormLabel><FormControl><Input {...field}/></FormControl><FormMessage /></FormItem>)} />
                                <FormField name="placa" control={control} render={({ field }) => (<FormItem><FormLabel>Placa de Inventario</FormLabel><FormControl><Input {...field}/></FormControl><FormMessage /></FormItem>)} />
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader><CardTitle>Datos del Móvil Asignado (Opcional)</CardHeader>
                            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <FormField control={form.control} name="imei" render={({ field }) => (<FormItem><FormLabel>IMEI</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                                <FormField control={form.control} name="pin" render={({ field }) => (<FormItem><FormLabel>PIN</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                                <FormField control={form.control} name="correo_asociado" render={({ field }) => (<FormItem><FormLabel>Correo Asociado</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>)} />
                            </CardContent>
                        </Card>
                    </TabsContent>
                    <TabsContent value="tecnica" className="space-y-4 pt-4">
                         <Card>
                            <CardHeader><CardTitle>Especificaciones Técnicas</CardTitle></CardHeader>
                            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
                               <FormField control={control} name="processorType" render={({ field }) => (<FormItem><FormLabel>Procesador</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{processorOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} />
                               <FormField control={control} name="memoria" render={({ field }) => (<FormItem><FormLabel>Memoria RAM</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{memoryOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} />
                               <FormField control={control} name="discoDuro" render={({ field }) => (<FormItem><FormLabel>Disco Duro</FormLabel><FormControl><Input {...field}/></FormControl><FormMessage /></FormItem>)} />
                               <FormField control={control} name="sistemaOperativo" render={({ field }) => (<FormItem><FormLabel>Sistema Operativo</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{sistemaOperativoOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} />
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader><CardTitle>Información de Adquisición</CardTitle></CardHeader>
                            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                               <FormField control={control} name="fechaCompra" render={({ field }) => (<FormItem><FormLabel>Fecha de Compra</FormLabel><DatePicker date={field.value || undefined} setDate={field.onChange} /></FormItem>)} />
                               <FormField control={control} name="fechaGarantia" render={({ field }) => (<FormItem><FormLabel>Vencimiento Garantía</FormLabel><DatePicker date={field.value || undefined} setDate={field.onChange} /></FormItem>)} />
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
                <DialogFooter className="pt-4">
                    <Button type="button" variant="outline" onClick={onCancel} disabled={isSaving}>Cancelar</Button>
                    <Button type="submit" disabled={isSaving}>
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Save className="mr-2 h-4 w-4"/>}
                        Guardar Equipo
                    </Button>
                </DialogFooter>
            </form>
        </FormProvider>
    );
}

