
"use client";

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Trash2, PlusCircle, Copy, Printer, Save, Loader2 } from "lucide-react";
import { useToast } from '@/hooks/use-toast';
import { numberToWords, formatCurrency } from '@/lib/utils';
import { PageHeader } from '@/components/page-header';
import { useAuth } from '@/hooks/use-auth';
import { AppShell } from '@/components/app-shell';
import { useForm, useFieldArray, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ReembolsoGastoSchema, type ReembolsoGastoData, type GastoItem } from '@/lib/schema';
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { DatePicker } from '@/components/ui/date-picker';
import { saveReembolsoGasto } from '@/lib/actions/reembolso';
import { useRouter } from 'next/navigation';

function CurrencyInput({ value, onChange }: { value: number; onChange: (value: number) => void; }) {
    const [displayValue, setDisplayValue] = useState(formatCurrency(value));

    useEffect(() => {
        setDisplayValue(formatCurrency(value));
    }, [value]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const rawValue = e.target.value.replace(/[^0-9]/g, '');
        const numericValue = parseInt(rawValue, 10) || 0;
        setDisplayValue(new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(numericValue));
        onChange(numericValue);
    };

    return <Input type="text" value={displayValue} onChange={handleChange} className="h-8 text-right" />;
}

function ReembolsoGastosPageComponent() {
  const { toast } = useToast();
  const { userProfile } = useAuth();
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  
  const form = useForm<ReembolsoGastoData>({
    resolver: zodResolver(ReembolsoGastoSchema),
    defaultValues: {
        fecha: new Date(),
        ciudad: '',
        responsable: '',
        doc: '',
        items: [{ beneficiario: '', nit: '', concepto: '', valor: 0 }],
        gastosBancarios: 0,
        valorEnLetras: '',
        aprobadoPor: '',
        estado: 'Pendiente',
    }
  });

  const { control, watch, setValue, handleSubmit } = form;
  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  });
  
  const items = watch("items");
  const gastosBancarios = watch("gastosBancarios");
  const subTotal = useMemo(() => items.reduce((acc, curr) => acc + (Number(curr.valor) || 0), 0), [items]);
  const totalPagar = useMemo(() => subTotal + (Number(gastosBancarios) || 0), [subTotal, gastosBancarios]);

  useEffect(() => {
    if (userProfile) {
        setValue('ciudad', userProfile.location?.toUpperCase() || '');
        setValue('responsable', userProfile.displayName || '');
        setValue('doc', userProfile.documentoIdentidad || '');
        setValue('aprobadoPor', userProfile.nombreSuperior || 'N/A');
    }
  }, [userProfile, setValue]);
  
  useEffect(() => {
    setValue('valorTotal', totalPagar);
  }, [totalPagar, setValue]);

  const copySonFromTotal = () => {
    const totalEnLetras = numberToWords(totalPagar) + ' PESOS M/CTE';
    setValue('valorEnLetras', totalEnLetras.toUpperCase());
    toast({ title: 'Copiado', description: 'El valor total en letras ha sido copiado.' });
  };
  
  const onSubmit = async (data: ReembolsoGastoData) => {
    setIsSaving(true);
    const result = await saveReembolsoGasto(data);
    setIsSaving(false);
    
    if (result.id) {
        toast({ title: "Solicitud Enviada", description: `Tu solicitud de reembolso ${result.consecutivo} ha sido registrada.`});
        // router.push(`/financiera/reembolsos/${result.id}`); // Redirect to detail page later
        router.push('/financiera/dashboard');
    } else {
        toast({ title: "Error al enviar", description: result.error || 'No se pudo guardar la solicitud.', variant: 'destructive'});
    }
  };

  return (
    <div className="w-full space-y-6">
        <PageHeader 
            title="Formato para Reembolso de Gastos"
            description="Diligencia los campos para generar tu solicitud de reembolso."
        />
        <FormProvider {...form}>
            <form onSubmit={handleSubmit(onSubmit)}>
                <Card>
                    <CardContent className="pt-6 space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <FormField control={control} name="fecha" render={({ field }) => (<FormItem><FormLabel>Fecha</FormLabel><DatePicker date={field.value} setDate={field.onChange} /></FormItem>)} />
                            <FormField control={control} name="ciudad" render={({ field }) => (<FormItem><FormLabel>Ciudad</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                            <FormField control={control} name="responsable" render={({ field }) => (<FormItem><FormLabel>Responsable</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                            <FormField control={control} name="doc" render={({ field }) => (<FormItem><FormLabel>Documento</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                        </div>

                        <div className="rounded-md border">
                          <Table>
                            <TableHeader><TableRow><TableHead className="w-[25%]">Beneficiario</TableHead><TableHead className="w-[15%]">NIT/CC</TableHead><TableHead>Concepto</TableHead><TableHead className="w-[20%] text-right">Valor</TableHead><TableHead className="w-[50px]"></TableHead></TableRow></TableHeader>
                            <TableBody>
                                {fields.map((field, index) => (
                                   <TableRow key={field.id}>
                                       <TableCell><FormField control={control} name={`items.${index}.beneficiario`} render={({ field }) => (<FormControl><Input {...field} className="h-8" /></FormControl>)} /></TableCell>
                                       <TableCell><FormField control={control} name={`items.${index}.nit`} render={({ field }) => (<FormControl><Input {...field} className="h-8" /></FormControl>)} /></TableCell>
                                       <TableCell><FormField control={control} name={`items.${index}.concepto`} render={({ field }) => (<FormControl><Input {...field} className="h-8" /></FormControl>)} /></TableCell>
                                       <TableCell><FormField control={control} name={`items.${index}.valor`} render={({ field }) => (<CurrencyInput value={field.value} onChange={field.onChange} />)} /></TableCell>
                                       <TableCell><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => remove(index)}><Trash2 className="h-4 w-4"/></Button></TableCell>
                                   </TableRow>
                                ))}
                            </TableBody>
                          </Table>
                        </div>
                        <Button type="button" onClick={() => append({ beneficiario: '', nit: '', concepto: '', valor: 0 })}><PlusCircle className="mr-2 h-4 w-4"/> Agregar Fila</Button>
                        
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-4">
                            <div className="space-y-4">
                                <FormField control={control} name="valorEnLetras" render={({ field }) => (<FormItem><FormLabel>SON (valor en letras)</FormLabel><div className="flex gap-2"><FormControl><Input {...field} /></FormControl><Button type="button" variant="secondary" onClick={copySonFromTotal}><Copy className="h-4 w-4"/></Button></div><FormMessage /></FormItem>)} />
                                <FormField control={control} name="aprobadoPor" render={({ field }) => (<FormItem><FormLabel>Aprobado Por</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                            </div>
                             <div className="border rounded-lg p-4 space-y-2">
                                <div className="flex justify-between items-center"><span className="text-sm">Sub Total</span> <span className="font-semibold">{formatCurrency(subTotal)}</span></div>
                                <div className="flex justify-between items-center">
                                    <Label htmlFor="gastosBancarios" className="text-sm">Gastos Bancarios</Label>
                                     <div className="w-40">
                                         <FormField control={control} name="gastosBancarios" render={({ field }) => (<CurrencyInput value={field.value} onChange={field.onChange}/>)} />
                                    </div>
                                </div>
                                <div className="flex justify-between items-center text-lg font-bold border-t pt-2"><span >Total a Pagar</span> <span>{formatCurrency(totalPagar)}</span></div>
                            </div>
                         </div>
                    </CardContent>
                    <CardFooter className="justify-end">
                        <Button size="lg" type="submit" disabled={isSaving}>
                            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Save className="mr-2 h-4 w-4"/>}
                            {isSaving ? 'Enviando...' : 'Enviar Solicitud de Reembolso'}
                        </Button>
                    </CardFooter>
                </Card>
            </form>
        </FormProvider>
    </div>
  );
}

export default function ReembolsoGastosPage() {
    return (
        <AppShell>
            <ReembolsoGastosPageComponent />
        </AppShell>
    );
}
