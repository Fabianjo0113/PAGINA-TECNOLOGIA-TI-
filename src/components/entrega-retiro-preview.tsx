
"use client";

import React from 'react';
import type { EntregaRetiroActaData } from '@/lib/schema';
import Image from 'next/image';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from './ui/checkbox';

interface EntregaRetiroPreviewProps {
  data: Partial<EntregaRetiroActaData>;
}

export function EntregaRetiroPreview({ data }: EntregaRetiroPreviewProps) {
  return (
    <div className="bg-white rounded-lg shadow-md p-2 sm:p-4 border border-gray-300 text-[10px]/[12px] w-full max-w-4xl mx-auto printable-area" id={`entrega-retiro-${data.id || 'preview'}`}>
        {/* Header */}
        <div className="flex justify-between items-start mb-1 border-b pb-2">
            <div className="flex flex-col items-center">
                <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutual SER" width={140} height={50} data-ai-hint="company logo"/>
                <p className="text-xs font-semibold">Atención sin tanta vuelta</p>
            </div>
            <div className="text-center flex-grow">
                <h1 className="font-bold text-base">FORMATO ACTA DE ENTREGA / RETIRO ACTIVOS TECNOLOGICOS</h1>
                <p className="text-[9px] mt-1">{data.objetivo}</p>
            </div>
            <div className="w-[80px] flex justify-center">
                <Image src="https://i.ibb.co/LQrM2Th/image.png" alt="ISO 9001" width={50} height={50} data-ai-hint="certification logo"/>
            </div>
        </div>

        {/* DATOS DE DISPOSITIVO */}
        <table className="w-full border-collapse border border-black text-xs">
            <tbody>
                <tr className="bg-gray-100">
                    <td colSpan={6} className="font-bold text-center p-1 border-b border-black">DATOS DE DISPOSITIVO</td>
                </tr>
                <tr>
                    <td className="font-bold p-1 border-r border-black w-1/6">Fecha:</td>
                    <td className="p-1 border-r border-black w-2/6">{data.fecha}</td>
                    <td className="font-bold p-1 border-r border-black w-1/6">Ubicación:</td>
                    <td className="p-1 border-b border-black" colSpan={3}>{data.ubicacion}</td>
                </tr>
                <tr>
                    <td className="font-bold p-1 border-r border-black">Nombre del usuario:</td>
                    <td className="p-1 border-r border-black" colSpan={2}>{data.nombreUsuario}</td>
                    <td className="font-bold p-1 border-r border-black">CC:</td>
                    <td className="p-1 border-b border-black" colSpan={2}>{data.cedulaUsuario}</td>
                </tr>
                <tr>
                    <td className="font-bold p-1 border-r border-black">Sede:</td>
                    <td className="p-1 border-r border-black">{data.sede}</td>
                    <td className="font-bold p-1 border-r border-black">Piso:</td>
                    <td className="p-1 border-r border-black">{data.piso}</td>
                    <td className="font-bold p-1 border-r border-black">Puesto:</td>
                    <td className="p-1 border-b border-black">{data.puesto}</td>
                </tr>
                <tr>
                    <td className="font-bold p-1 border-r border-black">Teléfono:</td>
                    <td className="p-1 border-r border-black">{data.tel}</td>
                    <td className="font-bold p-1 border-r border-black">ID usuario en la red:</td>
                    <td className="p-1 border-b border-black" colSpan={3}>{data.idUsuarioRed}</td>
                </tr>
                <tr>
                    <td className="font-bold p-1 border-r border-black">Nombre de Equipo:</td>
                    <td className="p-1 border-r border-black" colSpan={2}>{data.nombreEquipo}</td>
                    <td className="font-bold p-1 border-r border-black">Responsable:</td>
                    <td className="p-1 border-b border-black" colSpan={2}>{data.responsable}</td>
                </tr>
                <tr className="border-t border-black">
                    <td className="font-bold p-1 text-center" colSpan={6}>
                        ENTREGA: {data.tipoActa === 'ENTREGA' ? '[X]' : '[ ]'}
                        <span className="mx-4">|</span>
                        RETIRO: {data.tipoActa === 'RETIRO' ? '[X]' : '[ ]'}
                    </td>
                </tr>
            </tbody>
        </table>

        {/* Equipos y Accesorios Table */}
        <div className="border border-black mt-2">
             <h3 className="font-bold text-center text-xs p-1 bg-gray-100 border-b border-black">EQUIPOS Y ACCESORIOS ENTREGADOS Y/O RETIRADOS</h3>
            <Table className="text-xs">
                <TableHeader>
                    <TableRow>
                        <TableHead className="border-r p-1 text-xs h-auto">Equipo/Accesorio</TableHead>
                        <TableHead className="border-r p-1 text-xs h-auto">Placa</TableHead>
                        <TableHead className="border-r p-1 text-xs h-auto">S/N</TableHead>
                        <TableHead className="border-r p-1 text-xs h-auto">Marca</TableHead>
                        <TableHead className="border-r p-1 text-xs h-auto">Modelo</TableHead>
                        <TableHead className="border-r p-1 text-xs h-auto">Nombre en Red</TableHead>
                        <TableHead className="p-1 text-xs h-auto">Ubicación</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {(data.equiposEntregados && data.equiposEntregados.length > 0) ? (
                        data.equiposEntregados.map((device, index) => (
                            <TableRow key={index}>
                                <TableCell className="font-semibold p-1 border-r">{device.tipo}</TableCell>
                                <TableCell className="p-1 border-r">{device.placa || ''}</TableCell>
                                <TableCell className="p-1 border-r">{device.serial || ''}</TableCell>
                                <TableCell className="p-1 border-r">{device.marca || ''}</TableCell>
                                <TableCell className="p-1 border-r">{device.modelo || ''}</TableCell>
                                <TableCell className="p-1 border-r">{device.nombreRed || ''}</TableCell>
                                <TableCell className="p-1">{device.ubicacion || ''}</TableCell>
                            </TableRow>
                        ))
                    ) : (
                        <TableRow>
                            <TableCell colSpan={7} className="text-center p-4">No se entregaron equipos ni accesorios.</TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </div>
        
        <div className="border border-black border-t-0 p-1 text-[9px]"><span className="font-bold">OBSERVACIONES:</span> {data.observacionesActa}</div>
        <div className="border border-black border-t-0 p-1 text-[9px] flex items-center gap-2"><Checkbox checked={data.formateoBajoNivel} disabled className="h-3 w-3"/> <span className="font-bold">FORMATEO DISCO BAJO NIVEL:</span> <span className="text-[8px]">Aplica para todos los equipos retirados según procedimiento de formateo</span></div>
        
        <div className="border border-black border-t-0 p-1 text-xs">
            <h3 className="font-bold text-center mb-1">SOFTWARE INSTALADO</h3>
            <Table><TableHeader><TableRow><TableHead className="p-1 h-auto border-r border-black">Software</TableHead><TableHead className="p-1 h-auto">Versión</TableHead></TableRow></TableHeader>
                <TableBody>
                    {(data.softwareInstalado || []).map((item, index) => item.software && (<TableRow key={index}><TableCell className="p-1 border-r border-black">{item.software}</TableCell><TableCell className="p-1">{item.version}</TableCell></TableRow>))}
                </TableBody>
            </Table>
        </div>
        
        <div className="text-[8px]/[9px] space-y-0.5 border border-black border-t-0 p-1"><p>El equipo de cómputo, accesorios y disco duro externo... se me entrega en condición de trabajo, el mismo estará bajo mi responsabilidad y cuidado...</p><p>Toda la información que éste equipo... pueda contener... es considerada CONFIDENCIAL...</p><p>En caso de tener el equipo... un daño o perjuicio por mal uso... serán bajo mi responsabilidad y costo...</p><p>En caso de robo o pérdida usted se compromete a presentar y notificar inmediatamente...</p></div>
        
        <div className="border border-black border-t-0 p-1 text-xs">
             <h3 className="font-bold text-center mb-1">INDUCCION ESPECIFICA NORMAS DE BUEN USO Y POLITICAS DE SEGURIDAD...</h3>
             <div className="flex justify-around text-xxs">
                <div className="flex items-center gap-1"><Checkbox checked={data.induccion?.hardware} disabled className="h-3 w-3"/> Induccion buen uso de hardware y dispositivos</div>
                <div className="flex items-center gap-1"><Checkbox checked={data.induccion?.software} disabled className="h-3 w-3"/> Induccion buen uso de Software e internet</div>
                <div className="flex items-center gap-1"><Checkbox checked={data.induccion?.seguridad} disabled className="h-3 w-3"/> Induccion respaldo, seguridad...</div>
            </div>
        </div>

        <div className="border border-black border-t-0 p-1 text-xs">
             <h3 className="font-bold text-center mb-1">MANIFIESTO DE RESPALDO DE INFORMACION (RETIRO)</h3>
             <div className="flex items-center gap-2 text-xxs"><Checkbox checked={data.manifiestoRespaldo} disabled className="h-3 w-3"/> <p>Soy consciente de la importancia de la información que maneje en mis labores. Por tanto, manifiesto que tengo respaldo, en la herramienta de respaldo dispuesta por la organización.</p></div>
        </div>
        
        <div className="grid grid-cols-2 gap-0 text-center text-xs mt-2">
            <div className="border border-black border-r-0">
                <p className="p-1">Entregado por:</p>
                <div className="h-20 flex items-center justify-center">
                    {data.entregadoPorFirma && <Image src={data.entregadoPorFirma} alt="Firma Entrega" width={120} height={60} className="object-contain"/>}
                </div>
                <p className="border-t border-black p-1">{data.entregadoPorNombre}</p>
            </div>
            <div className="border border-black">
                <p className="p-1">Recibido a conformidad por:</p>
                <div className="h-20 flex items-center justify-center">
                    {data.recibidoPorFirma && <Image src={data.recibidoPorFirma} alt="Firma Recibe" width={120} height={60} className="object-contain"/>}
                </div>
                 <p className="border-t border-black p-1">{data.recibidoPorNombre}</p>
            </div>
        </div>

        <div className="flex justify-between items-center text-[7px] mt-1">
            <p>FOR-TIC-07 Versión 03 Aprobado 2021-12-17<br/>Aprobó: Junta Directiva</p>
            <p className="font-bold">VIGILADO Supersalud</p>
        </div>
    </div>
  );
}
