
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
    <div className="bg-white rounded-md shadow-md p-4 border border-gray-300 text-[10px]/[12px] w-full max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center font-bold text-base mb-2">
            FORMATO DE TRANSPORTES Y VIATICOS
        </div>

        {/* General Info */}
        <table className="w-full border-collapse border border-black text-xs">
            <tbody>
                <tr>
                    <td className="border p-1 w-[15%] font-semibold">REGIONAL:</td>
                    <td className="border p-1 w-[35%]">{data.regional}</td>
                    <td className="border p-1 w-[15%] font-semibold">CIUDAD/MUNICIPIO:</td>
                    <td className="border p-1 w-[20%]">{data.ciudadMunicipio}</td>
                    <td className="border p-1 w-[15%] font-semibold">FECHA:</td>
                    <td className="border p-1 w-[15%]">{data.fecha ? format(new Date(data.fecha), 'P', { locale: es }) : ''}</td>
                </tr>
                <tr>
                    <td className="border p-1 font-semibold">Nombre del trabajador:</td>
                    <td colSpan={5} className="border p-1">{data.nombreTrabajador}</td>
                </tr>
                <tr>
                    <td className="border p-1 font-semibold">Documento de identidad:</td>
                    <td colSpan={5} className="border p-1">{data.documentoIdentidad}</td>
                </tr>
                 <tr>
                    <td className="border p-1 font-semibold">Cargo:</td>
                    <td colSpan={5} className="border p-1">{data.cargo}</td>
                </tr>
                 <tr>
                    <td className="border p-1 font-semibold">Dependencia/area:</td>
                    <td colSpan={5} className="border p-1">{data.dependencia}</td>
                </tr>
                 <tr>
                    <td className="border p-1 font-semibold">Nombre superior inmediato:</td>
                    <td colSpan={5} className="border p-1">{data.nombreSuperior}</td>
                </tr>
                 <tr>
                    <td className="border p-1 font-semibold">Descripcion:</td>
                    <td colSpan={5} className="border p-1 min-h-[50px] align-top">{data.descripcion}</td>
                </tr>
            </tbody>
        </table>

        {/* Itinerary Table */}
        <div className="mt-2 text-xs">
          <Table className="border-collapse border border-black">
              <TableHeader>
                  <TableRow className="bg-gray-100 text-center font-semibold [&_th]:p-1 [&_th]:border [&_th]:border-black">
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
                          <TableRow key={index} className="[&_td]:p-1 [&_td]:border [&_td]:border-black text-center">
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
                  {/* Add empty rows if less than 5 items */}
                  {Array.from({ length: Math.max(0, 5 - items.length) }).map((_, i) => (
                      <TableRow key={`empty-${i}`} className="h-6 [&_td]:border [&_td]:border-black">
                          {Array.from({ length: 10 }).map((_, j) => <TableCell key={j}></TableCell>)}
                      </TableRow>
                  ))}
              </TableBody>
              <TableFooter>
                  <TableRow className="bg-gray-100 font-bold [&_td]:p-1 [&_td]:border [&_td]:border-black text-right">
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

        {/* Totals in words */}
        <table className="w-full border-collapse border-l border-r border-b border-black text-xs">
          <tbody>
            <tr>
              <td className="p-1 border-r border-black w-1/5 font-semibold">Valor en letras:</td>
              <td className="p-1 font-semibold">{data.valorEnLetras}</td>
            </tr>
          </tbody>
        </table>

        {/* Signatures */}
        <table className="w-full mt-4 text-xs">
          <tbody>
            <tr className="h-20 align-bottom">
              <td className="w-1/2 text-center">
                  {data.firmaSolicitanteFirma && <Image src={data.firmaSolicitanteFirma} alt="Firma Solicitante" width={150} height={50} className="object-contain mx-auto" />}
              </td>
              <td className="w-1/2 text-center">
                 {data.firmaAutorizaFirma && <Image src={data.firmaAutorizaFirma} alt="Firma Autoriza" width={150} height={50} className="object-contain mx-auto" />}
              </td>
            </tr>
            <tr>
              <td className="border-t border-black text-center font-semibold p-1">Nombre y Firma Solicitante</td>
              <td className="border-t border-black text-center font-semibold p-1">Nombre y Firma de quien autoriza</td>
            </tr>
          </tbody>
        </table>
    </div>
  );
}
