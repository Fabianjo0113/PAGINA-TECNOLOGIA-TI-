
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
  const accessoryCheckboxes = [
    { name: "dDuro", label: "D. Duro" }, { name: "memoria", label: "Memoria" },
    { name: "ddExt", label: "D.D EXT" }, { name: "memoriaUsb", label: "Memoria USB" },
    { name: "maletin", label: "Maletín" }, { name: "guaya", label: "Guaya" },
    { name: "adaptador", label: "Adaptador" }, { name: "dokinq", label: "Docking" },
    { name: "baseDisipadora", label: "Base disipadora" },
  ] as const;

  return (
    <div className="bg-white rounded-lg shadow-md p-2 sm:p-4 border border-gray-300 text-[10px]/[12px] w-full max-w-4xl mx-auto printable-area" id={`entrega-retiro-${data.id || 'preview'}`}>
        {/* Header */}
        <div className="flex justify-between items-start mb-1">
            <div className="flex flex-col items-center">
                <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutual SER" width={140} height={50} data-ai-hint="company logo"/>
            </div>
            <div className="text-center flex-grow">
                <h1 className="font-bold text-base">FORMATO ACTA DE ENTREGA / RETIRO ACTIVOS TECNOLOGICOS</h1>
            </div>
             <div className="flex items-center gap-4">
                <Image src="https://i.ibb.co/LQrM2Th/image.png" alt="ISO 9001" width={50} height={50} data-ai-hint="certification logo"/>
                <div className="text-right">
                    <p className="font-bold text-red-500 text-lg">{data.consecutivo}</p>
                </div>
            </div>
        </div>
        
        {/* Objetivo y No Caso */}
        <table className="w-full border-collapse border border-black text-xs mb-1">
            <tbody>
                <tr>
                    <td className="font-bold p-1 border-r border-black align-top w-[10%]">Objetivo:</td>
                    <td className="p-1 break-words">{data.objetivo}</td>
                </tr>
                <tr>
                    <td className="font-bold p-1 border-t border-r border-black">No Caso:</td>
                    <td className="p-1 border-t border-black">{data.noCasoZonatic || 'N/A'}</td>
                </tr>
            </tbody>
        </table>
        
        {/* DATOS EQUIPO */}
        <table className="w-full border-collapse border border-black text-xs mb-1">
            <thead>
                <tr className="bg-gray-100">
                    <th colSpan={8} className="font-bold text-center p-1 border-b border-black">DATOS EQUIPO</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td className="font-bold p-1 border-r border-black w-[10%]">Fecha</td>
                    <td className="p-1 border-r border-black w-[15%]" colSpan={2}>{data.fecha}</td>
                    <td className="font-bold p-1 border-r border-black w-[10%]">Ubicación:</td>
                    <td className="p-1" colSpan={4}>{data.ubicacion}</td>
                </tr>
                <tr>
                    <td className="font-bold p-1 border-t border-r border-black">Nombre del usuario:</td>
                    <td className="p-1 border-t border-r border-black" colSpan={3}>{data.nombreUsuario}</td>
                    <td className="font-bold p-1 border-t border-r border-black">C.C:</td>
                    <td className="p-1 border-t border-black" colSpan={3}>{data.cedulaUsuario}</td>
                </tr>
                <tr>
                    <td className="font-bold p-1 border-t border-r border-black">Sede:</td>
                    <td className="p-1 border-t border-r border-black">{data.sede}</td>
                    <td className="font-bold p-1 border-t border-r border-black">Piso:</td>
                    <td className="p-1 border-t border-r border-black">{data.piso}</td>
                    <td className="font-bold p-1 border-t border-r border-black">Puesto:</td>
                    <td className="p-1 border-t border-r border-black">{data.puesto}</td>
                    <td className="font-bold p-1 border-t border-r border-black">Teléfono:</td>
                    <td className="p-1 border-t border-black">{data.tel}</td>
                </tr>
                 <tr>
                    <td className="font-bold p-1 border-t border-r border-black" colSpan={1}>ID usuario en la red:</td>
                    <td className="p-1 border-t border-r border-black" colSpan={3}>{data.idUsuarioRed}</td>
                    <td className="font-bold p-1 border-t border-r border-black" colSpan={1}>Nombre de Equipo:</td>
                    <td className="p-1 border-t border-black" colSpan={3}>{data.nombreEquipo}</td>
                </tr>
                 <tr>
                    <td className="font-bold p-1 border-t border-r border-black" colSpan={1}>Responsable:</td>
                    <td className="p-1 border-t border-r border-black" colSpan={3}>{data.responsable}</td>
                    <td className="font-bold p-1 border-t border-r border-black text-center" colSpan={2}>ENTREGA: <span className="font-normal">{data.tipoActa === 'ENTREGA' ? 'X' : '_'}</span></td>
                    <td className="font-bold p-1 border-t border-black text-center" colSpan={2}>RETIRO: <span className="font-normal">{data.tipoActa === 'RETIRO' ? 'X' : '_'}</span></td>
                </tr>
            </tbody>
        </table>


        {/* Equipos y Accesorios Table */}
        <table className="w-full border-collapse border border-black text-xs">
            <tbody>
                <tr>
                    <td className="w-2/3 border-r border-black p-0 align-top">
                        <table className="w-full h-full border-collapse">
                            <thead className="text-xxs bg-gray-100 font-bold">
                                <tr>
                                    <th className="p-1 border-b border-r border-black">Tipo</th>
                                    <th className="p-1 border-b border-r border-black">Marca</th>
                                    <th className="p-1 border-b border-r border-black">Modelo</th>
                                    <th className="p-1 border-b border-r border-black">Serial</th>
                                    <th className="p-1 border-b border-black">Placa</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(data.equiposEntregados && data.equiposEntregados.length > 0) ? data.equiposEntregados.map((d, i) => (
                                    <tr key={i} className="text-xxs">
                                        <td className="p-1 border-r border-t border-black font-semibold">{d.tipo}</td>
                                        <td className="p-1 border-r border-t border-black">{d.marca}</td>
                                        <td className="p-1 border-r border-t border-black">{d.modelo}</td>
                                        <td className="p-1 border-r border-t border-black">{d.serial}</td>
                                        <td className="p-1 border-t border-black">{d.placa}</td>
                                    </tr>
                                )) : <tr className="h-[88px]"><td colSpan={5} className="text-center p-2 border-t border-black">N/A</td></tr>}
                                {Array.from({ length: Math.max(0, 1 - (data.equiposEntregados?.length || 0)) }).map((_, i) => (
                                    <tr key={`empty-eq-${i}`} className="h-[22px]">
                                        <td className="p-1 border-r border-t border-black">&nbsp;</td>
                                        <td className="p-1 border-r border-t border-black">&nbsp;</td>
                                        <td className="p-1 border-r border-t border-black">&nbsp;</td>
                                        <td className="p-1 border-r border-t border-black">&nbsp;</td>
                                        <td className="p-1 border-t border-black">&nbsp;</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </td>
                    <td className="w-1/3 p-1 align-top">
                        <div className="p-1 grid grid-cols-2 gap-0.5">
                            {accessoryCheckboxes.map(item => (
                                <div key={item.name} className="flex items-center gap-1">
                                    <Checkbox checked={data.accesorios?.[item.name]} disabled className="h-3 w-3"/>
                                    <label className="text-xxs">{item.label}</label>
                                </div>
                            ))}
                        </div>
                        <div className="p-1 text-xxs border-t border-gray-200 mt-1">
                            <p><strong>Mouse:</strong> {data.accesorios?.mouse || 'N/A'}</p>
                            <p><strong>Teclado:</strong> {data.accesorios?.teclado || 'N/A'}</p>
                            <p><strong>Otros:</strong> {data.accesorios?.otrosPerifericos || 'N/A'}</p>
                        </div>
                    </td>
                </tr>
            </tbody>
        </table>
        
        <div className="border border-black border-t-0 p-1 text-[9px]"><span className="font-bold">OBSERVACIONES:</span> {data.observacionesActa}</div>
        <div className="border border-black border-t-0 p-1 text-[9px] flex items-center gap-2"><Checkbox checked={data.formateoBajoNivel} disabled className="h-3 w-3"/> <span className="font-bold">FORMATEO DISCO BAJO NIVEL:</span> <span className="text-[8px]">Aplica para todos los equipos retirados según procedimiento de formateo</span></div>
        
        <div className="grid grid-cols-2 gap-0">
            <div className="border-l border-b border-black">
                <h3 className="font-bold text-center text-xs p-1 bg-gray-100 border-t border-b border-black">SOFTWARE INSTALADO</h3>
                <Table className="text-xs">
                    <TableHeader><TableRow><TableHead className="p-1 h-auto border-r border-black">Software</TableHead><TableHead className="p-1 h-auto">Versión</TableHead></TableRow></TableHeader>
                    <TableBody>
                        {(data.softwareInstalado || []).slice(0,4).map((item, index) => item.software && (<TableRow key={index}><TableCell className="p-1 border-r border-t border-black">{item.software}</TableCell><TableCell className="p-1 border-t border-black">{item.version}</TableCell></TableRow>))}
                        {Array.from({ length: Math.max(0, 4 - (data.softwareInstalado?.length || 0)) }).map((_, i) => <TableRow key={`empty-sw-${i}`}><TableCell className="p-1 border-r border-t border-black h-5">&nbsp;</TableCell><TableCell className="p-1 border-t border-black">&nbsp;</TableCell></TableRow>)}
                    </TableBody>
                </Table>
            </div>
            <div className="border-r border-b border-black">
                <h3 className="font-bold text-center text-xs p-1 bg-gray-100 border-t border-b border-black">Valor Total del equipo</h3>
                <div className="p-2 text-[8px] space-y-1">
                    <p>Todos los equipos de computo tienen una vida útil de 5 años, por lo anterior se describe la siguiente regla para el descuento al empleado responsable:</p>
                    <ul className="list-disc list-inside">
                        <li>Menos de 1 año de uso: Valor a descontar será 100%</li>
                        <li>Más de un año de uso:
                            <p className="pl-2">Valor de tiempo de uso = (Tiempo de uso / Vida útil) x Valor del equipo</p>
                            <p className="pl-2">Valor que descontar = Valor del equipo - Valor depreciación</p>
                        </li>
                    </ul>
                </div>
            </div>
        </div>
        
        <div className="text-[8px]/[9px] space-y-0.5 border border-black border-t-0 p-1">
          El equipo de cómputo, accesorios y disco duro externo (en caso que se asigne) relacionado anteriormente se me entrega en condición de trabajo, el mismo estará bajo mi responsabilidad y cuidado. Me comprometo no instalar ningún software que no esté autorizado por la Gerencia de Tecnología de la información de MUTUAL SER EPS-S.
        </div>
        
        <div className="grid grid-cols-2 gap-0 text-center text-xs mt-2">
            <div className="border border-black border-r-0">
                <p className="p-1 font-bold">Entregado por:</p>
                <div className="h-20 flex items-center justify-center">
                    {data.entregadoPorFirma && <Image src={data.entregadoPorFirma} alt="Firma Entrega" width={120} height={60} className="object-contain"/>}
                </div>
                <p className="border-t border-black p-1">{data.entregadoPorNombre}</p>
            </div>
            <div className="border border-black">
                <p className="p-1 font-bold">Recibido a conformidad por:</p>
                <div className="h-20 flex items-center justify-center">
                    {data.recibidoPorFirma && <Image src={data.recibidoPorFirma} alt="Firma Recibe" width={120} height={60} className="object-contain"/>}
                </div>
                 <p className="border-t border-black p-1">{data.recibidoPorNombre}</p>
            </div>
        </div>

        <div className="flex justify-between items-center text-[7px] mt-1">
            <p>FOR-TIC-07 Versión 02 Aprobado 2019-09-27<br/>Aprobó: Junta Directiva</p>
            <p className="font-bold">VIGILADO Supersalud</p>
        </div>
    </div>
  );
}
