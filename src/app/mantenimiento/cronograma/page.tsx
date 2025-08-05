
"use client";

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import Image from 'next/image';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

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
              <TableHead className="border text-center font-bold text-white text-xs p-1 min-w-[200px]" colSpan={2}>MUNICIPIO</TableHead>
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
                <TableCell colSpan={2} className="border border-slate-300 text-left text-xs p-1">{municipio}</TableCell>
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
      </CardContent>
    </Card>
  );
};

export default function MantenimientoCronogramaPage() {
  const [selectedView, setSelectedView] = useState("DATA_MUNICIPIOS");
  const months = ["FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"];
  const views = ["DATA_MUNICIPIOS", ...months, "DATA_SEDES_PRINCIPALES"];

  const renderContent = () => {
    switch(selectedView) {
      case "DATA_MUNICIPIOS":
        return <CronogramaTable title="DATA MUNICIPIOS" data={DATA_MUNICIPIOS} />;
      case "DATA_SEDES_PRINCIPALES":
        return <CronogramaTable title="SEDES PRINCIPALES" data={DATA_SEDES_PRINCIPALES} />;
      default:
        return <CronogramaTable title={selectedView} data={[]} />;
    }
  };

  return (
    <div className="w-full space-y-4">
        <div className="flex justify-start">
            <Select value={selectedView} onValueChange={setSelectedView}>
                <SelectTrigger className="w-[280px]">
                    <SelectValue placeholder="Seleccionar vista" />
                </SelectTrigger>
                <SelectContent>
                    {views.map(view => (
                        <SelectItem key={view} value={view}>{view.replace(/_/g, ' ')}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
        
        {renderContent()}
    </div>
  );
}

