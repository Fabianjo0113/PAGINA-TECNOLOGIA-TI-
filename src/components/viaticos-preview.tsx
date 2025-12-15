

"use client";

import React from 'react';
import type { ViaticosData } from '@/lib/schema';
import Image from 'next/image';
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
    <div className="bg-white rounded-lg shadow-lg p-4 sm:p-6 border border-gray-300 text-[8px]/[10px] w-full max-w-4xl mx-auto">
        <table className="w-full border-collapse">
            <tbody>
                <tr>
                    <td colSpan={10} className="p-0">
                        <Image src="https://i.ibb.co/gMPKRrc7/ECABEZADO-TABLA-DE-VIATICOS.png" alt="Encabezado de Viáticos" width={1200} height={150} className="w-full h-auto object-contain" />
                    </td>
                </tr>
                 <tr className="text-xs">
                    <td colSpan={2} className="border p-1 border-black"><span className="font-bold">REGIONAL:</span> {data.regional}</td>
                    <td colSpan={2} className="border p-1 border-black"><span className="font-bold">CIUDAD/MUNICIPIO:</span> {data.ciudadMunicipio}</td>
                    <td colSpan={6} className="border p-1 border-black"><span className="font-bold">FECHA:</span> {data.fecha ? new Date(data.fecha).toLocaleDateString('es-CO') : ''}</td>
                </tr>
                 <tr className="text-xs">
                    <td colSpan={5} className="border p-1 border-black"><span className="font-bold">Nombre del trabajador:</span> {data.nombreTrabajador}</td>
                    <td colSpan={5} className="border p-1 border-black"><span className="font-bold">Documento de identidad:</span> {data.documentoIdentidad}</td>
                </tr>
                 <tr className="text-xs">
                    <td colSpan={5} className="border p-1 border-black"><span className="font-bold">Cargo:</span> {data.cargo}</td>
                    <td colSpan={5} className="border p-1 border-black"><span className="font-bold">Dependencia/área:</span> {data.dependencia}</td>
                </tr>
                <tr className="text-xs">
                    <td colSpan={10} className="border p-1 border-black"><span className="font-bold">Nombre superior inmediato:</span> {data.nombreSuperior}</td>
                </tr>
                 <tr className="text-xs">
                    <td colSpan={10} className="border p-1 border-black">
                        <div className="font-bold">Descripción:</div>
                        <div className="min-h-[40px] pt-1">{data.descripcion}</div>
                    </td>
                </tr>
                <tr className="bg-gray-100 font-semibold text-center text-[9px]">
                    <td className="p-1 border border-black">Fecha de salida</td>
                    <td className="p-1 border border-black">Fecha de retorno</td>
                    <td className="p-1 border border-black">Origen</td>
                    <td className="p-1 border border-black">Destino</td>
                    <td className="p-1 border border-black">T. Intermunicipal</td>
                    <td className="p-1 border border-black">T. Urbano</td>
                    <td className="p-1 border border-black">V. Pernoctado</td>
                    <td className="p-1 border border-black">V. sin Pernotar</td>
                    <td className="p-1 border border-black">Alimentación</td>
                    <td className="p-1 border border-black">Total</td>
                </tr>
                {items.map((item, index) => {
                    const rowTotal = (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0);
                    return (
                        <tr key={index} className="text-center">
                            <td className="p-1 border border-black">{item.fechaSalida ? format(new Date(item.fechaSalida), 'P', { locale: es }) : ''}</td>
                            <td className="p-1 border border-black">{item.fechaRetorno ? format(new Date(item.fechaRetorno), 'P', { locale: es }) : ''}</td>
                            <td className="p-1 border border-black">{item.origen}</td>
                            <td className="p-1 border border-black">{item.destino}</td>
                            <td className="p-1 border border-black text-right">{formatCurrency(item.transporteIntermunicipal)}</td>
                            <td className="p-1 border border-black text-right">{formatCurrency(item.transporteUrbano)}</td>
                            <td className="p-1 border border-black text-right">{formatCurrency(item.viaticoPernoctado)}</td>
                            <td className="p-1 border border-black text-right">{formatCurrency(item.viaticosSinPernotar)}</td>
                            <td className="p-1 border border-black text-right">{formatCurrency(item.alimentacion)}</td>
                            <td className="p-1 border border-black font-bold text-right">{formatCurrency(rowTotal)}</td>
                        </tr>
                    );
                })}
                {Array.from({ length: Math.max(0, 5 - items.length) }).map((_, i) => (
                    <tr key={`empty-${i}`} className="h-6">
                        {Array.from({ length: 10 }).map((_, j) => <td key={j} className="p-1 border border-black"></td>)}
                    </tr>
                ))}
                 <tr className="bg-gray-100 font-bold text-right">
                    <td colSpan={4} className="text-center p-1 border border-black">Total</td>
                    <td className="p-1 border border-black">{formatCurrency(totals.transporteIntermunicipal)}</td>
                    <td className="p-1 border border-black">{formatCurrency(totals.transporteUrbano)}</td>
                    <td className="p-1 border border-black">{formatCurrency(totals.viaticoPernoctado)}</td>
                    <td className="p-1 border border-black">{formatCurrency(totals.viaticosSinPernotar)}</td>
                    <td className="p-1 border border-black">{formatCurrency(totals.alimentacion)}</td>
                    <td className="p-1 border border-black">{formatCurrency(totals.total)}</td>
                </tr>
                <tr className="text-xs">
                    <td colSpan={1} className="p-1 border border-black font-bold">Valor en letras:</td>
                    <td colSpan={9} className="p-1 border border-black">{data.valorEnLetras}</td>
                </tr>
                <tr className="text-xs text-center">
                    <td colSpan={5} className="border border-black p-2 align-bottom">
                         <div className="relative w-full h-20 flex items-center justify-center">
                             {data.firmaSolicitanteFirma && <Image src={data.firmaSolicitanteFirma} alt="Firma Solicitante" width={150} height={60} className="object-contain mx-auto" />}
                         </div>
                        <p className="mt-2 border-t border-black pt-1">{data.firmaSolicitanteNombre}</p>
                        <p className="font-bold">Firma Solicitante</p>
                    </td>
                    <td colSpan={5} className="border border-black p-2 align-bottom">
                        <div className="relative w-full h-20 flex items-center justify-center">
                             {data.firmaAutorizaFirma && <Image src={data.firmaAutorizaFirma} alt="Firma Autoriza" width={150} height={60} className="object-contain mx-auto" />}
                         </div>
                        <p className="mt-2 border-t border-black pt-1">{data.firmaAutorizaNombre}</p>
                        <p className="font-bold">Firma de quien autoriza</p>
                    </td>
                </tr>
                <tr>
                    <td colSpan={10} className="p-0">
                         <Image src="https://i.ibb.co/3yZHWdwP/PIE-DE-PAGINA-VIATICOS.png" alt="Pie de página de viáticos" width={1200} height={50} className="w-full h-auto object-contain" />
                    </td>
                </tr>
            </tbody>
        </table>
    </div>
  );
}
