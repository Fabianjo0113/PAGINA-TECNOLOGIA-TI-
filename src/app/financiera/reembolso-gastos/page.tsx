
"use client";

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Trash2, PlusCircle, Copy, Printer } from "lucide-react";
import { useToast } from '@/hooks/use-toast';
import { numberToWords, formatCurrency } from '@/lib/utils';
import { PageHeader } from '@/components/page-header';
import { useAuth } from '@/hooks/use-auth';
import { AppShell } from '@/components/app-shell';

interface GastoItem {
  id: number;
  beneficiario: string;
  nit: string;
  concepto: string;
  valor: number;
}

function ReembolsoGastosPageComponent() {
  const { toast } = useToast();
  const { userProfile } = useAuth();

  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
  const [ciudad, setCiudad] = useState('');
  const [responsable, setResponsable] = useState('');
  const [doc, setDoc] = useState('');
  const [gastos, setGastos] = useState<GastoItem[]>([{ id: Date.now(), beneficiario: '', nit: '', concepto: '', valor: 0 }]);
  const [gastosBancarios, setGastosBancarios] = useState(0);
  const [son, setSon] = useState('');
  const [aprobado, setAprobado] = useState('');
  
  useEffect(() => {
    if (userProfile) {
        setCiudad(userProfile.location?.toUpperCase() || '');
        setResponsable(userProfile.displayName || '');
        setDoc(userProfile.documentoIdentidad || '');
    }
  }, [userProfile]);

  const subTotal = useMemo(() => gastos.reduce((acc, curr) => acc + (Number(curr.valor) || 0), 0), [gastos]);
  const totalPagar = useMemo(() => subTotal + gastosBancarios, [subTotal, gastosBancarios]);

  const addRow = () => {
    setGastos([...gastos, { id: Date.now(), beneficiario: '', nit: '', concepto: '', valor: 0 }]);
  };

  const clearRows = () => {
    setGastos([{ id: Date.now(), beneficiario: '', nit: '', concepto: '', valor: 0 }]);
  };

  const deleteRow = (id: number) => {
    setGastos(gastos.filter(g => g.id !== id));
  };
  
  const handleGastoChange = (id: number, field: keyof Omit<GastoItem, 'id'>, value: string | number) => {
    setGastos(gastos.map(g => g.id === id ? { ...g, [field]: value } : g));
  };

  const handleCurrencyInputChange = (id: number | 'bancarios', value: string) => {
    const numericValue = parseInt(value.replace(/\D/g, ''), 10) || 0;
    if (id === 'bancarios') {
        setGastosBancarios(numericValue);
    } else {
        handleGastoChange(id, 'valor', numericValue);
    }
  };

  const copySonFromTotal = () => {
    const totalEnLetras = numberToWords(totalPagar) + ' PESOS M/CTE';
    setSon(totalEnLetras.toUpperCase());
    toast({ title: 'Copiado', description: 'El valor total en letras ha sido copiado al campo "SON".' });
  };

  const CurrencyInput = ({ value, onChange }: { value: number, onChange: (value: string) => void }) => {
    const [displayValue, setDisplayValue] = useState(formatCurrency(value).replace('$', '').trim());

    useEffect(() => {
        setDisplayValue(formatCurrency(value).replace('$', '').trim());
    }, [value]);

    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
        if (value === 0) {
            setDisplayValue('');
        }
    };
    
    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
        if (e.target.value === '') {
            setDisplayValue(formatCurrency(0).replace('$', '').trim());
        }
    };
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const rawValue = e.target.value.replace(/\D/g, '');
        const numericValue = parseInt(rawValue, 10) || 0;
        setDisplayValue(new Intl.NumberFormat('es-CO').format(numericValue));
        onChange(rawValue);
    };

    return (
        <Input 
          type="text" 
          value={displayValue}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          className="h-8 text-right"
        />
    );
  };
  
  return (
    <div className="w-full space-y-6">
        <PageHeader 
            title="Formato para Reembolso de Gastos"
            description="Diligencia los campos para generar tu solicitud de reembolso."
        />
        <Card>
            <CardContent className="pt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div className="space-y-1">
                        <Label htmlFor="fecha">Fecha</Label>
                        <Input id="fecha" type="date" value={fecha} onChange={e => setFecha(e.target.value)} />
                    </div>
                     <div className="space-y-1">
                        <Label htmlFor="ciudad">Ciudad</Label>
                        <Input id="ciudad" type="text" value={ciudad} onChange={e => setCiudad(e.target.value)} />
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="responsable">Nombre del Responsable</Label>
                        <Input id="responsable" type="text" value={responsable} onChange={e => setResponsable(e.target.value)} />
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="doc">Documento de Identificación</Label>
                        <Input id="doc" type="text" value={doc} onChange={e => setDoc(e.target.value)} />
                    </div>
                </div>

                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[25%]">Beneficiario</TableHead>
                        <TableHead className="w-[15%]">NIT/CC</TableHead>
                        <TableHead>Concepto</TableHead>
                        <TableHead className="w-[15%] text-right">Valor</TableHead>
                        <TableHead className="w-[50px] print:hidden"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                        {gastos.map((gasto) => (
                           <TableRow key={gasto.id}>
                               <TableCell><Input type="text" value={gasto.beneficiario} onChange={e => handleGastoChange(gasto.id, 'beneficiario', e.target.value)} className="h-8"/></TableCell>
                               <TableCell><Input type="text" value={gasto.nit} onChange={e => handleGastoChange(gasto.id, 'nit', e.target.value)} className="h-8"/></TableCell>
                               <TableCell><Input type="text" value={gasto.concepto} onChange={e => handleGastoChange(gasto.id, 'concepto', e.target.value)} className="h-8"/></TableCell>
                               <TableCell>
                                   <CurrencyInput value={gasto.valor} onChange={(val) => handleCurrencyInputChange(gasto.id, val)} />
                               </TableCell>
                               <TableCell className="print:hidden">
                                   <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => deleteRow(gasto.id)}><Trash2 className="h-4 w-4"/></Button>
                               </TableCell>
                           </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                </div>
                 <div className="flex gap-2 mt-4 print:hidden">
                    <Button onClick={addRow}><PlusCircle className="mr-2 h-4 w-4"/> Agregar Fila</Button>
                    <Button onClick={clearRows} variant="destructive">Limpiar Filas</Button>
                </div>

                 <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-6">
                    <div className="space-y-4">
                        <div className="space-y-1">
                            <Label htmlFor="son">SON (valor en letras)</Label>
                            <Input id="son" value={son} onChange={e => setSon(e.target.value)} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1">
                                <Label htmlFor="aprobado">Aprobado Por</Label>
                                <Input id="aprobado" value={aprobado} onChange={e => setAprobado(e.target.value)} />
                            </div>
                            <div className="space-y-1">
                                <Label>Firma Responsable</Label>
                                <div className="h-10 border-b"></div>
                            </div>
                        </div>
                    </div>
                     <div className="border rounded-lg p-4 space-y-2">
                        <div className="flex justify-between items-center"><span className="text-sm">Sub Total</span> <span className="font-semibold">{formatCurrency(subTotal)}</span></div>
                        <div className="flex justify-between items-center">
                            <Label htmlFor="gastosBancarios" className="text-sm">Gastos Bancarios</Label>
                             <div className="w-32">
                                <CurrencyInput value={gastosBancarios} onChange={(val) => handleCurrencyInputChange('bancarios', val)} />
                            </div>
                        </div>
                        <div className="flex justify-between items-center text-lg font-bold border-t pt-2"><span >Total a Pagar</span> <span>{formatCurrency(totalPagar)}</span></div>
                    </div>
                 </div>

                 <div className="flex justify-end gap-2 mt-6 print:hidden">
                     <Button variant="secondary" onClick={copySonFromTotal}><Copy className="mr-2 h-4 w-4"/> Copiar "SON"</Button>
                     <Button onClick={() => window.print()}><Printer className="mr-2 h-4 w-4"/> Imprimir</Button>
                 </div>
            </CardContent>
        </Card>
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
