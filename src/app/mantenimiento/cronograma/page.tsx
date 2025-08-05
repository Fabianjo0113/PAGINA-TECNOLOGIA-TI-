
"use client";

import { useEffect, useState } from 'react';
import mermaid from 'mermaid';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { FileText, Workflow, CheckCircle } from 'lucide-react';
import Image from 'next/image';
import { cn } from '@/lib/utils';

const municipios = [
  "ACHI", "ALTOS DEL ROSARIO", "ARJONA", "ARROYO HONDO", "AYAPEL",
  "BANCO MAGDALENA", "BARANOA", "BARRANCO DE LOBA", "BETULIA", "BOGOTA",
  "BUENAVISTA", "BUENAVISTA CORDOBA", "CALAMAR", "CAMPO DE LA CRUZ",
  "CANALETE", "CANDELARIA", "CANAPOTE", "CERETE", "CHALAN", "CHIMA", "CHINU",
  "CIENAGA", "CIENAGA DE ORO", "CICUCO", "COLOSO", "CORDOBA", "COROZAL",
  "COTORRA", "EL CARMEN DE BOLIVAR", "EL GUAMO", "EL PEÑON", "GALAPA",
  "GALERAS", "GUAMAL", "HATILLO DE LOBA", "JUAN DE ACOSTA", "LA APARTADA",
  "LA UNION", "LORICA", "LOS PALMITOS", "MAHATES", "MAJAGUAL", "MALAMBO",
  "MARIA LA BAJA", "MOMIL", "MOMPOX", "MONTECRISTO", "MONITOS", "MORROA",
  "NOROSI", "NVA GRANADA", "OVEJAS", "PINILLOS", "PIVIJAY", "PLATO",
  "PLANETA RICA", "POLONUEVO", "PTO LIBERTADOR", "PUEBLO NUEVO", "PUERTO ESCONDIDO",
  "PURISIMA", "REGIDOR", "REPELON", "RIO VIEJO", "SABANALARGA", "SAHAGUN",
  "SALAMINA", "SAMPUES", "SAN ANDRES SOTAVENTO", "SAN ANTERO", "SAN BERNARDO",
  "SAN CARLOS", "SAN CRISTOBAL", "SAN ESTANISLAO", "SAN FERNANDO", "SAN JACINTO",
  "SAN JACINTO DEL CUACA", "SAN JOSE DE URE", "SAN JUAN NEPOMUCENO", "SAN MARCOS",
  "SAN ONOFRE", "SAN PEDRO", "SAN SEBASTIAN", "SANTA ROSA DE LIMA", "SANTANA",
  "SIMITI", "SINCE", "SOPLAVIENTO", "SUCRE SUCRE", "SUAN", "TALAIGUA",
  "TENERIFE", "TIERRALTA", "TIQUISIO", "TOLU", "TOLUVIEJO", "TUCHIN", "TURBACO",
  "VALENCIA", "VALLEDUPAR", "VILLANUEVA", "ZAMBRANO"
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

    const municipiosColumn1 = municipios.slice(0, Math.ceil(municipios.length / 2));
    const municipiosColumn2 = municipios.slice(Math.ceil(municipios.length / 2));

  return (
    <div className="w-full space-y-4 bg-white p-4">
      <header className="mb-4">
          <h1 className="text-xl font-bold text-gray-800 text-center">CRONOGRAMA DE MANTENIMIENTOS DISPOSITIVOS TI</h1>
      </header>

      <Tabs defaultValue="DATA_MUNICIPIOS" className="w-full">
         <div className="flex justify-center items-end mb-4">
             <TabsList>
                <TabsTrigger value="DATA_MUNICIPIOS">DATA_MUNICIPIOS</TabsTrigger>
                <TabsTrigger value="MANTE_X_MES" disabled>MANTE_X_MES</TabsTrigger>
                {meses.map(mes => (
                  <TabsTrigger key={mes} value={mes}>{mes}</TabsTrigger>
                ))}
                <TabsTrigger value="DATA_SEDES_PRINCIPALES" disabled>DATA_SEDES_PRINCIPALES</TabsTrigger>
             </TabsList>
         </div>
         
         <TabsContent value="DATA_MUNICIPIOS">
            <Card>
                <CardHeader>
                    <CardTitle>Listado de Municipios</CardTitle>
                    <CardDescription>Lista completa de municipios incluidos en el cronograma de mantenimiento.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 gap-x-8">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>IT</TableHead>
                                    <TableHead>MUNICIPIO</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {municipiosColumn1.map((municipio, index) => (
                                    <TableRow key={index}>
                                        <TableCell>{index + 1}</TableCell>
                                        <TableCell>{municipio}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>IT</TableHead>
                                    <TableHead>MUNICIPIO</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {municipiosColumn2.map((municipio, index) => (
                                    <TableRow key={index}>
                                        <TableCell>{index + 1 + municipiosColumn1.length}</TableCell>
                                        <TableCell>{municipio}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
         </TabsContent>

         {meses.map(mes => (
           <TabsContent key={mes} value={mes}><CronogramaMes mes={mes} /></TabsContent>
         ))}
         
         <div className="flex justify-end items-end mt-4">
             <div className="text-gray-500 font-bold text-sm" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)'}}>
                 VIGILADO Supersalud
             </div>
         </div>
      </Tabs>
    </div>
  );
}
