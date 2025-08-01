
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { FileText } from "lucide-react";

export default function InformeTecnicoPage() {
  return (
    <div className="w-full space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Informe Técnico</h1>
      </div>

      <Card>
        <CardHeader className="p-0">
          <div className="border rounded-t-lg overflow-hidden">
            <table className="w-full text-xs border-collapse">
              <tbody>
                <tr>
                  <td rowSpan={2} className="w-1/4 font-bold p-2 border-r align-top">
                    SISTEMA DE CALIDAD
                  </td>
                  <td className="w-1/2 p-2 border-r">EDICIÓN:</td>
                  <td className="w-1/4 p-2">CÓDIGO:</td>
                </tr>
                <tr className="border-t">
                  <td rowSpan={2} className="font-bold p-2 border-r align-top">
                    FORMATO INFORME TÉCNICO DIAGNOSTICO EQUIPO DE CÓMPUTO
                  </td>
                  <td className="p-2">FECHA: 08-03-2019</td>
                </tr>
                <tr className="border-t">
                  <td className="w-1/4 font-bold p-2 border-r"></td>
                  <td className="p-2">PAGINA 1 DE 3</td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardHeader>
        <CardContent className="pt-2">
           <table className="w-full text-xs border-collapse border border-black">
              <tbody>
                <tr className="border-b border-black">
                  <td className="w-1/2 p-2 border-r border-black">Fecha del informe: &lt;03/09/2024&gt;</td>
                  <td className="w-1/2 p-2">Ciudad: &lt;MAGANGUE&gt;</td>
                </tr>
                <tr className="border-b border-black">
                  <td className="p-2 border-r border-black">Nombre del Trabajador: &lt;MARICELA CABALLERO SAMPAYO&gt;</td>
                  <td className="p-2">Cargo del Trabajador: &lt;SIAU&gt;</td>
                </tr>
                <tr className="border-b border-black">
                   <td className="p-2 border-r border-black">Nombre del Auxiliar de Servicios TI: &lt;FABIAN JOSE CARBAL GONZALEZ&gt;</td>
                   <td className="p-2">Oficina de trabajo: &lt;MUTUALSER MAGANGUE BOLIVAR&gt;</td>
                </tr>
                <tr className="border-b border-black">
                   <td className="p-2 border-r border-black">Fecha de entrega de equipo: &lt;NO ESPECIFICADA&gt;</td>
                   <td className="p-2">Tiene Acta de responsabilidad de equipo: SI _X__ NO___</td>
                </tr>
                <tr>
                   <td className="p-2 border-r border-black">Fecha y hora del evento que ocasionó el daño al equipo de cómputo: &lt;03/09/2024&gt;</td>
                   <td className="p-2">Lugar donde ocurrió el evento: &lt;OFICINA DE MAGANGUE BOLIVAR&gt;</td>
                </tr>
              </tbody>
            </table>
          <div className="text-center py-12 text-muted-foreground">
            <FileText className="mx-auto h-12 w-12" />
            <h3 className="mt-4 text-lg font-semibold">Contenido del Informe</h3>
            <p className="mt-2 text-sm">
                El resto del formulario del informe técnico irá aquí.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
