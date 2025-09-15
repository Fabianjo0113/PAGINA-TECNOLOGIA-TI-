
"use client";

import React from 'react';
import type { PrestamoEquipoData } from '@/lib/schema';
import Image from 'next/image';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';

interface PrestamoPreviewProps {
  data: Partial<PrestamoEquipoData>;
}

const formatDate = (date: Date | string | undefined) => {
    if (!date) return '';
    return format(new Date(date), 'PPP', { locale: es });
}

export function PrestamoPreview({ data }: PrestamoPreviewProps) {
    const renderCheckboxList = (title: string, items: { [key: string]: boolean | undefined } | undefined) => {
        if (!items) return null;
        const selectedItems = Object.entries(items)
            .filter(([, value]) => value)
            .map(([key]) => {
                if (key === 'cuales' || key === 'serial') return null;
                return `[X] ${key.replace(/([A-Z])/g, ' $1').toLowerCase()}`;
            }).filter(Boolean);

        return (
            <div className="space-y-1">
                <h4 className="font-semibold text-center mb-1">{title}</h4>
                <div className="flex flex-wrap gap-x-2">
                    {selectedItems.map((item, index) => <span key={index}>{item}</span>)}
                </div>
                 {(items.cuales || items.serial) && (
                    <div className="mt-1 text-xxs grid grid-cols-2 gap-x-2">
                        {items.cuales && <p><span className="font-bold">Cuales:</span> {items.cuales}</p>}
                        {items.serial && <p><span className="font-bold">Serial:</span> {items.serial}</p>}
                    </div>
                )}
            </div>
        );
    };
    
    const renderDeviceTable = () => {
        const validDevices = data.equipos?.filter(d => d.selected) || [];
        if (validDevices.length === 0) return null;

        return (
            <div className="space-y-1">
                <h4 className="font-semibold">Equipos Solicitados</h4>
                <Table className="border">
                    <TableHeader>
                        <TableRow className="bg-gray-100 text-xxs">
                            <TableHead className="p-1 border-r">Tipo</TableHead>
                            <TableHead className="p-1 border-r text-center">Cantidad</TableHead>
                            <TableHead className="p-1">Accesorios</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {validDevices.map((device, index) => (
                            <TableRow key={index} className="text-xxs">
                                <TableCell className="p-1 border-r">{device.tipo}</TableCell>
                                <TableCell className="p-1 border-r text-center">{device.cantidad}</TableCell>
                                <TableCell className="p-1">{device.accesorios}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        );
    };
    
    const renderDeliveredEquipmentTable = () => {
        if (!data.equiposEntregados || data.equiposEntregados.length === 0) return null;
        return (
            <div className="mt-2">
                <h4 className="font-bold text-center bg-gray-100 p-1 border-y border-black">Equipos Entregados</h4>
                <Table className="border border-black">
                    <TableHeader>
                        <TableRow className="text-xxs bg-gray-100">
                            <TableHead className="p-1 border-r border-black">Tipo</TableHead>
                            <TableHead className="p-1 border-r border-black">Marca</TableHead>
                            <TableHead className="p-1 border-r border-black">Modelo</TableHead>
                            <TableHead className="p-1 border-r border-black">Serial</TableHead>
                            <TableHead className="p-1">Placa</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {data.equiposEntregados.map((eq, index) => (
                            <TableRow key={index} className="text-xxs">
                                <TableCell className="p-1 border-r border-black">{eq.tipo}</TableCell>
                                <TableCell className="p-1 border-r border-black">{eq.marca}</TableCell>
                                <TableCell className="p-1 border-r border-black">{eq.modelo}</TableCell>
                                <TableCell className="p-1 border-r border-black">{eq.serial}</TableCell>
                                <TableCell className="p-1">{eq.placa}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        )
    }


  return (
    <div className="bg-white rounded-lg shadow-md p-4 border border-gray-300 text-[10px]/[12px]">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-black pb-1">
            <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Logo" width={140} height={40} className="object-contain" />
            <div className="text-right">
                <p className="font-bold">FORMATO SOLICITUD DE PRESTAMO DE EQUIPOS TECNOLOGICOS</p>
                <p className="text-xxs">SC-CER812220 CO-SC-CER812220</p>
            </div>
            <p className="font-bold text-lg">{data.consecutivo}</p>
        </div>

        {/* User Info */}
        <div className="grid grid-cols-4 gap-x-2 border-b border-black mt-1">
            <div className="col-span-1 p-1"><span className="font-bold">FECHA PRESTAMO:</span> {formatDate(data.fechaPrestamo)}</div>
            <div className="col-span-1 p-1"><span className="font-bold">FECHA DEVOLUCION:</span> {formatDate(data.fechaDevolucion)}</div>
            <div className="col-span-2 p-1"><span className="font-bold">CASO ZONA TIC:</span> {data.casoZonaTic}</div>
        </div>
         <div className="grid grid-cols-4 gap-x-2 border-b border-black">
            <div className="col-span-2 p-1"><span className="font-bold">USUARIO SOLICITANTE:</span> {data.usuarioSolicitante}</div>
            <div className="col-span-2 p-1"><span className="font-bold">CARGO:</span> {data.cargo}</div>
        </div>
        <div className="grid grid-cols-4 gap-x-2 border-b border-black">
            <div className="col-span-2 p-1"><span className="font-bold">USUARIO RESPONSABLE:</span> {data.usuarioResponsable}</div>
            <div className="col-span-2 p-1"><span className="font-bold">AREA:</span> {data.area}</div>
        </div>
        <div className="grid grid-cols-4 gap-x-2 border-b border-black">
            <div className="col-span-1 p-1"><span className="font-bold">SEDE:</span> {data.sede}</div>
            <div className="col-span-1 p-1"><span className="font-bold">PUESTO:</span> {data.puesto}</div>
            <div className="col-span-1 p-1"><span className="font-bold">PISO:</span> {data.piso}</div>
            <div className="col-span-1 p-1"><span className="font-bold">TEL:</span> {data.tel}</div>
        </div>

        {/* Devices */}
        <div className="mt-1 space-y-1">
            {renderDeviceTable()}
        </div>

        {renderDeliveredEquipmentTable()}
        
        {/* Other Devices & Scenario */}
        <div className="mt-1 grid grid-cols-2 gap-2">
            <div className="space-y-1">
              {renderCheckboxList("Otros Dispositivos", data.otrosDispositivos)}
            </div>
             <div>
              {renderCheckboxList("Escenario del Préstamo", data.escenarioPrestamo)}
            </div>
        </div>

        {/* Observations */}
        <div className="mt-1 border border-black">
            <p className="p-1"><span className="font-bold">OBSERVACIONES PRESTAMO:</span> {data.observacionesPrestamo}</p>
        </div>
        <div className="mt-1 border border-black">
            <p className="p-1"><span className="font-bold">OBSERVACIONES DEVOLUCION:</span> {data.observacionesDevolucion}</p>
        </div>

        {/* Signatures */}
        <div className="mt-2 grid grid-cols-2 gap-2 text-center">
            <div className="border border-black">
                <div className="h-20 flex items-center justify-center">
                    {data.datosFuncionario?.entrega?.firma && <Image src={data.datosFuncionario.entrega.firma} alt="Firma Entrega" width={150} height={75} className="object-contain"/>}
                </div>
                <p className="border-t border-black p-1">{data.datosFuncionario?.entrega?.nombre}</p>
                <p className="border-t border-black p-1 font-bold">Funcionario que entrega</p>
            </div>
            <div className="border border-black">
                 <div className="h-20 flex items-center justify-center">
                    {data.datosFuncionario?.recibe?.firma && <Image src={data.datosFuncionario.recibe.firma} alt="Firma Recibe" width={150} height={75} className="object-contain"/>}
                </div>
                <p className="border-t border-black p-1">{data.datosFuncionario?.recibe?.nombre}</p>
                <p className="border-t border-black p-1 font-bold">Funcionario que recibe</p>
            </div>
        </div>

        {/* Footer */}
        <p className="text-center text-xxs mt-2">
            NOTA: Al firmar la presente solicitud usted se hace responsable de las políticas de la seguridad de la información con el manejo de la información y cuidado de los equipos tecnológicos de la organización
        </p>
    </div>
  );
}
