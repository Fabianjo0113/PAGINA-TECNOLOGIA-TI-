"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileSignature, Users, UserCog, HardDrive } from "lucide-react";

const NomenclaturaCard = ({ title, icon: Icon, structure, example, children }: { title: string, icon: React.ElementType, structure: string, example: string, children: React.ReactNode }) => (
  <Card>
    <CardHeader>
      <CardTitle className="flex items-center gap-2 text-lg">
        <Icon className="h-5 w-5 text-primary" />
        {title}
      </CardTitle>
    </CardHeader>
    <CardContent className="space-y-4">
      <div>
        <h4 className="font-semibold text-sm">Estructura</h4>
        <div className="bg-muted p-3 mt-1 rounded-lg font-mono text-sm break-all">
          {structure}
        </div>
      </div>
      <div>
        <h4 className="font-semibold text-sm">Componentes</h4>
        <div className="text-sm text-muted-foreground mt-1 space-y-1">
          {children}
        </div>
      </div>
      <div>
        <h4 className="font-semibold text-sm">Ejemplo</h4>
        <p className="text-sm text-muted-foreground font-mono bg-gray-100 p-2 rounded-md mt-1">{example}</p>
      </div>
    </CardContent>
  </Card>
);


export default function NomenclaturaPage() {
  return (
    <div className="w-full space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">ESTANDAR PARA NOMBRAR LAS ESTACIONES DE TRABAJO DE USUARIO FINAL</h1>
        <p className="text-muted-foreground">
          Utilizamos un sistema de nomenclatura estandarizado para identificar y clasificar a nuestros equipos de trabajo. Este sistema facilita una rápida identificación de los equipos que hacen parte de nuestro parque tecnológico.
        </p>
      </header>

       <Card className="bg-blue-50 border-blue-200">
        <CardHeader>
          <CardTitle className="text-lg text-blue-800">Estructura General de la Nomenclatura</CardTitle>
        </CardHeader>
        <CardContent>
           <p className="text-sm text-blue-700">La nomenclatura de los equipos sigue la siguiente estructura:</p>
        </CardContent>
      </Card>

      <div className="space-y-6">
        <NomenclaturaCard 
          title="Usuarios ATUS"
          icon={Users}
          structure="[CARGO]-[MODULO]-[CIUDAD/MUNICIPIO]-[REGIONAL]"
          example="ATU-UNO-TUR-BNT"
        >
          <p><span className="font-semibold text-primary">[CARGO]:</span> Identifica al usuario como de Atención (ATU).</p>
          <p><span className="font-semibold text-primary">[MODULO]:</span> Número o identificador del módulo de atención.</p>
          <p><span className="font-semibold text-primary">[CIUDAD/MUNICIPIO]:</span> Código de la ciudad o municipio.</p>
          <p><span className="font-semibold text-primary">[REGIONAL]:</span> Código de la regional.</p>
        </NomenclaturaCard>

        <NomenclaturaCard 
          title="Usuarios Gerencias"
          icon={UserCog}
          structure="[CARGO]-[AREA]-[INICIALES USUARIO]-[REGIONAL]"
          example="AUX-FIN-EMO-BNT"
        >
           <p><span className="font-semibold text-primary">[CARGO]:</span> Abreviatura del cargo (Ej: AUX para Auxiliar).</p>
           <p><span className="font-semibold text-primary">[AREA]:</span> Abreviatura del área o gerencia (Ej: FIN para Financiera).</p>
           <p><span className="font-semibold text-primary">[INICIALES USUARIO]:</span> Iniciales del nombre del usuario (Ej: EMO para E'morales').</p>
           <p><span className="font-semibold text-primary">[REGIONAL]:</span> Código de la regional (Ej: BNT para Bolívar Norte).</p>
           <p className="text-xs text-gray-500 pt-1">Ejemplo completo: AUXILIAR FINANCIERO - EMORALES - BOLIVAR NORTE.</p>
        </NomenclaturaCard>
        
        <NomenclaturaCard 
          title="Equipos de Soporte"
          icon={HardDrive}
          structure="[TIPO EQUIPO]-[CONSECUTIVO]-[CIUDAD/MUNICIPIO]-[REGIONAL]"
          example="SOP-001-TUR-BNT"
        >
            <p><span className="font-semibold text-primary">[TIPO EQUIPO]:</span> Identifica al equipo como de Soporte (SOP).</p>
            <p><span className="font-semibold text-primary">[CONSECUTIVO]:</span> Número consecutivo del equipo.</p>
            <p><span className="font-semibold text-primary">[CIUDAD/MUNICIPIO]:</span> Código de la ciudad o municipio.</p>
            <p><span className="font-semibold text-primary">[REGIONAL]:</span> Código de la regional.</p>
        </NomenclaturaCard>
      </div>
    </div>
  );
}
