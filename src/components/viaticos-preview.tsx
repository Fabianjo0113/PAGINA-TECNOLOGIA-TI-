
"use client";

import React from 'react';
import type { ViaticosData } from '@/lib/schema';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter as TableFoot } from "@/components/ui/table";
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
            <Image src="https://i.ibb.co/gMPKRrc7/ECABEZADO-TABLA-DE-VIATICOS.png" alt="Encabezado de Viáticos" width={1200} height={150} className="w-full h-auto object-contain" />
        </div>

        {/* Header Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-black border border-black text-xs">
            <div className="p-1 bg-white"><span className="font-bold">REGIONAL:</span> {data.regional}</div>
            <div className="p-1 bg-white"><span className="font-bold">CIUDAD/MUNICIPIO:</span> {data.ciudadMunicipio}</div>
            <div className="p-1 bg-white"><span className="font-bold">FECHA:</span> {data.fecha ? new Date(data.fecha).toLocaleDateString('es-CO') : ''}</div>
        </div>

        {/* General Info */}
        <div className="border-x border-b border-black text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 border-b border-black">
              <div className="p-1 border-r border-black"><span className="font-semibold">Nombre del trabajador:</span> {data.nombreTrabajador}</div>
              <div className="p-1"><span className="font-semibold">Documento de identidad:</span> {data.documentoIdentidad}</div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 border-b border-black">
              <div className="p-1 border-r border-black"><span className="font-semibold">Cargo:</span> {data.cargo}</div>
              <div className="p-1"><span className="font-semibold">Dependencia/área:</span> {data.dependencia}</div>
          </div>
          <div className="border-b border-black">
              <div className="p-1"><span className="font-semibold">Nombre superior inmediato:</span> {data.nombreSuperior}</div>
          </div>
          <div>
              <div className="p-1 font-semibold border-b border-black">Descripción:</div>
              <div className="p-1 min-h-[50px] align-top">{data.descripcion}</div>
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
              <TableFoot>
                  <TableRow className="bg-gray-100 font-bold [&_td]:p-1 [&_td]:border [&_td]:border-black text-right">
                       <TableCell colSpan={4} className="text-center">Total</TableCell>
                       <TableCell>{formatCurrency(totals.transporteIntermunicipal)}</TableCell>
                       <TableCell>{formatCurrency(totals.transporteUrbano)}</TableCell>
                       <TableCell>{formatCurrency(totals.viaticoPernoctado)}</TableCell>
                       <TableCell>{formatCurrency(totals.viaticosSinPernotar)}</TableCell>
                       <TableCell>{formatCurrency(totals.alimentacion)}</TableCell>
                       <TableCell>{formatCurrency(totals.total)}</TableCell>
                  </TableRow>
              </TableFoot>
          </Table>
        </div>

        {/* Totals in words */}
        <div className="border-x border-b border-black text-xs">
            <div className="p-1"><span className="font-semibold">Valor en letras:</span> {data.valorEnLetras}</div>
        </div>

        {/* Signatures */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <div className="text-center border border-black p-2">
                <div className="w-full min-h-[80px] flex items-center justify-center">
                    {data.firmaSolicitanteFirma && <Image src={data.firmaSolicitanteFirma} alt="Firma Solicitante" width={200} height={60} className="object-contain mx-auto" />}
                </div>
                <p className="mt-2 border-t border-black pt-1">{data.firmaSolicitanteNombre}</p>
                <p className="font-bold">Firma Solicitante</p>
            </div>
            <div className="text-center border border-black p-2">
                <div className="w-full min-h-[80px] flex items-center justify-center">
                    {data.firmaAutorizaFirma && <Image src={data.firmaAutorizaFirma} alt="Firma Autoriza" width={200} height={60} className="object-contain mx-auto" />}
                </div>
                <p className="mt-2 border-t border-black pt-1">{data.firmaAutorizaNombre}</p>
                <p className="font-bold">Firma de quien autoriza</p>
            </div>
        </div>

        {/* Footer Image */}
        <div className="w-full mt-4">
            <Image src="https://i.ibb.co/3yZHWdwP/PIE-DE-PAGINA-VIATICOS.png" alt="Pie de página de viáticos" width={1200} height={50} className="w-full h-auto object-contain" />
        </div>
    </div>
  );
}
