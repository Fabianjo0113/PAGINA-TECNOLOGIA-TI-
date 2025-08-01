
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";

export default function InformeTecnicoPage() {
  const [fechaInforme, setFechaInforme] = useState<Date | undefined>();
  const [fechaEntrega, setFechaEntrega] = useState<Date | undefined>();
  const [fechaEvento, setFechaEvento] = useState<Date | undefined>();
  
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
                  <td className="p-2 border-r border-black w-1/3">Fecha del informe: 
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant={"outline"} className={cn("w-auto h-6 text-xs p-1 ml-1 font-normal", !fechaInforme && "text-muted-foreground")}>
                          {fechaInforme ? format(fechaInforme, "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                          <CalendarIcon className="ml-2 h-3 w-3" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={fechaInforme} onSelect={setFechaInforme} initialFocus /></PopoverContent>
                    </Popover>
                  </td>
                  <td className="p-2 border-r border-black w-1/3">Ciudad: <Input className="inline-block w-auto h-6 text-xs p-1" /></td>
                  <td className="p-2 w-1/3">Doc. Identidad: <Input className="inline-block w-auto h-6 text-xs p-1" /></td>
                </tr>
                <tr className="border-b border-black">
                   <td className="p-2 border-r border-black">Nombre del Trabajador: <Input className="inline-block w-auto h-6 text-xs p-1" /></td>
                   <td colSpan={2} className="p-2">Cargo del Trabajador: <Input className="inline-block w-auto h-6 text-xs p-1" /></td>
                </tr>
                <tr className="border-b border-black">
                   <td className="p-2 border-r border-black">Nombre del Auxiliar de Servicios TI: <Input className="inline-block w-auto h-6 text-xs p-1" /></td>
                   <td colSpan={2} className="p-2">Oficina de trabajo: <Input className="inline-block w-auto h-6 text-xs p-1" /></td>
                </tr>
                 <tr className="border-b border-black">
                    <td className="p-2 border-r border-black">Fecha de entrega de equipo: 
                       <Popover>
                        <PopoverTrigger asChild>
                          <Button variant={"outline"} className={cn("w-auto h-6 text-xs p-1 ml-1 font-normal", !fechaEntrega && "text-muted-foreground")}>
                            {fechaEntrega ? format(fechaEntrega, "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                            <CalendarIcon className="ml-2 h-3 w-3" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={fechaEntrega} onSelect={setFechaEntrega} initialFocus /></PopoverContent>
                      </Popover>
                    </td>
                    <td colSpan={2} className="p-2">
                      <div className="grid grid-cols-3 items-center">
                          <span className="col-span-1">Tiene Acta de responsabilidad de equipo:</span>
                          <div className="col-span-2 flex items-center gap-4">
                              <div className="flex items-center gap-2">
                                <Label htmlFor="acta-si">SI</Label>
                                <Checkbox id="acta-si" />
                              </div>
                              <div className="flex items-center gap-2">
                                <Label htmlFor="acta-no">NO</Label>
                                <Checkbox id="acta-no" />
                              </div>
                          </div>
                      </div>
                    </td>
                </tr>
                <tr>
                   <td className="p-2 border-r border-black">
                      Fecha y hora del evento que ocasionó el daño al equipo de cómputo:
                      <div className="flex items-center gap-1 mt-1">
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button variant={"outline"} className={cn("w-auto h-6 text-xs p-1 font-normal", !fechaEvento && "text-muted-foreground")}>
                                    {fechaEvento ? format(fechaEvento, "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                                    <CalendarIcon className="ml-2 h-3 w-3" />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={fechaEvento} onSelect={setFechaEvento} initialFocus /></PopoverContent>
                        </Popover>
                        <Input type="time" className="inline-block w-auto h-6 text-xs p-1" />
                      </div>
                   </td>
                   <td colSpan={2} className="p-2">Lugar donde ocurrió el evento: <Input className="inline-block w-auto h-6 text-xs p-1" /></td>
                </tr>
              </tbody>
            </table>
            
            <table className="w-full text-xs border-collapse border border-black">
              <thead>
                <tr className="border-b border-black bg-gray-100">
                  <th colSpan={2} className="p-2 text-left font-semibold">
                    Forma del evento:
                    <span className="font-normal"> Marque con una equis (x) la forma en que el trabajador manifiesta ocurrió el evento que ocasionó el daño al equipo de cómputo</span>
                  </th>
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
