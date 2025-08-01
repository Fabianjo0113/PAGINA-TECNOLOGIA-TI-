
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { FileText } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

export default function InformeTecnicoPage() {
  const eventos = [
    "Caída del trabajador",
    "Caída de objetos sobre el equipo de computo",
    "Pisadas, choques o golpes al equipo de cómputo",
    "Atrapamientos del equipo de cómputo",
    "Sobreesfuerzo sobre las partes del equipo de cómputo",
    "Exposición o contacto del equipo de cómputo con temperatura extrema",
    "Exposición o contacto del equipo de cómputo con la electricidad",
    "Exposición o contacto del equipo de cómputo con líquidos o salpicaduras",
  ];

  return (
    <div className="w-full space-y-4">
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
        <CardContent className="pt-2 space-y-4">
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
            
            <table className="w-full text-xs border-collapse border border-black">
              <thead>
                <tr className="border-b border-black">
                  <td colSpan={2} className="p-2">
                    <span className="font-bold">Forma del evento:</span>
                    <span> &lt;Marque con una equis (x) la forma en que el trabajador manifiesta ocurrió el evento que ocasionó el daño al equipo de cómputo&gt;</span>
                  </td>
                </tr>
              </thead>
              <tbody>
                {eventos.map((evento, index) => (
                  <tr key={index} className="border-b border-black">
                    <td className="w-10 text-center border-r border-black">
                      <Checkbox id={`evento-${index}`} />
                    </td>
                    <td className="p-2">{evento}</td>
                  </tr>
                ))}
                <tr className="border-b border-black">
                   <td className="w-10 text-center border-r border-black">
                      <Checkbox id="evento-otro" />
                    </td>
                  <td className="p-2 flex items-center gap-2">
                    <span>Otro. (</span>
                    <Input className="inline-block w-full h-6 text-xs p-1" />
                    <span>)</span>
                  </td>
                </tr>
              </tbody>
            </table>

        </CardContent>
      </Card>
    </div>
  );
}
