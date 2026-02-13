
"use client";

import React from 'react';
import type { EntregaRetiroActaData } from '@/lib/schema';
import Image from 'next/image';
import { Checkbox } from './ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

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

  const validDevices = (data.equiposEntregados || []).filter(d => d.tipo);

  return (
    <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 border border-gray-300 text-[10px]/[12px] w-full max-w-4xl mx-auto printable-area" id={`entrega-retiro-${data.id || 'preview'}`}>
      {/* Header */}
      <div className="flex justify-between items-center mb-1">
        <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutual SER" width={140} height={50} data-ai-hint="company logo"/>
        <h1 className="font-bold text-sm text-center">FORMATO ACTA DE ENTREGA / RETIRO ACTIVOS TECNOLOGICOS</h1>
        <div className="flex items-center gap-2">
            <Image src="https://i.ibb.co/LQrM2Th/image.png" alt="ISO 9001" width={40} height={40} data-ai-hint="certification logo"/>
            <p className="font-bold text-red-500 text-base">{data.consecutivo}</p>
        </div>
      </div>

      {/* Main Info Table */}
      <table className="w-full border-collapse border border-black text-[9px] mt-2">
        <tbody>
          <tr>
            <td className="font-bold p-1 border-r border-black w-[15%] align-top">Objetivo:</td>
            <td className="p-1 break-words" colSpan={7}>{data.objetivo}</td>
          </tr>
          <tr>
            <td className="font-bold p-1 border-y border-black">No. Caso Zonatic:</td>
            <td className="p-1 border-y border-black" colSpan={7}>{data.noCaso || 'N/A'}</td>
          </tr>
          <tr className="bg-gray-100">
            <td colSpan={8} className="font-bold text-center p-1 border-b border-black">DATOS EQUIPO</td>
          </tr>
          <tr>
            <td className="font-bold p-1 border-r border-black">Fecha</td>
            <td className="p-1 border-r border-black">{data.fecha}</td>
            <td className="font-bold p-1 border-r border-black">Ubicación:</td>
            <td className="p-1" colSpan={5}>{data.ubicacion?.area}</td>
          </tr>
          <tr>
            <td className="font-bold p-1 border-r border-black">Nombre del usuario:</td>
            <td className="p-1 border-r border-black" colSpan={5}>{data.usuario?.nombre}</td>
            <td className="font-bold p-1 border-r border-black">C.C:</td>
            <td className="p-1">{data.usuario?.cc}</td>
          </tr>
          <tr>
            <td className="font-bold p-1 border-r border-black">Sede:</td>
            <td className="p-1 border-r border-black">{data.ubicacion?.sede}</td>
            <td className="font-bold p-1 border-r border-black">Piso:</td>
            <td className="p-1 border-r border-black">{data.ubicacion?.piso}</td>
            <td className="font-bold p-1 border-r border-black">Puesto:</td>
            <td className="p-1 border-r border-black">{data.ubicacion?.puesto}</td>
            <td className="font-bold p-1 border-r border-black">Teléfono:</td>
            <td className="p-1">{data.usuario?.telefono}</td>
          </tr>
          <tr>
            <td className="font-bold p-1 border-r border-black">ID usuario en la red:</td>
            <td className="p-1 border-r border-black" colSpan={3}>{data.usuario?.idRed}</td>
            <td className="font-bold p-1 border-r border-black">Nombre de Equipo:</td>
            <td className="p-1" colSpan={3}>{data.equipo?.nombreEquipo}</td>
          </tr>
          <tr>
            <td className="font-bold p-1 border-r border-black">Responsable:</td>
            <td className="p-1 border-r border-black" colSpan={3}>{data.equipo?.responsable}</td>
            <td className="font-bold p-1 border-r border-black text-center" colSpan={2}>ENTREGA: <span className="font-normal">{data.tipo === 'ENTREGA' ? 'X' : '_'}</span></td>
            <td className="p-1 border-r border-black text-center" colSpan={2}>RETIRO: <span className="font-normal">{data.tipo === 'RETIRO' ? 'X' : '_'}</span></td>
          </tr>
        </tbody>
      </table>
      
      <table className="w-full border-collapse border-l border-r border-black text-[9px]">
        <tbody>
           {/* Equipment Table */}
          <tr>
              <td colSpan={6} className="p-0 align-top w-2/3">
                   <table className="w-full h-full border-collapse">
                      <thead className="text-[8px] bg-gray-100 font-bold">
                          <tr>
                              <th className="p-1 border-b border-r border-black w-[20%]">Tipo</th>
                              <th className="p-1 border-b border-r border-black w-[20%]">Marca</th>
                              <th className="p-1 border-b border-r border-black w-[20%]">Modelo</th>
                              <th className="p-1 border-b border-r border-black w-[20%]">Serial</th>
                              <th className="p-1 border-b border-black w-[20%]">Placa</th>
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
              <td colSpan={2} className="p-1 align-top w-1/3 border-l border-t border-black">
                  <div className="p-1 grid grid-cols-2 gap-0.5">
                      {accessoryCheckboxes.map(item => (
                          <div key={item.name} className="flex items-center gap-1">
                              <Checkbox checked={(data.accesorios as any)?.[item.name]} disabled className="h-3 w-3"/>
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
        </tbody>
      </table>

      <table className="w-full border-collapse border text-[9px] border-black">
        <tbody>
          <tr>
            <td colSpan={8} className="p-1 border-b border-black"><span className="font-bold">OBSERVACIONES:</span> {data.observaciones}</td>
          </tr>
          <tr>
            <td colSpan={8} className="p-1 border-b border-black flex items-center gap-2">
                <Checkbox checked={data.retiro?.formateoBajoNivel} disabled className="h-3 w-3"/> 
                <span className="font-bold">FORMATEO DISCO BAJO NIVEL:</span> <span className="text-[8px]">Aplica para todos los equipos retirados según procedimiento de formateo</span>
            </td>
          </tr>
          <tr>
            <td colSpan={4} className="border-r border-black p-0 align-top">
                <h3 className="font-bold text-center text-[9px] p-1 bg-gray-100 border-b border-black">SOFTWARE INSTALADO</h3>
                <div className="p-2 text-xs">
                    {(data.softwareInstalado || []).join(', ')}
                </div>
            </td>
            <td colSpan={4} className="p-0 align-top">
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
                     {data.retiro && data.valorEquipo && (
                      <div className="mt-2 pt-2 border-t font-mono">
                        <p>Valor: {data.valorEquipo}</p>
                        {data.depreciacion?.fechaCompra && <p>Fecha Compra: {format(new Date(data.depreciacion.fechaCompra), 'dd/MM/yyyy')}</p>}
                        {data.depreciacion?.aniosUso && <p>Años de Uso: {data.depreciacion.aniosUso}</p>}
                      </div>
                    )}
                </div>
            </td>
          </tr>
          <tr>
            <td colSpan={8} className="p-1 text-center border-t border-black text-[8px]/[9px] italic">El equipo de cómputo, accesorios y disco duro externo (en caso que se asigne) relacionado anteriormente se me entrega en condición de trabajo, el mismo estará bajo mi responsabilidad y cuidado. Me comprometo no instalar ningún software que no esté autorizado por la Gerencia de Tecnología de la información de MUTUAL SER EPS-S.</td>
          </tr>
        </tbody>
      </table>
      
      <table className="w-full border-collapse border border-t-0 border-black text-[9px]">
        <tbody>
          <tr>
              <td className="p-1 text-center border-r border-black w-1/2">
                  <div className="h-16 flex items-center justify-center">
                      {data.firmas?.soporteURL && <Image src={data.firmas.soporteURL} alt="Firma Entrega" width={120} height={60} className="object-contain"/>}
                  </div>
                  <p className="border-t border-black pt-1">{data.datosFuncionario?.entrega?.nombre}</p>
                  <p className="font-bold bg-gray-100 p-1">Entregado por:</p>
              </td>
              <td className="p-1 text-center w-1/2">
                  <div className="h-16 flex items-center justify-center">
                      {data.firmas?.colaboradorURL && <Image src={data.firmas.colaboradorURL} alt="Firma Recibe" width={120} height={60} className="object-contain"/>}
                  </div>
                  <p className="border-t border-black pt-1">{data.datosFuncionario?.recibe?.nombre}</p>
                  <p className="font-bold bg-gray-100 p-1">Recibido a conformidad por:</p>
              </td>
          </tr>
           {data.tipo === 'REUBICACION' && (
              <>
                  <tr className="bg-gray-50"><td colSpan={2} className="font-bold text-center p-1 border-t border-black">Firmas de Reubicación</td></tr>
                  <tr>
                      <td className="p-1 text-center border-r border-black w-1/2">
                          <div className="h-16 flex items-center justify-center">
                              {data.firmas?.soporteOrigenURL && <Image src={data.firmas.soporteOrigenURL} alt="Firma Origen" width={120} height={60} className="object-contain"/>}
                          </div>
                          <p className="border-t border-black pt-1">{data.reubicacion?.origen.responsable}</p>
                          <p className="font-bold bg-gray-100 p-1">Soporte Origen</p>
                      </td>
                      <td className="p-1 text-center w-1/2">
                          <div className="h-16 flex items-center justify-center">
                              {data.firmas?.soporteDestinoURL && <Image src={data.firmas.soporteDestinoURL} alt="Firma Destino" width={120} height={60} className="object-contain"/>}
                          </div>
                          <p className="border-t border-black pt-1">{data.reubicacion?.destino.responsable}</p>
                          <p className="font-bold bg-gray-100 p-1">Soporte Destino</p>
                      </td>
                  </tr>
                  <tr>
                      <td colSpan={2} className="p-1 text-center">
                          <div className="h-16 flex items-center justify-center">
                               {data.firmas?.nuevoResponsableURL && <Image src={data.firmas.nuevoResponsableURL} alt="Firma Nuevo Responsable" width={120} height={60} className="object-contain"/>}
                          </div>
                          <p className="border-t border-black pt-1">{data.reubicacion?.destino.responsable}</p>
                          <p className="font-bold bg-gray-100 p-1">Nuevo Responsable (Si aplica)</p>
                      </td>
                  </tr>
              </>
          )}
        </tbody>
      </table>
        
      <div className="flex justify-between items-center text-[7px] mt-1">
          <p>FOR-TIC-07 Versión 02 Aprobado 2019-09-27<br/>Aprobó: Junta Directiva</p>
          <p className="font-bold">VIGILADO Supersalud</p>
      </div>
    </div>
  );
}
