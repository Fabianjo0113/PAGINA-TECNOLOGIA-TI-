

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
    <div className="bg-white rounded-lg shadow-lg p-4 sm:p-6 border border-gray-300 text-[8px]/[10px] w-full max-w-5xl mx-auto">
        {/* Header */}
        <div className="relative w-full mb-2">
            <Image src="https://i.ibb.co/hRmNq6qD/Imagen4.png" alt="Encabezado" width={1200} height={150} className="w-full h-auto object-contain" />
            <div className="absolute top-[55%] right-[2%]">
                <p className="text-red-600 font-bold text-lg">{data.consecutivo}</p>
            </div>
            <div className="absolute top-1/2 right-[20%] text-center">
                 <Image src="https://i.ibb.co/9gmqJjh/logos-iso.png" alt="Logos ISO" width={100} height={50} />
            </div>
        </div>
        
        <h2 className="text-center font-bold text-sm my-2">FORMATO DE TRANSPORTES Y VIATICOS</h2>
        
        {/* Info */}
        <div className="border border-black text-[9px]">
            <div className="grid grid-cols-6">
                <div className="col-span-2 border-r border-black p-1"><span className="font-bold">REGIONAL:</span> {data.regional}</div>
                <div className="col-span-2 border-r border-black p-1"><span className="font-bold">CIUDAD/MUNICIPIO:</span> {data.ciudadMunicipio}</div>
                <div className="col-span-2 p-1"><span className="font-bold">FECHA:</span> {data.fecha ? format(new Date(data.fecha), 'dd/MM/yyyy') : ''}</div>
            </div>
            <div className="grid grid-cols-6 border-t border-black">
                <div className="col-span-4 border-r border-black p-1"><span className="font-bold">Nombre del trabajador:</span> {data.nombreTrabajador}</div>
                <div className="col-span-2 p-1"><span className="font-bold">Documento de identidad:</span> {data.documentoIdentidad}</div>
            </div>
             <div className="grid grid-cols-6 border-t border-black">
                <div className="col-span-4 border-r border-black p-1"><span className="font-bold">Cargo:</span> {data.cargo}</div>
                <div className="col-span-2 p-1"><span className="font-bold">Dependencia/área:</span> {data.dependencia}</div>
            </div>
            <div className="border-t border-black p-1"><span className="font-bold">Nombre superior inmediato:</span> {data.nombreSuperior}</div>
            <div className="border-t border-black p-1 min-h-[50px]"><span className="font-bold">Descripción: </span>{data.descripcion}</div>
        </div>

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
                                <TableCell className="p-1 border border-black">{item.fechaSalida ? format(new Date(item.fechaSalida), 'P', { locale: es }) : ''}</TableCell>
                                <TableCell className="p-1 border border-black">{item.fechaRetorno ? format(new Date(item.fechaRetorno), 'P', { locale: es }) : ''}</TableCell>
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
