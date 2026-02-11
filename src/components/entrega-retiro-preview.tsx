
"use client";

import React from 'react';
import type { EntregaRetiroActaData } from '@/lib/schema';
import Image from 'next/image';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from './ui/checkbox';

interface EntregaRetiroPreviewProps {
  data: Partial<EntregaRetiroActaData>;
}

const DeviceDetailsPreview = ({ type, device }: { type: string, device: any }) => (
    <TableRow>
        <TableCell className="font-semibold border-r">{type}</TableCell>
        <TableCell className="p-1">{device?.placa || ''}</TableCell>
        <TableCell className="p-1">{device?.sn || ''}</TableCell>
        <TableCell className="p-1">{device?.marca || ''}</TableCell>
        <TableCell className="p-1">{device?.modelo || ''}</TableCell>
    </TableRow>
);

export function EntregaRetiroPreview({ data }: EntregaRetiroPreviewProps) {
  return (
    <div className="bg-white rounded-lg shadow-lg p-2 sm:p-4 border border-gray-300 text-[8px]/[10px] w-full max-w-4xl mx-auto printable-area" id={`entrega-retiro-${data.id}`}>
        <div className="flex justify-between items-center mb-1">
            <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutual SER" width={140} height={50} data-ai-hint="company logo"/>
            <div className="text-right">
                <h1 className="font-bold text-sm">FORMATO ACTA DE ENTREGA / RETIRO ACTIVOS TECNOLOGICOS</h1>
            </div>
            <Image src="https://i.ibb.co/LQrM2Th/image.png" alt="ISO 9001" width={50} height={50} data-ai-hint="certification logo"/>
        </div>
        <p className="text-[7px] text-center mb-1">Objetivo: {data.objetivo}</p>
        
        {/* Datos de Dispositivo */}
        <div className="border border-black p-1 text-[9px] mb-1">
            <h3 className="font-bold text-center mb-1 bg-gray-100">DATOS DE DISPOSITIVO</h3>
            <div className="grid grid-cols-6 gap-x-1">
                <div className="col-span-2"><span className="font-bold">Fecha:</span> {data.fecha}</div>
                <div className="col-span-4"><span className="font-bold">Ubicación:</span> {data.ubicacion}</div>
                <div className="col-span-3"><span className="font-bold">Nombre del usuario:</span> {data.nombreUsuario}</div>
                <div className="col-span-3"><span className="font-bold">CC:</span> {data.cedulaUsuario}</div>
                <div className="col-span-1"><span className="font-bold">Sede:</span> {data.sede}</div>
                <div className="col-span-1"><span className="font-bold">Piso:</span> {data.piso}</div>
                <div className="col-span-1"><span className="font-bold">Puesto:</span> {data.puesto}</div>
                <div className="col-span-1"><span className="font-bold">Teléfono:</span> {data.tel}</div>
                <div className="col-span-2"><span className="font-bold">ENTREGA:</span> {data.tipoActa === 'ENTREGA' ? ' [X]' : ' [ ]'} <span className="font-bold ml-2">RETIRO:</span> {data.tipoActa === 'RETIRO' ? ' [X]' : ' [ ]'}</div>
                <div className="col-span-3"><span className="font-bold">ID usuario en la red:</span> {data.idUsuarioRed}</div>
                <div className="col-span-3"><span className="font-bold">Nombre de Equipo:</span> {data.nombreEquipo}</div>
                <div className="col-span-6"><span className="font-bold">Responsable:</span> {data.responsable}</div>
            </div>
        </div>

        {/* Equipos y Accesorios */}
        <div className="grid grid-cols-3 gap-1 mb-1">
            <div className="col-span-2">
                <Table className="border border-black text-[9px]">
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-[80px] p-0.5 h-auto border-r border-black"></TableHead>
                            <TableHead className="p-0.5 h-auto border-r border-black">Placa</TableHead>
                            <TableHead className="p-0.5 h-auto border-r border-black">S/N</TableHead>
                            <TableHead className="p-0.5 h-auto border-r border-black">Marca</TableHead>
                            <TableHead className="p-0.5 h-auto">Modelo</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        <DeviceDetailsPreview type="Cpu" device={data.cpu} />
                        <DeviceDetailsPreview type="Monitor" device={data.monitor} />
                        <DeviceDetailsPreview type="Portátil" device={data.portatil} />
                        <DeviceDetailsPreview type="Impresora" device={data.impresora} />
                        <DeviceDetailsPreview type="Otro Dispositivo" device={data.otroDispositivo} />
                    </TableBody>
                </Table>
            </div>
             <div className="col-span-1 border border-black p-1 rounded-sm space-y-1">
                <h3 className="font-bold text-center text-[9px] mb-1">Accesorios</h3>
                <div className="grid grid-cols-2 gap-x-2 gap-y-0 text-[8px]">
                    {(['ddExt', 'diadema', 'memoriaUsb', 'guaya', 'mouse', 'teclado', 'adaptador', 'baseDisipadora'] as const).map(acc => (
                        <div key={acc} className="flex items-center gap-1"><Checkbox checked={data.accesorios?.[acc]} disabled className="h-3 w-3"/> <label>{acc.replace('ddExt', 'D.D EXT').replace('memoriaUsb', 'Memoria USB').replace('baseDisipadora', 'Base Disp.')}</label></div>
                    ))}
                </div>
                <p className="text-[8px] mt-1"><span className="font-bold">Desc. partes:</span> {data.accesorios?.descripcionPartes}</p>
            </div>
        </div>
        
        <div className="border border-black p-1 text-[9px] mb-1"><span className="font-bold">OBSERVACIONES:</span> {data.observacionesActa}</div>
        <div className="border border-black p-1 text-[9px] mb-1 flex items-center gap-2"><span className="font-bold">FORMATEO DISCO BAJO NIVEL:</span> <Checkbox checked={data.formateoBajoNivel} disabled/> <span className="text-[8px]">Aplica para todos los equipos retirados según procedimiento de formateo</span></div>
        
        <div className="border border-black p-1 text-[9px] mb-1">
            <h3 className="font-bold text-center mb-1">SOFTWARE INSTALADO</h3>
            <Table><TableHeader><TableRow><TableHead className="p-0.5 h-auto border-r border-black">Software</TableHead><TableHead className="p-0.5 h-auto">Versión</TableHead></TableRow></TableHeader>
                <TableBody>
                    {(data.softwareInstalado || []).map((item, index) => item.software && (<TableRow key={index}><TableCell className="p-0.5 border-r border-black">{item.software}</TableCell><TableCell className="p-0.5">{item.version}</TableCell></TableRow>))}
                </TableBody>
            </Table>
        </div>

        <div className="text-[7px]/[8px] space-y-0.5 border border-black p-1 mb-1">
            <p>El equipo de cómputo, accesorios y disco duro externo... se me entrega en condición de trabajo, el mismo estará bajo mi responsabilidad y cuidado...</p>
            <p>Toda la información que éste equipo... pueda contener... es considerada CONFIDENCIAL...</p>
            <p>En caso de tener el equipo... un daño o perjuicio por mal uso... serán bajo mi responsabilidad y costo...</p>
            <p>En caso de robo o pérdida usted se compromete a presentar y notificar inmediatamente...</p>
        </div>

        <div className="border border-black p-1 text-[8px] mb-1">
            <h3 className="font-bold text-center text-[9px] mb-1">INDUCCION ESPECIFICA NORMAS DE BUEN USO Y POLITICAS DE SEGURIDAD...</h3>
            <div className="flex justify-around">
                <div className="flex items-center gap-1"><Checkbox checked={data.induccion?.hardware} disabled /> Induccion buen uso de hardware y dispositivos</div>
                <div className="flex items-center gap-1"><Checkbox checked={data.induccion?.software} disabled /> Induccion buen uso de Software e internet</div>
                <div className="flex items-center gap-1"><Checkbox checked={data.induccion?.seguridad} disabled /> Induccion respaldo, seguridad...</div>
            </div>
        </div>

        <div className="border border-black p-1 text-[8px] mb-1">
            <h3 className="font-bold text-center text-[9px] mb-1">MANIFIESTO DE RESPALDO DE INFORMACION (RETIRO)</h3>
            <div className="flex items-center gap-2">
                <Checkbox checked={data.manifiestoRespaldo} disabled />
                <p>Soy consciente de la importancia de la información que maneje en mis labores. Por tanto, manifiesto que tengo respaldo, en la herramienta de respaldo dispuesta por la organización.</p>
            </div>
        </div>
        
        <div className="grid grid-cols-2 gap-2 mt-2 text-[9px]">
            <div className="border border-black p-1">
                <p>Entregado por:</p>
                <div className="h-16 flex items-center justify-center">
                    {data.entregadoPorFirma && <Image src={data.entregadoPorFirma} alt="Firma Entrega" width={120} height={60} className="object-contain"/>}
                </div>
                <p className="border-t border-black text-center pt-1">{data.entregadoPorNombre}</p>
            </div>
            <div className="border border-black p-1">
                <p>Recibido a conformidad por:</p>
                <div className="h-16 flex items-center justify-center">
                    {data.recibidoPorFirma && <Image src={data.recibidoPorFirma} alt="Firma Recibe" width={120} height={60} className="object-contain"/>}
                </div>
                 <p className="border-t border-black text-center pt-1">{data.recibidoPorNombre}</p>
            </div>
        </div>

        <div className="flex justify-between items-center text-[7px] mt-1">
            <p>FOR-TIC-07 Versión 03 Aprobado 2021-12-17<br/>Aprobó: Junta Directiva</p>
            <p className="font-bold">VIGILADO Supersalud</p>
        </div>
    </div>
  );
}
