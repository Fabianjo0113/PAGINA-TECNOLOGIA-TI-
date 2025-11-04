
"use client";

import React from 'react';
import type { EntregaRetiroActaData } from '@/lib/schema';
import Image from 'next/image';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface EntregaRetiroPreviewProps {
  data: Partial<EntregaRetiroActaData>;
}

const InfoRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <div className="flex border-b border-black">
        <p className="w-1/4 font-bold p-1 border-r border-black bg-gray-100">{label}</p>
        <p className="w-3/4 p-1">{value || 'N/A'}</p>
    </div>
);

const DeviceTable = ({ title, device }: { title: string, device: any }) => {
    if (!device || (!device.placa && !device.sn && !device.marca && !device.modelo)) return null;
    return (
        <div className="mt-2">
            <h4 className="font-bold text-center bg-gray-200 p-1 border-y border-black">{title}</h4>
            <Table className="border-l border-r border-black">
                <TableHeader>
                    <TableRow className="bg-gray-100">
                        <TableHead className="p-1 border-b border-black">Placa</TableHead>
                        <TableHead className="p-1 border-b border-r border-black">S/N</TableHead>
                        <TableHead className="p-1 border-b border-r border-black">Marca</TableHead>
                        <TableHead className="p-1 border-b border-black">Modelo</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    <TableRow>
                        <TableCell className="p-1 border-r border-black">{device.placa}</TableCell>
                        <TableCell className="p-1 border-r border-black">{device.sn}</TableCell>
                        <TableCell className="p-1 border-r border-black">{device.marca}</TableCell>
                        <TableCell className="p-1">{device.modelo}</TableCell>
                    </TableRow>
                </TableBody>
            </Table>
        </div>
    );
};

export function EntregaRetiroPreview({ data }: EntregaRetiroPreviewProps) {
  return (
    <div className="bg-white rounded-lg shadow-lg p-4 sm:p-6 border border-gray-300 text-xs font-sans w-full max-w-4xl mx-auto">
        <div className="w-full mb-2">
            <Image src="https://i.ibb.co/hRmNq6qD/Imagen4.png" alt="Encabezado" width={1200} height={150} className="w-full h-auto object-contain" />
        </div>
        <div className="flex justify-between items-start border-b-2 border-black pb-2 mb-2">
            <div>
                <h1 className="text-xl sm:text-2xl font-bold">ACTA DE ENTREGA Y RETIRO DE EQUIPO</h1>
            </div>
            <div className="text-right flex-shrink-0">
                <p className="text-base sm:text-lg font-bold text-red-600">{data.consecutivo}</p>
            </div>
        </div>

        <div className="border border-black">
            <InfoRow label="No. Caso Zonatic" value={data.noCasoZonatic} />
            <InfoRow label="Fecha" value={data.fecha} />
            <InfoRow label="Ubicación" value={data.ubicacion} />
            <InfoRow label="Tipo de Acta" value={data.tipoActa} />
            <InfoRow label="Nombre del usuario" value={data.nombreUsuario} />
            <InfoRow label="C.C del Usuario" value={data.cedulaUsuario} />
            <InfoRow label="ID Usuario en Red" value={data.idUsuarioRed} />
            <InfoRow label="Nombre del Equipo" value={data.nombreEquipo} />
            <InfoRow label="Responsable del Equipo" value={data.responsable} />
        </div>

        { (data.cpu || data.monitor || data.portatil || data.impresora || data.otroDispositivo) && (
            <div className="mt-2 border border-black">
                <DeviceTable title="CPU" device={data.cpu} />
                <DeviceTable title="Monitor" device={data.monitor} />
                <DeviceTable title="Portátil" device={data.portatil} />
                <DeviceTable title="Impresora" device={data.impresora} />
                <DeviceTable title="Otro Dispositivo" device={data.otroDispositivo} />
            </div>
        )}
        
        <div className="mt-2 border border-black p-1">
          <p><span className="font-bold">Observaciones:</span> {data.observacionesActa}</p>
        </div>
        
        <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="text-center border border-black p-2">
                 <div className="w-full h-20 flex items-center justify-center">
                    {data.entregadoPorFirma && <Image src={data.entregadoPorFirma} alt="Firma Entrega" width={150} height={75} className="object-contain"/>}
                </div>
                <p className="mt-2 border-t border-black pt-1">{data.entregadoPorNombre || 'N/A'}</p>
                <p className="font-bold">Entregado por</p>
            </div>
             <div className="text-center border border-black p-2">
                 <div className="w-full h-20 flex items-center justify-center">
                    {data.recibidoPorFirma && <Image src={data.recibidoPorFirma} alt="Firma Recibe" width={150} height={75} className="object-contain"/>}
                </div>
                <p className="mt-2 border-t border-black pt-1">{data.recibidoPorNombre || 'N/A'}</p>
                <p className="font-bold">Recibido por</p>
            </div>
        </div>

        <div className="mt-4 w-full">
            <Image src="https://i.ibb.co/4w1zvJKL/pie-de-pagina.png" alt="Pie de página" width={1200} height={60} className="w-full h-auto object-contain" />
        </div>
    </div>
  );
}
