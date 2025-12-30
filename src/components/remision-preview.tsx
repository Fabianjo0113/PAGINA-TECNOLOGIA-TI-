
"use client";

import React from 'react';
import type { RemisionData } from '@/lib/schema';
import Image from 'next/image';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface RemisionPreviewProps {
    data: Partial<RemisionData>;
}

export function RemisionPreview({ data }: RemisionPreviewProps) {
    const selectedTypes = Object.entries(data.tiposItems || {})
        .filter(([, value]) => value)
        .map(([key]) => {
            if (key === 'equipos') return 'Equipos';
            if (key === 'facturas') return 'Facturas';
            if (key === 'otros') return 'Otros';
            return '';
        })
        .filter(Boolean)
        .join(', ');

    return (
        <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 border border-gray-300 text-sm font-sans w-full max-w-4xl mx-auto">
             {/* Header */}
            <div className="w-full mb-2">
                <Image src="https://i.ibb.co/JWCVcrS8/ECABEZADO.png" alt="Encabezado" width={1200} height={150} className="w-full h-auto object-contain" />
            </div>
             <div className="flex justify-between items-start border-b-2 border-black pb-2 mb-4">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold">GUÍA DE REMISIÓN</h1>
                </div>
                <div className="text-right">
                    <p className="text-base sm:text-lg font-bold text-red-600">{data.consecutivo}</p>
                </div>
            </div>
           
            {/* Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-2 mb-4">
                <p><span className="font-bold">Fecha Solicitud:</span> {data.fechaSolicitud ? format(new Date(data.fechaSolicitud as string), 'dd/MM/yyyy') : 'N/A'}</p>
                <p><span className="font-bold">Origen:</span> {data.origen}</p>
                <p><span className="font-bold">Destino:</span> {data.destino}</p>
                <p><span className="font-bold">Tipos de Ítems:</span> {selectedTypes || 'N/A'}</p>
            </div>

            {/* Items Table */}
            <div className="mb-4 overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow className="bg-gray-100">
                            <TableHead className="font-bold border">Serial/No.Parte/Documento</TableHead>
                            <TableHead className="font-bold border w-24 text-center">Cantidad</TableHead>
                            <TableHead className="font-bold border">Descripción</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {(data.elementos || []).map((item, index) => (
                            <TableRow key={index}>
                                <TableCell className="border">{item.serial}</TableCell>
                                <TableCell className="border text-center">{item.cantidad}</TableCell>
                                <TableCell className="border">{item.descripcion}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            {/* Observations */}
            <div className="mb-4">
                <p><span className="font-bold">Observaciones:</span> {data.observaciones}</p>
            </div>

            {/* Signatures */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 mt-8">
                <div className="text-center">
                    <div className="w-full h-24 border-b border-black flex items-center justify-center">
                        {data.entregaFirma && <Image src={data.entregaFirma} alt="Firma Entrega" width={150} height={75} className="object-contain" />}
                    </div>
                    <p className="mt-2">{data.entregaNombre}</p>
                    <p className="font-bold">Entrega</p>
                </div>
                <div className="text-center">
                     <div className="w-full h-24 border-b border-black flex items-center justify-center">
                        {data.recibeFirma && <Image src={data.recibeFirma} alt="Firma Recibe" width={150} height={75} className="object-contain" />}
                    </div>
                    <p className="mt-2">{data.recibeNombre}</p>
                    <p className="font-bold">Recibe</p>
                </div>
            </div>
             {/* Footer */}
            <div className="mt-4 w-full">
                <Image src="https://i.ibb.co/4w1zvJKL/pie-de-pagina.png" alt="Pie de página" width={1200} height={60} className="w-full h-auto object-contain" />
            </div>
        </div>
    );
}
