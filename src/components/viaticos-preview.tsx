
"use client";

import React from 'react';
import type { ViaticosData } from '@/lib/schema';
import Image from 'next/image';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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
    <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 border border-gray-300 text-[8px]/[10px] w-full max-w-5xl mx-auto printable-area relative">
      {/* Header */}
       <div className="relative w-full mb-2">
          <Image src="https://i.ibb.co/gMPKRrc7/ECABEZADO-TABLA-DE-VIATICOS.png" alt="Encabezado de Viáticos" width={1200} height={200} className="w-full h-auto" />
          <div className="absolute top-[55%] left-10 -translate-y-1/2">
            <h1 className="text-xl font-bold text-black" style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.5)' }}>
                FORMATO DE TRANSPORTES Y VIATICOS
            </h1>
          </div>
          <div className="absolute top-[60%] left-[5%]">
              <p className="text-red-600 font-bold text-lg">{data.consecutivo}</p>
          </div>
      </div>
       <div className="absolute top-1/2 -translate-y-1/2 right-4 opacity-50">
          <Image src="https://i.ibb.co/1fjd4ccX/logo-supersalud.png" alt="Logo Supersalud" width={50} height={20} className="object-contain" />
      </div>
      
      {/* Info Table */}
      <table className="w-full border-collapse border border-black text-[9px] mb-2">
        <tbody>
            <tr className="border-b border-black">
                <td className="font-bold bg-gray-100 p-1 border-r border-black w-[15%]">REGIONAL:</td>
                <td className="p-1 border-r border-black w-[25%]">{data.regional}</td>
                <td className="font-bold bg-gray-100 p-1 border-r border-black w-[18%]">CIUDAD/MUNICIPIO:</td>
                <td className="p-1 border-r border-black">{data.ciudadMunicipio}</td>
                <td className="font-bold bg-gray-100 p-1 border-r border-black w-[10%]">FECHA:</td>
                <td className="p-1">{data.fecha ? format(new Date(data.fecha as string), 'dd/MM/yyyy') : ''}</td>
            </tr>
            <tr className="border-b border-black text-center">
                <td className="font-bold bg-gray-100 p-1 border-r border-black">Nombre del trabajador:</td>
                <td className="p-1" colSpan={5}>{data.nombreTrabajador}</td>
            </tr>
             <tr className="border-b border-black text-center">
                <td className="font-bold bg-gray-100 p-1 border-r border-black">Documento de identidad:</td>
                <td className="p-1" colSpan={5}>{data.documentoIdentidad}</td>
            </tr>
             <tr className="border-b border-black text-center">
                <td className="font-bold bg-gray-100 p-1 border-r border-black">Cargo:</td>
                <td className="p-1" colSpan={5}>{data.cargo}</td>
            </tr>
             <tr className="border-b border-black text-center">
                <td className="font-bold bg-gray-100 p-1 border-r border-black">Dependencia/área:</td>
                <td className="p-1" colSpan={5}>{data.dependencia}</td>
            </tr>
            <tr className="border-b border-black text-center">
                <td className="font-bold bg-gray-100 p-1 border-r border-black">Nombre superior inmediato:</td>
                <td className="p-1" colSpan={5}>{data.nombreSuperior}</td>
            </tr>
             <tr>
                <td className="font-bold bg-gray-100 p-1 border-r border-black align-top">Descripción:</td>
                <td className="p-1 align-top" colSpan={5}>{data.descripcion}</td>
            </tr>
        </tbody>
      </table>


      {/* Items Table */}
      <div className="my-2 overflow-x-auto">
          <Table className="border border-black">
              <TableHeader>
                  <TableRow className="bg-gray-100 text-[8px] text-center">
                      <TableHead className="p-1 border border-black h-auto">Fecha de salida</TableHead>
                      <TableHead className="p-1 border border-black h-auto">Fecha de retorno</TableHead>
                      <TableHead className="p-1 border border-black h-auto">Origen</TableHead>
                      <TableHead className="p-1 border border-black h-auto">Destino</TableHead>
                      <TableHead className="p-1 border border-black h-auto">T. Intermunicipal</TableHead>
                      <TableHead className="p-1 border border-black h-auto">T. Urbano</TableHead>
                      <TableHead className="p-1 border border-black h-auto">V. Pernoctado</TableHead>
                      <TableHead className="p-1 border border-black h-auto">V. sin Pernotar</TableHead>
                      <TableHead className="p-1 border border-black h-auto">Alimentación</TableHead>
                      <TableHead className="p-1 border border-black h-auto">Total</TableHead>
                  </TableRow>
              </TableHeader>
              <TableBody>
                  {items.map((item, index) => {
                      const rowTotal = (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0);
                      return (
                          <TableRow key={index} className="text-center text-[9px]">
                              <TableCell className="p-1 border border-black">{item.fechaSalida ? format(new Date(item.fechaSalida as string), 'P', { locale: es }) : ''}</TableCell>
                              <TableCell className="p-1 border border-black">{item.fechaRetorno ? format(new Date(item.fechaRetorno as string), 'P', { locale: es }) : ''}</TableCell>
                              <TableCell className="p-1 border border-black">{item.origen}</TableCell>
                              <TableCell className="p-1 border border-black">{item.destino}</TableCell>
                              <TableCell className="p-1 border border-black text-right">{formatCurrency(item.transporteIntermunicipal)}</TableCell>
                              <TableCell className="p-1 border border-black text-right">{formatCurrency(item.transporteUrbano)}</TableCell>
                              <TableCell className="p-1 border border-black text-right">{formatCurrency(item.viaticoPernoctado)}</TableCell>
                              <TableCell className="p-1 border border-black text-right">{formatCurrency(item.viaticosSinPernotar)}</TableCell>
                              <TableCell className="p-1 border border-black text-right">{formatCurrency(item.alimentacion)}</TableCell>
                              <TableCell className="p-1 border border-black font-bold text-right">{formatCurrency(rowTotal)}</TableCell>
                          </TableRow>
                      );
                  })}
                  {Array.from({ length: Math.max(0, 5 - items.length) }).map((_, i) => (
                      <tr key={`empty-${i}`} className="h-6">
                          {Array.from({ length: 10 }).map((_, j) => <td key={j} className="p-1 border border-black"></td>)}
                      </tr>
                  ))}
                  <tr className="bg-gray-100 font-bold text-right text-[9px]">
                      <td colSpan={4} className="text-center p-1 border border-black">Total</td>
                      <td className="p-1 border border-black">{formatCurrency(totals.transporteIntermunicipal)}</td>
                      <td className="p-1 border border-black">{formatCurrency(totals.transporteUrbano)}</td>
                      <td className="p-1 border border-black">{formatCurrency(totals.viaticoPernoctado)}</td>
                      <td className="p-1 border border-black">{formatCurrency(totals.viaticosSinPernotar)}</td>
                      <td className="p-1 border border-black">{formatCurrency(totals.alimentacion)}</td>
                      <td className="p-1 border border-black">{formatCurrency(totals.total)}</td>
                  </tr>
              </TableBody>
          </Table>
      </div>

      {/* Total in letters */}
      <div className="grid grid-cols-12 border-x border-b border-black text-xs">
          <div className="col-span-2 font-bold p-1 border-r border-black">Valor en letras:</div>
          <div className="col-span-10 p-1">{data.valorEnLetras}</div>
      </div>

      {/* Signatures */}
      <div className="grid grid-cols-2 gap-0 text-center text-[9px] mt-2">
          <div className="border border-black">
              <div className="h-20 flex items-center justify-center">
                  {data.firmaSolicitanteFirma && <Image src={data.firmaSolicitanteFirma} alt="Firma Solicitante" width={150} height={60} className="object-contain" />}
              </div>
              <p className="mt-1 border-t border-black pt-1">{data.firmaSolicitanteNombre || 'N/A'}</p>
              <p className="font-bold bg-gray-100 p-1">Nombre y Firma Solicitante</p>
          </div>
          <div className="border-y border-r border-black">
              <div className="h-20 flex items-center justify-center">
                  {data.firmaAutorizaFirma && <Image src={data.firmaAutorizaFirma} alt="Firma Autoriza" width={150} height={60} className="object-contain" />}
              </div>
              <p className="mt-1 border-t border-black pt-1">{data.firmaAutorizaNombre || 'N/A'}</p>
              <p className="font-bold bg-gray-100 p-1">Nombre y Firma de quien autoriza</p>
          </div>
      </div>

      {/* Footer */}
      <div className="mt-2 w-full">
          <Image src="https://i.ibb.co/3yZHWdwP/PIE-DE-PAGINA-VIATICOS.png" alt="Pie de página de viáticos" width={1200} height={50} className="w-full h-auto object-contain" />
      </div>
    </div>
  );
}
