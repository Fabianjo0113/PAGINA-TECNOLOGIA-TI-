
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
        <div className="flex justify-center items-center border-b border-gray-400">
            <Image 
                src="https://i.ibb.co/DZ4D1TL/ECABEZADO.png" 
                alt="Encabezado Viáticos" 
                width={1200}
                height={137}
                className="w-full object-contain"
            />
        </div>
        <div className="p-4 space-y-2">
            <Table className="w-full border border-gray-400">
              <TableHeader>
                <TableRow>
                  <TableHead colSpan={4} className="text-center font-bold text-base p-1 bg-gray-100">FORMATO DE VIATICOS Y TRANSPORTE</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-xs">
                <TableRow>
                  <TableCell className="font-semibold p-1 border border-gray-400">REGIONAL:</TableCell>
                  <TableCell className="p-1 border border-gray-400">{data.regional}</TableCell>
                  <TableCell className="font-semibold p-1 border border-gray-400">CIUDAD/MUNICIPIO:</TableCell>
                  <TableCell className="p-1 border border-gray-400">{data.ciudadMunicipio}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-semibold p-1 border border-gray-400">FECHA:</TableCell>
                  <TableCell colSpan={3} className="p-1 border border-gray-400">{data.fecha ? format(new Date(data.fecha), 'PPP', { locale: es }) : ''}</TableCell>
                </TableRow>
                 <TableRow><TableCell className="font-semibold p-1 border border-gray-400">Nombre del Trabajador:</TableCell><TableCell colSpan={3} className="p-1 border border-gray-400">{data.nombreTrabajador}</TableCell></TableRow>
                 <TableRow><TableCell className="font-semibold p-1 border border-gray-400">Documento de Identidad:</TableCell><TableCell colSpan={3} className="p-1 border border-gray-400">{data.documentoIdentidad}</TableCell></TableRow>
                 <TableRow><TableCell className="font-semibold p-1 border border-gray-400">Cargo:</TableCell><TableCell colSpan={3} className="p-1 border border-gray-400">{data.cargo}</TableCell></TableRow>
                 <TableRow><TableCell className="font-semibold p-1 border border-gray-400">Dependencia/área:</TableCell><TableCell colSpan={3} className="p-1 border border-gray-400">{data.dependencia}</TableCell></TableRow>
                 <TableRow><TableCell className="font-semibold p-1 border border-gray-400">Nombre superior inmediato:</TableCell><TableCell colSpan={3} className="p-1 border border-gray-400">{data.nombreSuperior}</TableCell></TableRow>
                 <TableRow><TableCell className="font-semibold p-1 border border-gray-400">Cargo del Superior:</TableCell><TableCell colSpan={3} className="p-1 border border-gray-400">{data.cargoSuperior}</TableCell></TableRow>
                 <TableRow><TableCell className="font-semibold align-top p-1 border border-gray-400">Descripcion</TableCell><TableCell colSpan={3} className="p-1 border border-gray-400 min-h-[50px] whitespace-pre-wrap">{data.descripcion}</TableCell></TableRow>
              </TableBody>
            </Table>
            
            <div className="border border-gray-400 rounded-md overflow-hidden text-xs">
                <Table>
                    <TableHeader>
                        <TableRow className="bg-gray-100 [&_th]:p-1 [&_th]:border-r [&_th]:border-gray-400 [&_th:last-child]:border-r-0 text-center font-semibold">
                            <TableHead>Fecha de salida</TableHead>
                            <TableHead>Fecha de retorno</TableHead>
                            <TableHead>Origen</TableHead>
                            <TableHead>Destino</TableHead>
                            <TableHead>T. Interm.</TableHead>
                            <TableHead>T. Urbano</TableHead>
                            <TableHead>V. Pernoctado</TableHead>
                            <TableHead>V. sin Pernoctar</TableHead>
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
                <div className="border border-gray-400 rounded-md p-2 space-y-2 min-h-[150px]">
                    {data.firmaSolicitanteFirma ? (
                         <div className="flex items-center justify-center h-[100px] w-full rounded-md">
                            <Image src={data.firmaSolicitanteFirma} alt="Firma Solicitante" width={200} height={100} className="object-contain" />
                         </div>
                    ) : <div className="h-[100px] w-full rounded-md"></div>}
                    <div className="border-t border-gray-400 pt-1">
                      <p className="font-semibold">Nombre y Firma Solicitante:</p>
                      <p>{data.firmaSolicitanteNombre}</p>
                    </div>
                </div>
                <div className="border border-gray-400 rounded-md p-2 space-y-2 min-h-[150px]">
                    {data.firmaAutorizaFirma ? (
                         <div className="flex items-center justify-center h-[100px] w-full rounded-md">
                           <Image src={data.firmaAutorizaFirma} alt="Firma Autoriza" width={200} height={100} className="object-contain" />
                         </div>
                    ) : <div className="h-[100px] w-full rounded-md"></div>}
                    <div className="border-t border-gray-400 pt-1">
                      <p className="font-semibold">Nombre y Firma de quien autoriza:</p>
                      <p>{data.firmaAutorizaNombre}</p>
                    </div>
                </div>
            </div>
        </div>
        <div className="flex justify-center items-center border-t border-gray-400">
          <Image 
            src="https://i.ibb.co/4w1zvJKL/pie-de-pagina.png" 
            alt="Pie de página" 
            width={1200}
            height={60}
            className="w-full object-contain"
          />
        </div>
    </div>
  );
}
