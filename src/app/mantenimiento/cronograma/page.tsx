
"use client";

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import Image from 'next/image';

const DATA_MUNICIPIOS = [
  "REPELON", "SABANALARGA", "GALAPA", "JUAN DE ACOSTA", "CHINU", 
  "SAN ANDRES SOTAVENTO", "LA APARTADA", "SAN CARLOS", "LA UNION", 
  "MAJAGUAL", "SAN MARCOS", "SUCRE SUCRE", "PINILLOS", "ACHI", 
  "TURBANA", "SAN JUAN NEPOMUCENO", "SANTANA", "SAN SEBASTIAN"
];

const DATA_SEDES_PRINCIPALES = [
    "SEDE CONCEPCION CARTAGENA",
    "SEDE RONDA REAL",
    "SEDE SANTA LUCIA",
    "SEDE MAMONAL",
    "SEDE BARRANQUILLA",
    "SEDE EL CARMEN DE BOLIVAR",
    "SEDE SINCELEJO",
    "SEDE MONTERIA",
    "SEDE MAGANGUE",
    "SEDE SANTA MARTA",
    "SEDE VALLEDUPAR",
    "SEDE RIOACHA",
    "SEDE BOGOTA"
];


const CronogramaTable = ({ title, data }: { title: string, data: string[] }) => {
  const daysInMonth = Array.from({ length: 31 }, (_, i) => i + 1);

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Logo Mutualser" width={150} height={40} data-ai-hint="logo company" />
          <Image src="https://i.ibb.co/4wfyS71N/Recurso-6.png" alt="Logo Gerencia TI" width={150} height={40} data-ai-hint="logo company" />
        </div>
        <CardTitle className="text-center pt-4">CRONOGRAMA DE MANTENIMIENTO PREVENTIVO {new Date().getFullYear()}</CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <Table className="border border-collapse min-w-full">
          <TableHeader>
            <TableRow className="bg-blue-800 text-white">
              <TableHead colSpan={2} className="border text-center font-bold text-white text-xs p-1">{title}</TableHead>
              <TableHead colSpan={33} className="border text-center font-bold text-white text-xs p-1">FECHAS MANTENIMIENTOS</TableHead>
              <TableHead rowSpan={2} className="border text-center font-bold text-white text-xs p-1 align-bottom">OBSERVACIONES</TableHead>
            </TableRow>
            <TableRow className="bg-blue-800 text-white">
              <TableHead className="border text-center font-bold text-white text-xs p-1">IT</TableHead>
              <TableHead className="border text-center font-bold text-white text-xs p-1 min-w-[200px]">MUNICIPIO</TableHead>
              {daysInMonth.map(day => (
                <TableHead key={day} className="border text-center font-bold text-white text-xs p-1">{day}</TableHead>
              ))}
              <TableHead className="border text-center font-bold text-white text-xs p-1">1</TableHead>
              <TableHead className="border text-center font-bold text-white text-xs p-1">2</TableHead>
              <TableHead className="border text-center font-bold text-white text-xs p-1 min-w-[100px]">ESTADO</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((municipio, index) => (
              <TableRow key={index}>
                <TableCell className="border border-slate-300 text-center text-xs p-1">{index + 1}</TableCell>
                <TableCell className="border border-slate-300 text-left text-xs p-1">{municipio}</TableCell>
                {daysInMonth.map(day => (
                  <TableCell key={day} className="border border-slate-300 text-center text-xs p-1">
                    <Checkbox id={`${municipio}-${day}`} />
                  </TableCell>
                ))}
                <TableCell className="border border-slate-300 text-center text-xs p-1">
                  <Checkbox id={`${municipio}-sem1`} />
                </TableCell>
                <TableCell className="border border-slate-300 text-center text-xs p-1">
                  <Checkbox id={`${municipio}-sem2`} />
                </TableCell>
                <TableCell className="border border-slate-300 text-center text-xs p-1"></TableCell>
                <TableCell className="border border-slate-300 text-center text-xs p-1"></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <CardDescription className="text-center mt-4 text-xs">
            FOR-TIC-10 Versión 01 Aprobado 2024-12-09
            <br />
            Aprobó: Gerente de Tecnología de la Información
        </CardDescription>
      </CardContent>
    </Card>
  );
};

export default function MantenimientoCronogramaPage() {
  const months = ["FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"];

  return (
    <div className="w-full">
      <Tabs defaultValue="DATA_MUNICIPIOS">
        <TabsList>
            <TabsTrigger value="DATA_MUNICIPIOS">DATA_MUNICIPIOS</TabsTrigger>
            {months.map(month => (
                <TabsTrigger key={month} value={month} disabled>{month}</TabsTrigger>
            ))}
            <TabsTrigger value="DATA_SEDES_PRINCIPALES">DATA_SEDES_PRINCIPALES</TabsTrigger>
        </TabsList>

        <TabsContent value="DATA_MUNICIPIOS">
            <CronogramaTable title="FEBRERO" data={DATA_MUNICIPIOS} />
        </TabsContent>
        {months.map(month => (
            <TabsContent key={month} value={month}>
                <p>Contenido para {month}</p>
            </TabsContent>
        ))}
         <TabsContent value="DATA_SEDES_PRINCIPALES">
            <CronogramaTable title="SEDES PRINCIPALES" data={DATA_SEDES_PRINCIPALES} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
