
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

  const validDevices = data.equiposEntregados?.filter(d => d.tipo) || [];

  return (
    <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 border border-gray-300 text-[10px]/[12px] w-full max-w-4xl mx-auto printable-area" id={`entrega-retiro-${data.id || 'preview'}`}>
        <div className="flex justify-between items-center mb-1">
            <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutual SER" width={140} height={50} data-ai-hint="company logo"/>
            <h1 className="font-bold text-sm text-center">FORMATO ACTA DE ENTREGA / RETIRO ACTIVOS TECNOLOGICOS</h1>
            <div className="flex items-center gap-2">
                <Image src="https://i.ibb.co/LQrM2Th/image.png" alt="ISO 9001" width={40} height={40} data-ai-hint="certification logo"/>
                <p className="font-bold text-red-500 text-base">{data.consecutivo}</p>
            </div>
        </div>

        <table className="w-full border-collapse border border-black text-[9px] mt-2">
            <tbody>
                <tr>
                    <td className="font-bold p-1 border border-black align-top w-[15%]">Objetivo:</td>
                    <td className="p-1 border border-black break-words" colSpan={7}>{data.objetivo}</td>
                </tr>
                <tr>
                    <td className="font-bold p-1 border border-black">No Caso:</td>
                    <td className="p-1 border border-black" colSpan={7}>{data.noCasoZonatic || 'N/A'}</td>
                </tr>
                <tr className="bg-gray-100">
                    <td colSpan={8} className="font-bold text-center p-1 border border-black">DATOS EQUIPO</td>
                </tr>
                <tr>
                    <td className="font-bold p-1 border border-black">Fecha</td>
                    <td className="p-1 border border-black">{data.fecha}</td>
                    <td className="font-bold p-1 border border-black">Ubicación:</td>
                    <td className="p-1 border border-black" colSpan={5}>{data.ubicacion}</td>
                </tr>
                <tr>
                    <td className="font-bold p-1 border border-black">Nombre del usuario:</td>
                    <td className="p-1 border border-black" colSpan={3}>{data.nombreUsuario}</td>
                    <td className="font-bold p-1 border border-black">C.C:</td>
                    <td className="p-1 border border-black" colSpan={3}>{data.cedulaUsuario}</td>
                </tr>
                <tr>
                    <td className="font-bold p-1 border border-black">Sede:</td>
                    <td className="p-1 border border-black">{data.sede}</td>
                    <td className="font-bold p-1 border border-black">Piso:</td>
                    <td className="p-1 border border-black">{data.piso}</td>
                    <td className="font-bold p-1 border border-black">Puesto:</td>
                    <td className="p-1 border border-black">{data.puesto}</td>
                    <td className="font-bold p-1 border border-black">Teléfono:</td>
                    <td className="p-1 border border-black">{data.tel}</td>
                </tr>
                <tr>
                    <td className="font-bold p-1 border border-black">ID usuario en la red:</td>
                    <td className="p-1 border border-black" colSpan={3}>{data.idUsuarioRed}</td>
                    <td className="font-bold p-1 border border-black">Nombre de Equipo:</td>
                    <td className="p-1 border border-black" colSpan={3}>{data.nombreEquipo}</td>
                </tr>
                <tr>
                    <td className="font-bold p-1 border border-black">Responsable:</td>
                    <td className="p-1 border border-black" colSpan={3}>{data.responsable}</td>
                    <td className="font-bold p-1 border border-black text-center" colSpan={2}>ENTREGA: <span className="font-normal">{data.tipoActa === 'ENTREGA' ? 'X' : '_'}</span></td>
                    <td className="font-bold p-1 border border-black text-center" colSpan={2}>RETIRO: <span className="font-normal">{data.tipoActa === 'RETIRO' ? 'X' : '_'}</span></td>
                </tr>
                 <tr>
                    <td colSpan={6} className="border border-black p-0 align-top">
                        <table className="w-full h-full border-collapse">
                            <thead className="text-[8px] bg-gray-100 font-bold">
                                <tr>
                                    <th className="p-1 border-b border-r border-black">Tipo</th>
                                    <th className="p-1 border-b border-r border-black">Marca</th>
                                    <th className="p-1 border-b border-r border-black">Modelo</th>
                                    <th className="p-1 border-b border-r border-black">Serial</th>
                                    <th className="p-1 border-b border-black">Placa</th>
                                </tr>
                            </thead>
                            <tbody>
                                {validDevices.length > 0 ? validDevices.map((d, i) => (
                                    <tr key={i} className="text-[8px] h-[22px]">
                                        <td className="p-1 border-r border-t border-black font-semibold">{d.tipo}</td>
                                        <td className="p-1 border-r border-t border-black">{d.marca}</td>
                                        <td className="p-1 border-r border-t border-black">{d.modelo}</td>
                                        <td className="p-1 border-r border-t border-black">{d.serial}</td>
                                        <td className="p-1 border-t border-black">{d.placa}</td>
                                    </tr>
                                )) : <tr className="h-[22px]"><td colSpan={5} className="text-center p-1 border-t border-black text-muted-foreground">N/A</td></tr>}
                                {Array.from({ length: Math.max(0, 3 - validDevices.length) }).map((_, i) => (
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
                    <td colSpan={2} className="border border-black p-1 align-top">
                        <div className="p-1 grid grid-cols-2 gap-0.5">
                            {accessoryCheckboxes.map(item => (
                                <div key={item.name} className="flex items-center gap-1">
                                    <Checkbox checked={data.accesorios?.[item.name]} disabled className="h-3 w-3"/>
                                    <label className="text-[8px]">{item.label}</label>
                                </div>
                            ))}
                        </div>
                        <div className="p-1 text-[8px] border-t border-gray-200 mt-1">
                            <p><strong>Mouse:</strong> {data.accesorios?.mouse || 'N/A'}</p>
                            <p><strong>Teclado:</strong> {data.accesorios?.teclado || 'N/A'}</p>
                            <p><strong>Otros:</strong> {data.accesorios?.otrosPerifericos || 'N/A'}</p>
                        </div>
                    </td>
                </tr>
                 <tr>
                    <td colSpan={8} className="p-1 border border-black"><span className="font-bold">OBSERVACIONES:</span> {data.observacionesActa}</td>
                 </tr>
                 <tr>
                    <td colSpan={8} className="p-1 border border-black flex items-center gap-2">
                        <Checkbox checked={data.formateoBajoNivel} disabled className="h-3 w-3"/> 
                        <span className="font-bold">FORMATEO DISCO BAJO NIVEL:</span> <span className="text-[8px]">Aplica para todos los equipos retirados según procedimiento de formateo</span>
                    </td>
                </tr>
                <tr>
                    <td colSpan={4} className="border border-black p-0 align-top">
                       <h3 className="font-bold text-center text-[9px] p-1 bg-gray-100 border-b border-black">SOFTWARE INSTALADO</h3>
                        <Table className="text-[9px]">
                            <TableHeader><TableRow className="text-[8px] bg-gray-50"><TableHead className="p-1 h-auto border-r border-black">Software</TableHead><TableHead className="p-1 h-auto">Versión</TableHead></TableRow></TableHeader>
                            <TableBody>
                                {(data.softwareInstalado || []).slice(0,4).map((item, index) => item.software && (<TableRow key={index}><TableCell className="p-1 border-r border-t border-black">{item.software}</TableCell><TableCell className="p-1 border-t border-black">{item.version}</TableCell></TableRow>))}
                                {Array.from({ length: Math.max(0, 4 - (data.softwareInstalado?.length || 0)) }).map((_, i) => <TableRow key={`empty-sw-${i}`}><TableCell className="p-1 border-r border-t border-black h-5">&nbsp;</TableCell><TableCell className="p-1 border-t border-black">&nbsp;</TableCell></TableRow>)}
                            </TableBody>
                        </Table>
                    </td>
                    <td colSpan={4} className="border border-black p-0 align-top">
                        <h3 className="font-bold text-center text-[9px] p-1 bg-gray-100 border-b border-black">Valor Total del equipo</h3>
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
                    </td>
                </tr>
                <tr>
                    <td colSpan={8} className="p-1 text-center border border-black text-[8px]/[9px] italic">El equipo de cómputo, accesorios y disco duro externo (en caso que se asigne) relacionado anteriormente se me entrega en condición de trabajo, el mismo estará bajo mi responsabilidad y cuidado. Me comprometo no instalar ningún software que no esté autorizado por la Gerencia de Tecnología de la información de MUTUAL SER EPS-S.</td>
                </tr>
                <tr>
                     <td colSpan={4} className="p-1 text-center border border-black">
                        <div className="h-16 flex items-center justify-center">
                            {data.entregadoPorFirma && <Image src={data.entregadoPorFirma} alt="Firma Entrega" width={120} height={60} className="object-contain"/>}
                        </div>
                        <p className="border-t border-black pt-1">{data.entregadoPorNombre}</p>
                        <p className="font-bold">Entregado por:</p>
                    </td>
                    <td colSpan={4} className="p-1 text-center border border-black">
                        <div className="h-16 flex items-center justify-center">
                            {data.recibidoPorFirma && <Image src={data.recibidoPorFirma} alt="Firma Recibe" width={120} height={60} className="object-contain"/>}
                        </div>
                         <p className="border-t border-black pt-1">{data.recibidoPorNombre}</p>
                         <p className="font-bold">Recibido a conformidad por:</p>
                    </td>
                </tr>
            </tbody>
        </table>
        
        <div className="flex justify-between items-center text-[7px] mt-1">
            <p>FOR-TIC-07 Versión 02 Aprobado 2019-09-27<br/>Aprobó: Junta Directiva</p>
            <p className="font-bold">VIGILADO Supersalud</p>
        </div>
    </div>
  );
}
