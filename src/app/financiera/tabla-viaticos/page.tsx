
"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plane } from 'lucide-react';

const viaticosData = [
  { municipio: "MAGANGUE", cartagena: [200000, 110000, 180000], barranquilla: [150000, 110000, 120000], santaMarta: [150000, 110000, 160000], monteria: [150000, 110000, 100000] },
  { municipio: "BARRANCO DE LOBA", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "ALTO DEL ROSARIO", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "MOMPOS", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "HATILLO DE LOBA", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "RIO VIEJO", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "TALAIGUA NUEVO", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "CICUCO", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "EL PEÑON", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "PINILLOS", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "MONTECRISTO", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "TIQUISIO", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "NOROSI", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "SIMITI", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "REGIDOR", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "ACHI", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "SAN JACINTO DEL CAUCA", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
];

const formatCurrency = (value: number | undefined) => {
    if (value === undefined || value === null) return '';
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(value);
};

export default function TablaViaticosPage() {
  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Tabla de Viáticos</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plane />
            <span>Tarifas de Viáticos y Transporte</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table className="border border-collapse min-w-full">
              <TableHeader>
                <TableRow className="bg-gray-100">
                  <TableHead rowSpan={2} className="border align-middle text-center font-semibold text-black p-1 min-w-[150px]">MUNICIPIO</TableHead>
                  <TableHead colSpan={3} className="border text-center font-semibold text-black p-1">CARTAGENA</TableHead>
                  <TableHead colSpan={3} className="border text-center font-semibold text-black p-1">BARRANQUILLA</TableHead>
                  <TableHead colSpan={3} className="border text-center font-semibold text-black p-1">SANTA MARTA</TableHead>
                  <TableHead colSpan={3} className="border text-center font-semibold text-black p-1">MONTERIA</TableHead>
                </TableRow>
                <TableRow className="bg-gray-100">
                  {/* Repeated for each city */}
                  {['CARTAGENA', 'BARRANQUILLA', 'SANTA MARTA', 'MONTERIA'].map(city => (
                    <React.Fragment key={city}>
                      <TableHead className="border text-center font-semibold text-black text-xs p-1">VIATICOS PERNOCTADOS</TableHead>
                      <TableHead className="border text-center font-semibold text-black text-xs p-1">VIATICO SIN PERNOCTAR</TableHead>
                      <TableHead className="border text-center font-semibold text-black text-xs p-1">TRANSPORTE</TableHead>
                    </React.Fragment>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-bold border p-2 bg-gray-50">BOLIVAR SUR</TableCell>
                  <TableCell colSpan={12} className="border p-2 bg-gray-50"></TableCell>
                </TableRow>
                {viaticosData.map((item) => (
                  <TableRow key={item.municipio}>
                    <TableCell className="border p-2 font-medium">{item.municipio}</TableCell>
                    <TableCell className="border p-2 text-right">{formatCurrency(item.cartagena[0])}</TableCell>
                    <TableCell className="border p-2 text-right">{formatCurrency(item.cartagena[1])}</TableCell>
                    <TableCell className="border p-2 text-right">{formatCurrency(item.cartagena[2])}</TableCell>
                    <TableCell className="border p-2 text-right">{formatCurrency(item.barranquilla[0])}</TableCell>
                    <TableCell className="border p-2 text-right">{formatCurrency(item.barranquilla[1])}</TableCell>
                    <TableCell className="border p-2 text-right">{formatCurrency(item.barranquilla[2])}</TableCell>
                    <TableCell className="border p-2 text-right">{formatCurrency(item.santaMarta[0])}</TableCell>
                    <TableCell className="border p-2 text-right">{formatCurrency(item.santaMarta[1])}</TableCell>
                    <TableCell className="border p-2 text-right">{formatCurrency(item.santaMarta[2])}</TableCell>
                    <TableCell className="border p-2 text-right">{formatCurrency(item.monteria[0])}</TableCell>
                    <TableCell className="border p-2 text-right">{formatCurrency(item.monteria[1])}</TableCell>
                    <TableCell className="border p-2 text-right">{formatCurrency(item.monteria[2])}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
