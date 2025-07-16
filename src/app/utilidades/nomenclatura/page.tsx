
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users, UserCog, HardDrive } from "lucide-react";

const NomenclaturaSection = ({ title, headers, data, example, exampleDescription }: { title: string; headers: string[]; data: string[]; example: string; exampleDescription?: string }) => (
  <div className="space-y-3">
    <h3 className="font-semibold text-lg text-center text-foreground">{title}</h3>
    <div className="border rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted">
            {headers.map((header, index) => (
              <TableHead key={index} className="text-center font-bold text-card-foreground">{header}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            {data.map((cell, index) => (
              <TableCell key={index} className="text-center">{cell}</TableCell>
            ))}
          </TableRow>
        </TableBody>
      </Table>
    </div>
    <div className="bg-gray-100 p-2 rounded-md text-center font-mono text-sm">
      {example}
    </div>
    {exampleDescription && (
        <div className="bg-blue-50 text-blue-800 p-2 rounded-md text-center font-mono text-sm">
            {exampleDescription}
        </div>
    )}
  </div>
);

export default function NomenclaturaPage() {
  return (
    <div className="w-full space-y-8">
      <header className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">ESTANDAR PARA NOMBRAR LAS ESTACIONES DE TRABAJO DE USUARIO FINAL</h1>
        <p className="text-muted-foreground">
          Utilizamos un sistema de nomenclatura estandarizado para identificar y clasificar a nuestros equipos de trabajo. Este sistema facilita una rápida identificación de los equipos que hacen parte de nuestro parque tecnológico.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">1. Estructura General de la Nomenclatura</CardTitle>
          <CardDescription>La nomenclatura de los equipos sigue la siguiente estructura:</CardDescription>
        </CardHeader>
        <CardContent className="space-y-8">
          <NomenclaturaSection 
            title="USUARIOS ATUS"
            headers={["CARGO", "MODULO", "CIUDAD/MUNICIPIO", "REGIONAL"]}
            data={["ATU", "UNO", "TUR", "BNT"]}
            example="EJEMPLO: ATU-UNO-TUR-BNT"
          />
           <NomenclaturaSection 
            title="USUARIOS GERENCIAS"
            headers={["CARGO", "AREA", "INICIALES USUARIO", "REGIONAL"]}
            data={["AUX", "FIN", "EMO", "BNT"]}
            example="EJEMPLO: AUX-FIN-EMO-BNT"
            exampleDescription="AUXILIAR FINACIERO EMORALES BOLIVAR NORTE"
          />
           <NomenclaturaSection 
            title="EQUIPOS SOPORTE"
            headers={["TIPO EQUIPO", "CONSECUTIVO", "CIUDAD/MUNICIPIO", "REGIONAL"]}
            data={["SOP", "1", "TUR", "BNT"]}
            example="EJEMPLO: SOP-001-TUR-BNT"
          />
        </CardContent>
      </Card>
    </div>
  );
}
