
"use client";

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Image from 'next/image';
import { cn } from '@/lib/utils';

const municipios = [
  "REPELON", "SABANALARGA", "GALAPA", "JUAN DE ACOSTA", "CHINU", 
  "SAN ANDRES SOTAVENTO", "LA APARTADA", "SAN CARLOS", "LA UNION", 
  "MAJAGUAL", "SAN MARCOS", "SUCRE SUCRE", "PINILLOS", "ACHI", 
  "TURBANA", "SAN JUAN NEPOMUCENO", "SANTANA", "SAN SEBASTIAN"
];

const meses = [
  "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", 
  "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE I",
];

const CronogramaMes = ({ mes }: { mes: string }) => {
  // Simple logic for days in month. A real implementation might need a date library.
  const daysInMonth = (mes.startsWith("FEBRERO")) ? 29 : (mes.startsWith("DICIEMBRE")) ? 2 : 30;
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  if (mes === "FEBRERO") {
    days.push(1,2); // as per image
  }

  return (
    <Card className="border-2 border-blue-800">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table className="border-collapse">
            <TableHeader>
              <TableRow>
                <TableHead className="border border-slate-300 p-1 bg-blue-900 text-white font-bold text-center align-middle" rowSpan={2}>IT</TableHead>
                <TableHead className="border border-slate-300 p-1 bg-blue-900 text-white font-bold text-center align-middle" rowSpan={2}>MUNICIPIO</TableHead>
                <TableHead className="border border-slate-300 p-1 bg-blue-900 text-white font-bold text-center" colSpan={days.length + (mes === "FEBRERO" ? -2 : 0) + 2}>FECHAS MANTENIMIENTOS</TableHead>
                <TableHead className="border border-slate-300 p-1 bg-blue-900 text-white font-bold text-center align-middle" rowSpan={2}>ESTADO</TableHead>
                <TableHead className="border border-slate-300 p-1 bg-blue-900 text-white font-bold text-center align-middle" rowSpan={2}>OBSERVACIONES</TableHead>
              </TableRow>
              <TableRow>
                {days.map((day, index) => (
                  <TableHead key={`${mes}-day-${index}`} className="border border-slate-300 p-1 w-8 h-8 text-center bg-blue-900 text-white font-bold text-xs">{day}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {municipios.map((municipio, index) => (
                <TableRow key={`${mes}-${municipio}`}>
                  <TableCell className="border border-slate-300 text-center text-xs p-1">{index + 1}</TableCell>
                  <TableCell className="border border-slate-300 font-medium text-xs p-1">{municipio}</TableCell>
                  {days.map((day, dIndex) => (
                    <TableCell key={`${mes}-${municipio}-day-${dIndex}`} className="border border-slate-300 p-1"></TableCell>
                  ))}
                  <TableCell className="border border-slate-300 p-1"></TableCell>
                  <TableCell className="border border-slate-300 p-1"></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
};


export default function CronogramaAnualPage() {

  return (
    <div className="w-full space-y-4 bg-white p-4">
      <header className="flex justify-between items-start mb-4">
          <h1 className="text-xl font-bold text-gray-800">CRONOGRAMA DE MANTENIMIENTOS DISPOSITIVOS TI</h1>
           <div className="flex items-center gap-2">
              <Image src="https://firebasestorage.googleapis.com/v0/b/soportemutualser.appspot.com/o/images%2Ficontec-iso-9001-logo.png?alt=media" alt="Icontec ISO 9001 Logo" width={50} height={50} className="object-contain" />
              <Image src="https://firebasestorage.googleapis.com/v0/b/soportemutualser.appspot.com/o/images%2Fiqnet-certified-logo.png?alt=media" alt="IQNet Logo" width={50} height={50} className="object-contain" />
              <Image src="https://firebasestorage.googleapis.com/v0/b/soportemutualser.appspot.com/o/images%2Fmutualser-logo.png?alt=media" alt="Mutualser Logo" width={150} height={40} className="object-contain" />
          </div>
      </header>

      <Tabs defaultValue="FEBRERO" className="w-full">
         <TabsContent value="FEBRERO"><CronogramaMes mes="FEBRERO" /></TabsContent>
         {meses.slice(1).map(mes => (
           <TabsContent key={mes} value={mes}><CronogramaMes mes={mes} /></TabsContent>
         ))}

         <div className="flex justify-between items-end mt-4">
            <div>
               <p className="text-xs font-bold text-gray-600">FOR-TIC-10 Versión 01 Aprobado 2024-12-09</p>
               <p className="text-xs text-gray-600">Aprobó: Gerente de Tecnología de la</p>
            </div>
             <TabsList>
                <TabsTrigger value="DATA_MUNICIPIOS" disabled>DATA_MUNICIPIOS</TabsTrigger>
                <TabsTrigger value="MANTE_X_MES" disabled>MANTE_X_MES</TabsTrigger>
                {meses.map(mes => (
                  <TabsTrigger key={mes} value={mes}>{mes}</TabsTrigger>
                ))}
                <TabsTrigger value="DATA_SEDES_PRINCIPALES" disabled>DATA_SEDES_PRINCIPALES</TabsTrigger>
             </TabsList>
             <div className="text-gray-500 font-bold text-sm" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)'}}>
                 VIGILADO Supersalud
             </div>
         </div>
      </Tabs>
    </div>
  );
}
