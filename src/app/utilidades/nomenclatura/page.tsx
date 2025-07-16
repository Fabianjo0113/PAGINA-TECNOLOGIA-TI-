
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileSignature } from "lucide-react";

const nomenclaturas = [
  { tipo: "Computador de escritorio", codigo: "PC", ejemplo: "PC-LENOVO-XXXXXX" },
  { tipo: "Portátil", codigo: "PT", ejemplo: "PT-HP-XXXXXX" },
  { tipo: "Impresora", codigo: "IMP", ejemplo: "IMP-EPSON-XXXXXX" },
  { tipo: "Monitor", codigo: "MON", ejemplo: "MON-SAMSUNG-XXXXXX" },
  { tipo: "Escáner", codigo: "ESC", ejemplo: "ESC-BROTHER-XXXXXX" },
  { tipo: "Teléfono IP", codigo: "TEL", ejemplo: "TEL-GRANDSTREAM-XXXXXX" },
  { tipo: "Switch", codigo: "SW", ejemplo: "SW-CISCO-XXXXXX" },
];

export default function NomenclaturaPage() {
  return (
    <div className="w-full space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">Nomenclatura de Equipos</h1>
        <p className="text-muted-foreground">
          Guía para la estandarización del nombramiento de equipos tecnológicos.
        </p>
      </header>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSignature className="text-primary"/>
            <span>Estructura y Ejemplos</span>
          </CardTitle>
          <CardDescription>
            La nomenclatura estandarizada facilita la identificación y gestión del inventario.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h3 className="font-semibold mb-2">Estructura General</h3>
            <p className="text-muted-foreground mb-3">
              Todos los equipos deben ser nombrados siguiendo el formato `[TIPO]-[MARCA]-[SERIAL]`.
            </p>
            <div className="bg-muted p-4 rounded-lg font-mono text-sm">
              <span className="text-primary font-bold">[TIPO]</span>
              <span>-</span>
              <span className="text-accent font-bold">[MARCA]</span>
              <span>-</span>
              <span className="text-destructive font-bold">[SERIAL]</span>
            </div>
            <ul className="list-disc pl-5 mt-3 space-y-1 text-sm text-muted-foreground">
              <li><span className="font-semibold text-primary">[TIPO]:</span> Código de 2 o 3 letras que identifica el tipo de equipo (ver tabla abajo).</li>
              <li><span className="font-semibold text-accent">[MARCA]:</span> La marca del equipo (ej: LENOVO, HP, EPSON).</li>
              <li><span className="font-semibold text-destructive">[SERIAL]:</span> El número de serie único del dispositivo.</li>
            </ul>
          </div>
          <div>
            <h3 className="font-semibold mb-2">Tabla de Nomenclaturas</h3>
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tipo de Equipo</TableHead>
                    <TableHead>Código (TIPO)</TableHead>
                    <TableHead>Ejemplo Completo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {nomenclaturas.map((item) => (
                    <TableRow key={item.tipo}>
                      <TableCell className="font-medium">{item.tipo}</TableCell>
                      <TableCell>{item.codigo}</TableCell>
                      <TableCell className="font-mono">{item.ejemplo}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
