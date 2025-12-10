"use client";

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { Trash2, PlusCircle, Copy, Printer } from "lucide-react";
import { useToast } from '@/hooks/use-toast';

// --- Utility functions ---
const fmtCOP = new Intl.NumberFormat('es-CO', {
  style: 'currency', currency: 'COP', maximumFractionDigits: 0
});

function numeroALetrasCOP(num: number): string {
  num = Math.floor(Number(num) || 0);
  if (num === 0) return 'CERO PESOS M/CTE';

  const u = ['', 'UNO', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE'];
  const e = ['DIEZ', 'ONCE', 'DOCE', 'TRECE', 'CATORCE', 'QUINCE', 'DIECISÉIS', 'DIECISIETE', 'DIECIOCHO', 'DIECINUEVE'];
  const d = ['', '', 'VEINTE', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
  const c = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'];

  function t3(n: number): string {
    if (n === 0) return '';
    if (n === 100) return 'CIEN';
    const C = Math.floor(n / 100), D = Math.floor((n % 100) / 10), U = n % 10;
    let o = '';
    if (C) o += c[C] + ' ';
    if (D === 1) { o += e[U]; return o.trim(); }
    if (D === 2 && U > 0) { o += 'VEINTI' + u[U]; return o.trim(); }
    if (D >= 2) { o += d[D]; if (U) o += ' Y ' + u[U]; return o.trim(); }
    if (D === 0 && U) { o += u[U]; }
    return o.trim();
  }

  const M = Math.floor(num / 1_000_000);
  const K = Math.floor((num % 1_000_000) / 1_000);
  const Cn = num % 1_000;
  const p = [];
  if (M) { p.push(M === 1 ? 'UN MILLON' : t3(M) + ' MILLONES'); }
  if (K) { p.push(K === 1 ? 'MIL' : t3(K) + ' MIL'); }
  if (Cn) { p.push(t3(Cn)); }
  return (p.join(' ') + ' PESOS M/CTE').replace(/\s+/g, ' ').trim();
}

interface GastoItem {
  id: number;
  beneficiario: string;
  nit: string;
  concepto: string;
  valor: number;
}

export default function ReembolsoGastosPage() {
  const { toast } = useToast();
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
  const [ciudad, setCiudad] = useState('EL CARMEN DE BOLIVAR');
  const [responsable, setResponsable] = useState('');
  const [doc, setDoc] = useState('');
  const [gastos, setGastos] = useState<GastoItem[]>([{ id: Date.now(), beneficiario: '', nit: '', concepto: '', valor: 0 }]);
  const [gastosBancarios, setGastosBancarios] = useState(0);
  const [son, setSon] = useState('');
  const [aprobado, setAprobado] = useState('');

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

  const copySonFromTotal = () => {
    const totalEnLetras = numeroALetrasCOP(totalPagar);
    setSon(totalEnLetras);
    toast({ title: 'Copiado', description: 'El valor total en letras ha sido copiado al campo "SON".' });
  };
  
  return (
    <div className="w-full space-y-6">
        <Card>
            <CardHeader>
                <CardTitle>Formato para Reembolso de Gastos</CardTitle>
                <CardDescription>Diligencia los campos para generar tu solicitud de reembolso.</CardDescription>
            </CardHeader>
            <CardContent>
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
                               <TableCell><Input type="number" value={gasto.valor} onChange={e => handleGastoChange(gasto.id, 'valor', Number(e.target.value))} className="h-8 text-right"/></TableCell>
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
                        <div className="flex justify-between items-center"><span className="text-sm">Sub Total</span> <span className="font-semibold">{fmtCOP.format(subTotal)}</span></div>
                        <div className="flex justify-between items-center">
                            <Label htmlFor="gastosBancarios" className="text-sm">Gastos Bancarios</Label>
                            <Input id="gastosBancarios" type="number" value={gastosBancarios} onChange={e => setGastosBancarios(Number(e.target.value))} className="h-8 w-32 text-right" />
                        </div>
                        <div className="flex justify-between items-center text-lg font-bold border-t pt-2"><span >Total a Pagar</span> <span>{fmtCOP.format(totalPagar)}</span></div>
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