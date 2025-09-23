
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
      return { transporteIntermunicipal: 0, transporteUrbano: 0, viaticoPernoctado: 0, viaticosSinPernotar: 0, alimentacion: 0, total: 0 };
    }
    return items.reduce((acc, item) => {
      acc.transporteIntermunicipal += Number(item.transporteIntermunicipal) || 0;
      acc.transporteUrbano += Number(item.transporteUrbano) || 0;
      acc.viaticoPernoctado += Number(item.viaticoPernoctado) || 0;
      acc.viaticosSinPernotar += Number(item.viaticosSinPernotar) || 0;
      acc.alimentacion += Number(item.alimentacion) || 0;
      const rowTotal = (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0);
      acc.total += rowTotal;
      return acc;
    }, {
      transporteIntermunicipal: 0,
      transporteUrbano: 0,
      viaticoPernoctado: 0,
      viaticosSinPernotar: 0,
      alimentacion: 0,
      total: 0,
    });
  }, [items]);

  return (
    <div className="bg-white rounded-md p-4 text-[10px]/[12px] w-full mx-auto border border-gray-300">
        {/* Header */}
        <div className="w-full mb-2">
            <Image src="https://i.ibb.co/xtrs6S1G/ENCABEZADO-VIATICOS.png" alt="Encabezado de Viáticos" width={1200} height={150} className="w-full h-auto object-contain" />
        </div>

        {/* Header Info */}
        <div className="grid grid-cols-2 gap-px bg-black border border-black">
            <div className="bg-white">
                <table className="w-full text-xs">
                    <tbody>
                        <tr><td className="p-1 border-b border-black font-bold w-1/3">REGIONAL:</td><td className="p-1 border-b border-black">{data.regional}</td></tr>
                        <tr><td className="p-1 border-b border-black font-bold">CIUDAD/MUNICIPIO:</td><td className="p-1 border-b border-black">{data.ciudadMunicipio}</td></tr>
                        <tr><td className="p-1 font-bold">FECHA:</td><td className="p-1">{data.fecha ? new Date(data.fecha).toLocaleDateString('es-CO') : ''}</td></tr>
                    </tbody>
                </table>
            </div>
            <div className="bg-white text-center">
                <div className="p-1 border-b border-black font-bold text-sm">FORMATO SOLICITUD DE VIATICOS Y LEGALIZACION</div>
                <div className="p-1 text-sm">Consecutivo: <span className="font-bold">{data.consecutivo}</span></div>
            </div>
        </div>

        {/* General Info */}
        <div className="border-x border-b border-black text-xs">
          <div className="grid grid-cols-6 border-b border-black">
              <div className="p-1 font-semibold border-r border-black col-span-1">Nombre del trabajador:</div>
              <div className="p-1 col-span-5">{data.nombreTrabajador}</div>
          </div>
           <div className="grid grid-cols-6 border-b border-black">
              <div className="p-1 font-semibold border-r border-black col-span-1">Documento de identidad:</div>
              <div className="p-1 col-span-5">{data.documentoIdentidad}</div>
          </div>
          <div className="grid grid-cols-6 border-b border-black">
              <div className="p-1 font-semibold border-r border-black col-span-1">Cargo:</div>
              <div className="p-1 col-span-5">{data.cargo}</div>
          </div>
          <div className="grid grid-cols-6 border-b border-black">
              <div className="p-1 font-semibold border-r border-black col-span-1">Dependencia/area:</div>
              <div className="p-1 col-span-5">{data.dependencia}</div>
          </div>
          <div className="grid grid-cols-6 border-b border-black">
              <div className="p-1 font-semibold border-r border-black col-span-1">Nombre superior inmediato:</div>
              <div className="p-1 col-span-5">{data.nombreSuperior}</div>
          </div>
          <div className="grid grid-cols-6">
              <div className="p-1 font-semibold border-r border-black col-span-1">Descripcion:</div>
              <div className="p-1 col-span-5 min-h-[50px] align-top">{data.descripcion}</div>
          </div>
        </div>

        {/* Itinerary Table */}
        <div className="mt-2 text-xs overflow-x-auto">
          <Table className="border-collapse border border-black min-w-full">
              <TableHeader>
                  <TableRow className="bg-gray-100 text-center font-semibold [&_th]:p-1 [&_th]:border [&_th]:border-black">
                      <TableHead>Fecha de salida</TableHead>
                      <TableHead>Fecha de retorno</TableHead>
                      <TableHead>Origen</TableHead>
                      <TableHead>Destino</TableHead>
                      <TableHead>T. Intermunicipal</TableHead>
                      <TableHead>T. Urbano</TableHead>
                      <TableHead>V. Pernoctado</TableHead>
                      <TableHead>V. sin Pernotar</TableHead>
                      <TableHead>Alimentación</TableHead>
                      <TableHead>Total</TableHead>
                  </TableRow>
              </TableHeader>
              <TableBody>
                  {items.map((item, index) => {
                      const rowTotal = (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0);
                      return (
                          <TableRow key={index} className="[&_td]:p-1 [&_td]:border [&_td]:border-black text-center">
                              <TableCell>{item.fechaSalida ? format(new Date(item.fechaSalida), 'P', { locale: es }) : ''}</TableCell>
                              <TableCell>{item.fechaRetorno ? format(new Date(item.fechaRetorno), 'P', { locale: es }) : ''}</TableCell>
                              <TableCell>{item.origen}</TableCell>
                              <TableCell>{item.destino}</TableCell>
                              <TableCell className="text-right">{formatCurrency(item.transporteIntermunicipal)}</TableCell>
                              <TableCell className="text-right">{formatCurrency(item.transporteUrbano)}</TableCell>
                              <TableCell className="text-right">{formatCurrency(item.viaticoPernoctado)}</TableCell>
                              <TableCell className="text-right">{formatCurrency(item.viaticosSinPernotar)}</TableCell>
                              <TableCell className="text-right">{formatCurrency(item.alimentacion)}</TableCell>
                              <TableCell className="font-bold text-right">{formatCurrency(rowTotal)}</TableCell>
                          </TableRow>
                      )
                  })}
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
                       <TableCell>{formatCurrency(totals.viaticosSinPernotar)}</TableCell>
                       <TableCell>{formatCurrency(totals.alimentacion)}</TableCell>
                       <TableCell>{formatCurrency(totals.total)}</TableCell>
                  </TableRow>
              </TableFooter>
          </Table>
        </div>

        {/* Totals in words */}
        <div className="border-x border-b border-black text-xs grid grid-cols-6">
            <div className="p-1 border-r border-black font-semibold col-span-1">Valor en letras:</div>
            <div className="p-1 font-semibold col-span-5">{data.valorEnLetras}</div>
        </div>

        {/* Signatures */}
        <table className="w-full mt-4 text-xs">
          <tbody>
            <tr className="h-24 align-bottom">
              <td className="w-1/2 text-center align-bottom">
                  {data.firmaSolicitanteFirma && <Image src={data.firmaSolicitanteFirma} alt="Firma Solicitante" width={200} height={60} className="object-contain mx-auto" />}
              </td>
              <td className="w-1/2 text-center align-bottom">
                 {data.firmaAutorizaFirma && <Image src={data.firmaAutorizaFirma} alt="Firma Autoriza" width={200} height={60} className="object-contain mx-auto" />}
              </td>
            </tr>
            <tr>
              <td className="border-t border-black text-center font-semibold p-1">
                  {data.firmaSolicitanteNombre}<br/>Firma Solicitante
              </td>
              <td className="border-t border-black text-center font-semibold p-1">
                 {data.firmaAutorizaNombre}<br/>Firma de quien autoriza
              </td>
            </tr>
          </tbody>
        </table>

        {/* Footer Image */}
        <div className="w-full mt-4">
            <Image src="https://i.ibb.co/27PYMXbj/PIE-DE-PAGINA-VIATICOS.png" alt="Pie de página de viáticos" width={1200} height={50} className="w-full h-auto object-contain" />
        </div>
    </div>
  );
}
