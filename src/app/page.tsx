
"use client";

import React from 'react';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Save } from 'lucide-react';

export default function PreventiveMaintenancePage() {
  // TODO: Add state and handlers for form interactivity

  const TaskTableComponent = ({ title, tasks }: { title: string, tasks: string[] }) => {
    return (
      <section className="border p-3 md:p-4 rounded-md shadow-sm bg-white">
        {title && <h2 className="text-center font-semibold bg-gray-200 p-1.5 mb-2 rounded-sm text-sm">{title}</h2>}
        <div className="overflow-x-auto">
          <Table className="min-w-full">
            <TableHeader>
              <TableRow className="bg-gray-100 [&_th]:p-1 [&_th]:h-9">
                <TableHead className="border text-xs">Descripción</TableHead>
                <TableHead className="w-[70px] border text-center text-xs">APLICA</TableHead>
                <TableHead className="w-[70px] border text-center text-xs">NO APLICA</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tasks.map((task) => (
                <TableRow key={task} className="[&_td]:p-1 [&_td]:h-10">
                  <TableCell className="font-medium border text-xs">{task}</TableCell>
                  <TableCell className="border text-center"><Checkbox aria-label={`Aplica ${task}`} /></TableCell>
                  <TableCell className="border text-center"><Checkbox aria-label={`No aplica ${task}`} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>
    );
  };

  const TaskTable = React.useMemo(() => TaskTableComponent, []);


  return (
    <div className="min-h-screen bg-gray-50 p-2 sm:p-4 md:p-8 flex justify-center">
      <Card className="w-full max-w-5xl shadow-2xl rounded-lg">
        <CardHeader className="bg-gray-100 p-3 md:p-4 rounded-t-lg border-b">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <Image src="https://placehold.co/80x80.png" alt="Icontec Logo" width={50} height={50} className="object-contain" data-ai-hint="company logo" />
              <Image src="https://placehold.co/80x80.png" alt="IQNet Logo" width={50} height={50} className="object-contain" data-ai-hint="certification logo" />
            </div>
            <div className="text-right">
              <Image src="https://placehold.co/150x50.png" alt="Mutualser Logo" width={100} height={34} className="object-contain" data-ai-hint="company logo" />
              <p className="text-xs text-muted-foreground mt-1">Atención sin tanta vuelta</p>
            </div>
          </div>
          <div className="mt-3 md:mt-4 text-center">
            <p className="text-xs text-gray-500">SC-CER12220 CO-SC-CER12220</p>
            <h1 className="text-base sm:text-lg md:text-xl font-bold text-gray-800 bg-gray-300 p-2 mt-1 rounded-md">
              FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS
            </h1>
          </div>
        </CardHeader>
        <CardContent className="p-3 md:p-6 space-y-4 md:space-y-6">
          {/* Section 1: Date and User Info */}
          <section className="border p-3 md:p-4 rounded-md shadow-sm bg-white">
            <div className="grid grid-cols-1 md:grid-cols-7 gap-3 md:gap-4 items-end">
              <div className="md:col-span-2">
                <Label className="font-semibold text-sm">FECHA</Label>
                <div className="grid grid-cols-3 gap-2 border p-2 rounded-sm mt-1 bg-gray-50">
                  <div>
                    <Label htmlFor="ano" className="text-xs text-gray-600 block mb-0.5">AÑO</Label>
                    <Input id="ano" type="text" className="h-8 text-xs"/>
                  </div>
                  <div>
                    <Label htmlFor="mes" className="text-xs text-gray-600 block mb-0.5">MES</Label>
                    <Input id="mes" type="text" className="h-8 text-xs"/>
                  </div>
                  <div>
                    <Label htmlFor="dia" className="text-xs text-gray-600 block mb-0.5">DIA</Label>
                    <Input id="dia" type="text" className="h-8 text-xs"/>
                  </div>
                </div>
              </div>
              <div className="md:col-span-3">
                <Label htmlFor="nombreUsuario" className="text-xs text-gray-600 block mb-0.5">Nombre de Usuario:</Label>
                <Input id="nombreUsuario" type="text" className="h-8 text-xs"/>
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="cedula" className="text-xs text-gray-600 block mb-0.5">Cedula:</Label>
                <Input id="cedula" type="text" className="h-8 text-xs"/>
              </div>
              <div className="md:col-span-2 mt-2 md:mt-0">
                 <Label htmlFor="semestre" className="text-xs text-gray-600 block mb-0.5">Semestre:</Label>
                 <Input id="semestre" type="text" className="h-8 text-xs"/>
              </div>
               <div className="md:col-span-3 mt-2 md:mt-0">
                <Label htmlFor="cargo" className="text-xs text-gray-600 block mb-0.5">Cargo:</Label>
                <Input id="cargo" type="text" className="h-8 text-xs"/>
              </div>
               <div className="md:col-span-2 mt-2 md:mt-0">
                <Label htmlFor="nivel" className="text-xs text-gray-600 block mb-0.5">Nivel:</Label>
                <Input id="nivel" type="text" className="h-8 text-xs"/>
              </div>
              <div className="md:col-span-3 mt-2 md:mt-0">
                <Label htmlFor="sede" className="text-xs text-gray-600 block mb-0.5">Sede:</Label>
                <Input id="sede" type="text" className="h-8 text-xs"/>
              </div>
              <div className="md:col-span-2 mt-2 md:mt-0">
                <Label htmlFor="piso" className="text-xs text-gray-600 block mb-0.5">Piso:</Label>
                <Input id="piso" type="text" className="h-8 text-xs"/>
              </div>
              <div className="md:col-span-2 mt-2 md:mt-0">
                <Label htmlFor="tel" className="text-xs text-gray-600 block mb-0.5">Tel:</Label>
                <Input id="tel" type="text" className="h-8 text-xs"/>
              </div>
            </div>
          </section>

          {/* Section 2: Datos del Equipo y dispositivos */}
          <section className="border p-3 md:p-4 rounded-md shadow-sm bg-white">
            <h2 className="text-center font-semibold bg-gray-200 p-1.5 mb-2 rounded-sm text-sm">Datos del Equipo y dispositivos</h2>
            <div className="overflow-x-auto">
              <Table className="min-w-full">
                <TableBody>
                  {[
                    "ESCRITORIO", "MONITOR", "IMPRESORA", "ESCANER", "TELEFONO", "SWITCH", "ATRIL DIGITURNO", "PANTALLA"
                  ].map((item) => (
                    <TableRow key={item} className="[&_td]:p-1 [&_td]:h-9">
                      <TableCell className="font-medium border w-[130px] sm:w-[150px] text-xs bg-gray-50">{item}</TableCell>
                      <TableCell className="border">
                        <Label htmlFor={`modelo-${item}`} className="sr-only">Modelo {item}</Label>
                        <Input id={`modelo-${item}`} placeholder="Modelo" className="h-7 text-xs w-full"/>
                      </TableCell>
                      <TableCell className="border">
                        <Label htmlFor={`serial-${item}`} className="sr-only">Serial {item}</Label>
                        <Input id={`serial-${item}`} placeholder="Serial" className="h-7 text-xs w-full"/>
                      </TableCell>
                      <TableCell className="border">
                        <Label htmlFor={`placa-${item}`} className="sr-only">Placa {item}</Label>
                        <Input id={`placa-${item}`} placeholder="Placa" className="h-7 text-xs w-full"/>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </section>

          {/* Section 3: Componentes */}
          <section className="border p-3 md:p-4 rounded-md shadow-sm bg-white">
             <h2 className="text-center font-semibold bg-gray-200 p-1.5 mb-2 rounded-sm text-sm">Componentes</h2>
             <div className="overflow-x-auto">
              <Table className="min-w-full">
                <TableBody>
                  <TableRow className="[&_td]:p-1 [&_td]:h-9">
                    {["Disco", "Memoria", "Teclado", "Mouse", "Base", "Adaptador", "Otros"].map(comp => (
                      <React.Fragment key={comp}>
                        <TableCell className="font-medium border text-xs bg-gray-50 whitespace-nowrap">{comp}</TableCell>
                        <TableCell className="border text-center w-10">
                          <Checkbox id={`comp-${comp}`} aria-label={comp}/>
                        </TableCell>
                      </React.Fragment>
                    ))}
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </section>

          {/* Section 4: Novedad Encontrada */}
          <section className="border p-3 md:p-4 rounded-md shadow-sm bg-white">
            <Label htmlFor="novedad" className="font-semibold text-sm block bg-gray-200 p-1.5 rounded-sm">NOVEDAD ENCONTRADA</Label>
            <Textarea id="novedad" rows={2} className="mt-1 text-xs"/>
          </section>

          <TaskTable
            title="HARDWARE - SOFTWARE"
            tasks={[
              "MANTENIMIENTO PREVENTIVO EQUIPO DE COMPUTO (Limpieza de partes internas y externas)",
              "MANTENIMIENTO PREVENTIVO DISPOSITIVOS DIGITURNO (Limpieza de partes internas y externas pantalla, Atril)",
              "LIMPIEZA, AJUSTES, CONFIGURACION DE DISPOSITIVOS (limpieza externa de impresoras, scanner, configuraciones)",
              "MANTENIMIENTO Y LIMPIEZA LOGICA (limpieza de archivos temporales, cache de navegador, con APLICACIÓN DE TABLA DE HOMOGENIZACION)",
              "REVISION DE APLICACIONES (verificar que las aplicaciones instaladas son homogenizadas), no cumple desinstalar",
              "FUNCIONAMIENTO DE APLICACIONES (Consultar al usuario, verificar que los accesos estén funcionales)"
            ]}
          />
          
           <TaskTable
            title=""
            tasks={[
              "VALIDAR ANTIVIRUS (verificar en la consola DE ANTIVIRUS \"TABLA DE HOMOGENIZACION\" que se encuentre instalado - actualizado), no cumple instalar.",
              "ACTUALIZAR INVENTARIO (Validar que el equipo y dispositivos se encuentren registrados en el inventario)"
            ]}
          />

          <TaskTable
            title="CONECTIVIDAD - DATACENTER"
            tasks={[
              "VERIFICACION DE DISPOSITIVOS TELECOMUNICACIONES (Realizar revisión física de dispositivos de conexión Módems, transceivers, conexiones)"
            ]}
          />

          <TaskTable
            title="CAPACITACION Y ORIENTACION"
            tasks={[
              "CAPACITACION EN SEGURIDAD DE LA INFORMACION Y RESPALDO SEGURO DE DATOS ONEDRIVE",
              "EXPLICAR EL PROCEDIMIENTO DE CAMBIO DE CONTRASEÑAS EN LA HERRAMIENTA AUTOSERVICIO",
              "INFORMAR AL USUARIO LOS CANALES DE CONTACTO DE LA MESA DE SERVICIO Y COMO DEBE USAR JSM, SI TIENE ALGUNA DUDA E INQUIETUD.",
              "ACLARACIONES, DUDAS, PREGUNTAS (preguntar al usuario si tiene alguna inquietud con algún tema específico)"
            ]}
          />
          
          <TaskTable
            title="EVIDENCIAS"
            tasks={[
              "REGISTRO FOTOGRAFICO (evidencia fotográfica de toda la actividad realizada) ONEDRIVE",
              "REGISTRO ACTIVIDAD EN HERRAMIENTA DE PROYECTOS (Documentar y anexar formato checklist)",
              "Adjuntar formato firmado de viáticos"
            ]}
          />

          {/* Section 10: Observaciones */}
          <section className="border p-3 md:p-4 rounded-md shadow-sm bg-white">
            <Label htmlFor="observaciones" className="font-semibold text-sm block bg-gray-200 p-1.5 rounded-sm">OBSERVACIONES</Label>
            <Textarea id="observaciones" rows={2} className="mt-1 text-xs"/>
          </section>

          {/* Section 11: Signatures */}
          <section className="border p-3 md:p-4 rounded-md shadow-sm bg-white">
             <div className="overflow-x-auto">
              <Table className="min-w-full">
                  <TableHeader>
                      <TableRow className="bg-gray-100 [&_th]:p-1 [&_th]:h-9">
                          <TableHead className="border text-xs w-[150px] sm:w-[200px]"> </TableHead>
                          <TableHead className="border text-xs">Usuario</TableHead>
                          <TableHead className="border text-xs">Nombre</TableHead>
                          <TableHead className="border text-xs">Firma</TableHead>
                      </TableRow>
                  </TableHeader>
                  <TableBody>
                      <TableRow className="[&_td]:p-1 [&_td]:h-10">
                          <TableCell className="font-medium border text-xs bg-gray-50">Recibi a conformidad:</TableCell>
                          <TableCell className="border"><Input className="h-7 text-xs w-full"/></TableCell>
                          <TableCell className="border"><Input className="h-7 text-xs w-full"/></TableCell>
                          <TableCell className="border"><Input className="h-7 text-xs w-full"/></TableCell>
                      </TableRow>
                      <TableRow className="[&_td]:p-1 [&_td]:h-10">
                          <TableCell className="font-medium border text-xs bg-gray-50">Entrega a conformidad:</TableCell>
                          <TableCell className="border"><Input className="h-7 text-xs w-full"/></TableCell>
                          <TableCell className="border"><Input className="h-7 text-xs w-full"/></TableCell>
                          <TableCell className="border"><Input className="h-7 text-xs w-full"/></TableCell>
                      </TableRow>
                  </TableBody>
               </Table>
             </div>
          </section>
          
          <div className="flex justify-center mt-6">
            <Button>
              <Save className="mr-2 h-4 w-4" /> Guardar Acta
            </Button>
          </div>

          <div className="text-center text-xs text-blue-700 font-semibold mt-4 md:mt-6">
            <p>FOR-TIC-02 Versión 02(03) Aprobado 2019-09-27 | Aprueba: Junta Directiva</p>
          </div>

        </CardContent>
      </Card>
    </div>
  );
}

    