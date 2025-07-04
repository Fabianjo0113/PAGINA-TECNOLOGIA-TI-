"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Save } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon } from 'lucide-react';
import { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export default function NuevoEquipoPage() {
  const [fechaCompra, setFechaCompra] = useState<Date>();
  const [fechaGarantia, setFechaGarantia] = useState<Date>();

  return (
    <div className="w-full space-y-6">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Agregar Nuevo Equipo al Inventario</h1>
        <Button asChild variant="outline">
          <Link href="/inventario">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Inventario
          </Link>
        </Button>
      </div>

      <form className="space-y-6">
        {/* Información Principal */}
        <Card>
          <CardHeader>
            <CardTitle>Información Principal del Equipo</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="space-y-2">
              <Label htmlFor="nombreEquipo">Nombre del Equipo</Label>
              <Input id="nombreEquipo" placeholder="Ej: PC de escritorio Dell Optiplex" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="activoFijo">Activo Fijo</Label>
              <Input id="activoFijo" placeholder="Número de activo fijo" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="numeroSerie">Número de Serie</Label>
              <Input id="numeroSerie" placeholder="Número de serie del equipo" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="modelo">Modelo</Label>
              <Input id="modelo" placeholder="Modelo específico del equipo" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="marca">Marca</Label>
              <Input id="marca" placeholder="Ej: Dell, HP, Lenovo" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tipoEquipo">Tipo de Equipo</Label>
              <Select>
                <SelectTrigger id="tipoEquipo">
                  <SelectValue placeholder="Seleccionar tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="computador">Computador</SelectItem>
                  <SelectItem value="portatil">Portátil</SelectItem>
                  <SelectItem value="impresora">Impresora</SelectItem>
                  <SelectItem value="escaner">Escáner</SelectItem>
                  <SelectItem value="monitor">Monitor</SelectItem>
                  <SelectItem value="telefono_ip">Teléfono IP</SelectItem>
                  <SelectItem value="otro">Otro</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="estado">Estado</Label>
              <Select>
                <SelectTrigger id="estado">
                  <SelectValue placeholder="Seleccionar estado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="nuevo">Nuevo</SelectItem>
                  <SelectItem value="bueno">Bueno</SelectItem>
                  <SelectItem value="regular">Regular</SelectItem>
                  <SelectItem value="malo">Malo</SelectItem>
                  <SelectItem value="en_reparacion">En Reparación</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center space-x-2 pt-6">
              <Switch id="enServicio" />
              <Label htmlFor="enServicio">¿Está en servicio?</Label>
            </div>
          </CardContent>
        </Card>

        {/* Información de Asignación */}
        <Card>
          <CardHeader>
            <CardTitle>Información de Asignación</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="space-y-2">
              <Label htmlFor="responsable">Responsable</Label>
              <Input id="responsable" placeholder="Nombre del responsable" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cedula">Cédula</Label>
              <Input id="cedula" placeholder="Cédula del responsable" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cargo">Cargo</Label>
              <Input id="cargo" placeholder="Cargo del responsable" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="regional">Regional</Label>
              <Input id="regional" placeholder="Ej: Atlántico, Bolívar" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ubicacion">Ubicación</Label>
              <Input id="ubicacion" placeholder="Sede o área específica" />
            </div>
          </CardContent>
        </Card>

        {/* Información de Compra */}
        <Card>
          <CardHeader>
            <CardTitle>Información de Compra</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="space-y-2">
              <Label htmlFor="precioCompra">Precio de Compra</Label>
              <Input id="precioCompra" type="number" placeholder="0.00" />
            </div>
            <div className="space-y-2">
              <Label>Fecha de Compra</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant={"outline"} className="w-full justify-start text-left font-normal">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {fechaCompra ? format(fechaCompra, "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar mode="single" selected={fechaCompra} onSelect={setFechaCompra} initialFocus />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-2">
              <Label>Fecha de Garantía</Label>
               <Popover>
                <PopoverTrigger asChild>
                  <Button variant={"outline"} className="w-full justify-start text-left font-normal">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {fechaGarantia ? format(fechaGarantia, "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar mode="single" selected={fechaGarantia} onSelect={setFechaGarantia} initialFocus />
                </PopoverContent>
              </Popover>
            </div>
          </CardContent>
        </Card>

        {/* Dispositivos Asociados */}
        <Card>
          <CardHeader>
            <CardTitle>Dispositivos Asociados</CardTitle>
            <CardDescription>Información de periféricos vinculados al equipo principal.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Monitor */}
            <div className="space-y-4 p-4 border rounded-lg">
              <h3 className="font-semibold">Monitor</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="monitorPlaca">Placa</Label>
                  <Input id="monitorPlaca" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="monitorSerial">Serial</Label>
                  <Input id="monitorSerial" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="monitorMarcaModelo">Marca/Modelo</Label>
                  <Input id="monitorMarcaModelo" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="monitorEstado">Estado</Label>
                   <Select>
                      <SelectTrigger id="monitorEstado">
                        <SelectValue placeholder="Estado" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="n/a">N/A</SelectItem>
                        <SelectItem value="bueno">Bueno</SelectItem>
                        <SelectItem value="regular">Regular</SelectItem>
                        <SelectItem value="malo">Malo</SelectItem>
                      </SelectContent>
                    </Select>
                </div>
              </div>
            </div>
            {/* Impresora */}
            <div className="space-y-4 p-4 border rounded-lg">
                <h3 className="font-semibold">Impresora</h3>
                 <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="space-y-2"><Label htmlFor="impresoraPlaca">Placa</Label><Input id="impresoraPlaca"/></div>
                    <div className="space-y-2"><Label htmlFor="impresoraSerial">Serial</Label><Input id="impresoraSerial"/></div>
                    <div className="space-y-2"><Label htmlFor="impresoraMarcaModelo">Marca/Modelo</Label><Input id="impresoraMarcaModelo"/></div>
                    <div className="space-y-2"><Label htmlFor="impresoraEstado">Estado</Label>
                        <Select><SelectTrigger id="impresoraEstado"><SelectValue placeholder="Estado"/></SelectTrigger>
                            <SelectContent><SelectItem value="n/a">N/A</SelectItem><SelectItem value="bueno">Bueno</SelectItem><SelectItem value="regular">Regular</SelectItem><SelectItem value="malo">Malo</SelectItem></SelectContent>
                        </Select>
                    </div>
                 </div>
            </div>
            {/* Escáner */}
            <div className="space-y-4 p-4 border rounded-lg">
                <h3 className="font-semibold">Escáner</h3>
                 <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="space-y-2"><Label htmlFor="escanerPlaca">Placa</Label><Input id="escanerPlaca"/></div>
                    <div className="space-y-2"><Label htmlFor="escanerSerial">Serial</Label><Input id="escanerSerial"/></div>
                    <div className="space-y-2"><Label htmlFor="escanerMarcaModelo">Marca/Modelo</Label><Input id="escanerMarcaModelo"/></div>
                    <div className="space-y-2"><Label htmlFor="escanerEstado">Estado</Label>
                        <Select><SelectTrigger id="escanerEstado"><SelectValue placeholder="Estado"/></SelectTrigger>
                            <SelectContent><SelectItem value="n/a">N/A</SelectItem><SelectItem value="bueno">Bueno</SelectItem><SelectItem value="regular">Regular</SelectItem><SelectItem value="malo">Malo</SelectItem></SelectContent>
                        </Select>
                    </div>
                 </div>
            </div>
            {/* Teléfono IP */}
            <div className="space-y-4 p-4 border rounded-lg">
                <h3 className="font-semibold">Teléfono IP</h3>
                 <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="space-y-2"><Label htmlFor="telefonoIpPlaca">Placa</Label><Input id="telefonoIpPlaca"/></div>
                    <div className="space-y-2"><Label htmlFor="telefonoIpSerial">Serial</Label><Input id="telefonoIpSerial"/></div>
                    <div className="space-y-2"><Label htmlFor="telefonoIpMarcaModelo">Marca/Modelo</Label><Input id="telefonoIpMarcaModelo"/></div>
                    <div className="space-y-2"><Label htmlFor="telefonoIpEstado">Estado</Label>
                        <Select><SelectTrigger id="telefonoIpEstado"><SelectValue placeholder="Estado"/></SelectTrigger>
                            <SelectContent><SelectItem value="n/a">N/A</SelectItem><SelectItem value="bueno">Bueno</SelectItem><SelectItem value="regular">Regular</SelectItem><SelectItem value="malo">Malo</SelectItem></SelectContent>
                        </Select>
                    </div>
                 </div>
            </div>
            {/* Otro Dispositivo */}
            <div className="space-y-4 p-4 border rounded-lg">
                <h3 className="font-semibold">Otro Dispositivo</h3>
                 <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="space-y-2"><Label htmlFor="otroPlaca">Placa</Label><Input id="otroPlaca"/></div>
                    <div className="space-y-2"><Label htmlFor="otroSerial">Serial</Label><Input id="otroSerial"/></div>
                    <div className="space-y-2"><Label htmlFor="otroMarcaModelo">Marca/Modelo</Label><Input id="otroMarcaModelo"/></div>
                    <div className="space-y-2"><Label htmlFor="otroEstado">Estado</Label>
                        <Select><SelectTrigger id="otroEstado"><SelectValue placeholder="Estado"/></SelectTrigger>
                            <SelectContent><SelectItem value="n/a">N/A</SelectItem><SelectItem value="bueno">Bueno</SelectItem><SelectItem value="regular">Regular</SelectItem><SelectItem value="malo">Malo</SelectItem></SelectContent>
                        </Select>
                    </div>
                 </div>
            </div>
          </CardContent>
        </Card>
        
        <div className="flex justify-end">
          <Button type="submit">
            <Save className="mr-2 h-4 w-4" />
            Guardar Equipo
          </Button>
        </div>
      </form>
    </div>
  );
}
