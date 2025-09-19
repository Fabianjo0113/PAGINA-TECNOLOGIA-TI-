
"use client";

import React from 'react';
import type { ViaticosData } from '@/lib/schema';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface ViaticosPreviewProps {
  data: Partial<ViaticosData>;
}

const formatCurrency = (value: number | undefined | null) => {
  if (value === undefined || value === null) return '$ 0';
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

export function ViaticosPreview({ data }: ViaticosPreviewProps) {
  const items = data.items || [];
  
  const totals = React.useMemo(() => {
    if (!items || !Array.isArray(items)) {
      return { transporteIntermunicipal: 0, transporteUrbano: 0, viaticoPernoctado: 0, viaticosSinPernoctar: 0, alimentacion: 0, total: 0 };
    }
    return items.reduce((acc, item) => {
      acc.transporteIntermunicipal += Number(item.transporteIntermunicipal) || 0;
      acc.transporteUrbano += Number(item.transporteUrbano) || 0;
      acc.viaticoPernoctado += Number(item.viaticoPernoctado) || 0;
      acc.viaticosSinPernoctar += Number(item.viaticosSinPernoctar) || 0;
      acc.alimentacion += Number(item.alimentacion) || 0;
      const rowTotal = (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernoctar) || 0) + (Number(item.alimentacion) || 0);
      acc.total += rowTotal;
      return acc;
    }, {
      transporteIntermunicipal: 0,
      transporteUrbano: 0,
      viaticoPernoctado: 0,
      viaticosSinPernoctar: 0,
      alimentacion: 0,
      total: 0,
    });
  }, [items]);

  return (
    <div className="bg-white rounded-xl shadow-md relative overflow-hidden border border-gray-300">
        <div className="p-4 space-y-2">
            <div className="flex justify-between items-start border-b border-black pb-2">
                <div className="text-xs">
                    <p className="font-bold">FORMATO DE SOLICITUD Y</p>
                    <p className="font-bold">AUTORIZACION DE VIATICOS</p>
                </div>
                <div className="text-center">
                    <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutualser Logo" width={140} height={40} className="object-contain" />
                </div>
                <div className="text-xs text-right">
                    <p>FOR-ADM-03</p>
                    <p>Versión 03</p>
                    <p>Aprobado 2022-05-13</p>
                </div>
            </div>
            <Table className="w-full border border-gray-400">
              <TableBody className="text-xs">
                 <TableRow>
                    <TableCell className="font-semibold p-1 border border-gray-400 w-1/6">REGIONAL:</TableCell>
                    <TableCell className="p-1 border border-gray-400 w-1/3">{data.regional}</TableCell>
                    <TableCell className="font-semibold p-1 border border-gray-400 w-1/6">CIUDAD/MUNICIPIO:</TableCell>
                    <TableCell className="p-1 border border-gray-400 w-1/3">{data.ciudadMunicipio}</TableCell>
                 </TableRow>
                 <TableRow><TableCell className="font-semibold p-1 border border-gray-400">Nombre del Trabajador:</TableCell><TableCell colSpan={3} className="p-1 border border-gray-400">{data.nombreTrabajador}</TableCell></TableRow>
                 <TableRow><TableCell className="font-semibold p-1 border border-gray-400">Documento de Identidad:</TableCell><TableCell colSpan={3} className="p-1 border border-gray-400">{data.documentoIdentidad}</TableCell></TableRow>
                 <TableRow><TableCell className="font-semibold p-1 border border-gray-400">Cargo:</TableCell><TableCell colSpan={3} className="p-1 border border-gray-400">{data.cargo}</TableCell></TableRow>
                 <TableRow><TableCell className="font-semibold p-1 border border-gray-400">Dependencia/área:</TableCell><TableCell colSpan={3} className="p-1 border border-gray-400">{data.dependencia}</TableCell></TableRow>
                 <TableRow><TableCell className="font-semibold p-1 border border-gray-400">Nombre superior inmediato:</TableCell><TableCell colSpan={3} className="p-1 border border-gray-400">{data.nombreSuperior}</TableCell></TableRow>
                 <TableRow><TableCell className="font-semibold align-top p-1 border border-gray-400">Descripcion</TableCell><TableCell colSpan={3} className="p-1 border border-gray-400 min-h-[50px] whitespace-pre-wrap">{data.descripcion}</TableCell></TableRow>
              </TableBody>
            </Table>
            
            <div className="border border-gray-400 rounded-md overflow-hidden text-xs">
                <Table>
                    <TableHeader>
                        <TableRow className="bg-gray-100 [&_th]:p-1 [&_th]:border-r [&_th]:border-gray-400 [&_th:last-child]:border-r-0 text-center font-semibold">
                            <TableHead>Fecha de salida</TableHead>
                            <TableHead>Fecha de retorno</TableHead>
                            <TableHead>Ciudad/Municipio Origen</TableHead>
                            <TableHead>Ciudad/Municipio Destino</TableHead>
                            <TableHead>Transporte Intermunicipal</TableHead>
                            <TableHead>Transporte Urbano</TableHead>
                            <TableHead>Viatico Pernoctado</TableHead>
                            <TableHead>Viaticos sin Pernoctar</TableHead>
                            <TableHead>Alimentación</TableHead>
                            <TableHead>Total</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {items.map((item, index) => {
                            const rowTotal = (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernoctar) || 0) + (Number(item.alimentacion) || 0);
                            return (
                                <TableRow key={index} className="[&_td]:p-1 [&_td]:border-r [&_td]:border-gray-400 [&_td:last-child]:border-r-0 text-center">
                                    <TableCell>{item.fechaSalida ? format(new Date(item.fechaSalida), 'P', { locale: es }) : ''}</TableCell>
                                    <TableCell>{item.fechaRetorno ? format(new Date(item.fechaRetorno), 'P', { locale: es }) : ''}</TableCell>
                                    <TableCell>{item.origen}</TableCell>
                                    <TableCell>{item.destino}</TableCell>
                                    <TableCell className="text-right">{formatCurrency(item.transporteIntermunicipal)}</TableCell>
                                    <TableCell className="text-right">{formatCurrency(item.transporteUrbano)}</TableCell>
                                    <TableCell className="text-right">{formatCurrency(item.viaticoPernoctado)}</TableCell>
                                    <TableCell className="text-right">{formatCurrency(item.viaticosSinPernoctar)}</TableCell>
                                    <TableCell className="text-right">{formatCurrency(item.alimentacion)}</TableCell>
                                    <TableCell className="font-bold text-right">{formatCurrency(rowTotal)}</TableCell>
                                </TableRow>
                            )
                        })}
                    </TableBody>
                    <TableFooter>
                        <TableRow className="bg-gray-100 font-bold [&_td]:p-1 [&_td]:border-r [&_td]:border-gray-400 [&_td:last-child]:border-r-0 text-right">
                             <TableCell colSpan={4} className="text-center">Total</TableCell>
                             <TableCell>{formatCurrency(totals.transporteIntermunicipal)}</TableCell>
                             <TableCell>{formatCurrency(totals.transporteUrbano)}</TableCell>
                             <TableCell>{formatCurrency(totals.viaticoPernoctado)}</TableCell>
                             <TableCell>{formatCurrency(totals.viaticosSinPernoctar)}</TableCell>
                             <TableCell>{formatCurrency(totals.alimentacion)}</TableCell>
                             <TableCell>{formatCurrency(totals.total)}</TableCell>
                        </TableRow>
                    </TableFooter>
                </Table>
            </div>
             <div className="border border-gray-400 rounded-md grid grid-cols-12 text-xs">
                <div className="col-span-2 border-r border-gray-400 p-1 font-bold">Valor en letras:</div>
                <div className="col-span-10 p-1 font-bold">{data.valorEnLetras}</div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 text-xs">
                <div className="border-t-2 border-black min-h-[100px] flex flex-col justify-between">
                     {data.firmaSolicitanteFirma ? (
                         <div className="flex items-center justify-center h-[70px] w-full">
                            <Image src={data.firmaSolicitanteFirma} alt="Firma Solicitante" width={150} height={70} className="object-contain" />
                         </div>
                    ) : <div className="h-[70px] w-full"></div>}
                    <p className="font-semibold text-center">{data.firmaSolicitanteNombre}</p>
                    <p className="font-semibold text-center">Nombre y Firma Solicitante</p>
                </div>
                <div className="border-t-2 border-black min-h-[100px] flex flex-col justify-between">
                    {data.firmaAutorizaFirma ? (
                         <div className="flex items-center justify-center h-[70px] w-full">
                           <Image src={data.firmaAutorizaFirma} alt="Firma Autoriza" width={150} height={70} className="object-contain" />
                         </div>
                    ) : <div className="h-[70px] w-full"></div>}
                    <p className="font-semibold text-center">{data.firmaAutorizaNombre}</p>
                    <p className="font-semibold text-center">Nombre y Firma de quien autoriza</p>
                </div>
            </div>
             <div className="flex justify-between items-center text-xs mt-2">
                <span>FOR-ADM-03 Versión 03 Aprobado 2022-05-13</span>
                <span>Aprobó: Junta Directiva</span>
            </div>
        </div>
         <div className="absolute top-1/2 -right-6 -translate-y-1/2 transform rotate-90 origin-center">
            <span className="text-sm font-bold text-gray-400 tracking-wider">VIGILADO Supersalud</span>
        </div>
    </div>
  );
}
