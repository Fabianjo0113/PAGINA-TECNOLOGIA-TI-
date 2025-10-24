
"use client";

import React from 'react';
import type { ActaData } from '@/lib/schema';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import Image from 'next/image';
import { hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList } from '@/lib/schema';
import { cn } from '@/lib/utils';

interface MantenimientoPreviewProps {
    acta: ActaData;
}

const formatDatePart = (date: any, part: 'year' | 'month' | 'day') => {
    if (!date) return ' ';
    try {
        const dateObj = typeof date === 'string' ? new Date(date) : date;
        if (isNaN(dateObj.getTime())) return ' ';
        if (part === 'year') return format(dateObj, 'yyyy');
        if (part === 'month') return format(dateObj, 'MM');
        if (part === 'day') return format(dateObj, 'dd');
    } catch {
        return ' ';
    }
    return ' ';
};

const renderCheckbox = (value: boolean | undefined) => (value ? 'X' : ' ');

const TaskTable = ({ title, tasks, data }: { title: string, tasks: string[], data: Record<string, { aplica?: boolean; noAplica?: boolean }> | undefined }) => (
    <div className="mt-2">
        <h3 className="bg-gray-800 text-white font-bold text-center text-[9px] p-1">{title}</h3>
        <table className="w-full border-collapse border border-black">
            <thead>
                <tr className="bg-gray-200">
                    <th className="border border-black p-1 text-left text-[9px]">Descripción</th>
                    <th className="border border-black p-1 w-16 text-center text-[9px]">APLICA</th>
                    <th className="border border-black p-1 w-20 text-center text-[9px]">NO APLICA</th>
                </tr>
            </thead>
            <tbody>
                {tasks.map((task, index) => {
                    const taskKey = task.replace(/[^a-zA-Z0-9_]/g, '_').toUpperCase();
                    const taskData = data?.[taskKey];
                    return (
                        <tr key={`${task}-${index}`}>
                            <td className="border border-black p-1 text-[8px]">{task}</td>
                            <td className="border border-black p-1 text-center font-bold text-xs">{taskData?.aplica ? 'X' : ''}</td>
                            <td className="border border-black p-1 text-center font-bold text-xs">{taskData?.noAplica ? 'X' : ''}</td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    </div>
);

const Header = () => (
    <header className="flex justify-between items-center mb-2">
        <div className="flex items-center gap-2">
            <Image src="https://i.ibb.co/Xz2TQwL/icontec.png" alt="Icontec" width={50} height={50} data-ai-hint="logo company" />
            <Image src="https://i.ibb.co/yQJz2Pj/iqnet.png" alt="IQNet" width={50} height={50} data-ai-hint="logo company" />
        </div>
        <div className="flex-grow"></div>
        <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutualser" width={150} height={50} data-ai-hint="logo company" />
    </header>
);

const Footer = () => (
     <div className="text-center text-[8px] mt-4 font-bold">
        FOR-TIC-02 Versión 02(03) Aprobado 2019-09-27 | Aprueba: Junta Directiva
    </div>
);


export function MantenimientoPreview({ acta }: MantenimientoPreviewProps) {
    const equipos = acta.equipos || [];
    const componentes = acta.componentes || {};
    
    const findEquipo = (tipo: string) => equipos.find(e => e.tipo === tipo) || { modelo: '', serial: '', placa: '' };
    
    return (
        <div className="bg-white p-2 font-sans text-[10px] text-black space-y-4">
            {/* --- PAGE 1 --- */}
            <div className="max-w-4xl mx-auto border-2 border-black p-2 min-h-[95vh] flex flex-col">
                <Header />
                <div className="text-center text-[8px] mb-2">
                    <p>SC-CER812220 &nbsp;&nbsp;&nbsp;&nbsp; CO-SC-CER812220</p>
                    <p className="font-bold mt-1">FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS</p>
                </div>

                <div className="flex gap-2 mb-2">
                    <table className="w-1/4 border-collapse border border-black text-[9px]">
                         <thead>
                            <tr className="bg-gray-200">
                                <th colSpan={3} className="border border-black p-0.5 text-center">FECHA</th>
                            </tr>
                            <tr>
                                <th className="border border-black p-0.5 font-normal">AÑO</th>
                                <th className="border border-black p-0.5 font-normal">MES</th>
                                <th className="border border-black p-0.5 font-normal">DIA</th>
                            </tr>
                        </thead>
                        <tbody>
                             <tr>
                                <td className="border border-black p-1 text-center h-5">{formatDatePart(acta.fechaMantenimiento, 'year')}</td>
                                <td className="border border-black p-1 text-center">{formatDatePart(acta.fechaMantenimiento, 'month')}</td>
                                <td className="border border-black p-1 text-center">{formatDatePart(acta.fechaMantenimiento, 'day')}</td>
                            </tr>
                            <tr className="bg-gray-200">
                                <th colSpan={3} className="border border-black p-0.5 text-left">Semestre</th>
                            </tr>
                            <tr>
                                <td colSpan={3} className="border border-black p-1 text-center h-5">{acta.semestre}</td>
                            </tr>
                        </tbody>
                    </table>
                    <table className="w-3/4 border-collapse border border-black text-[9px]">
                        <tbody>
                            <tr>
                                <td className="border border-black p-1 bg-gray-200 font-bold w-1/5">Nombre de Usuario:</td>
                                <td className="border border-black p-1 w-2/5">{acta.nombreUsuario}</td>
                                <td className="border border-black p-1 bg-gray-200 font-bold w-[15%]">Cédula:</td>
                                <td className="border border-black p-1">{acta.cedula}</td>
                            </tr>
                            <tr>
                                <td className="border border-black p-1 bg-gray-200 font-bold">Cargo:</td>
                                <td className="border border-black p-1">{acta.cargo}</td>
                                <td className="border border-black p-1 bg-gray-200 font-bold">Nivel:</td>
                                <td className="border border-black p-1">{acta.nivel}</td>
                            </tr>
                             <tr>
                                <td className="border border-black p-1 bg-gray-200 font-bold">Sede:</td>
                                <td className="border border-black p-1">{acta.sede}</td>
                                <td className="border border-black p-1 bg-gray-200 font-bold">Piso:</td>
                                <td className="border border-black p-1">{acta.piso}</td>
                            </tr>
                            <tr>
                                <td className="border border-black p-1 bg-gray-200 font-bold">Teléfono:</td>
                                <td colSpan={3} className="border border-black p-1">{acta.tel}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                
                <div className="mb-2">
                    <h3 className="bg-gray-800 text-white font-bold text-center text-[9px] p-1">Datos del Equipo y dispositivos</h3>
                    <table className="w-full border-collapse border-l border-r border-b border-black text-[9px]">
                        <tbody>
                            {['ESCRITORIO', 'PORTATIL', 'MONITOR', 'IMPRESORA', 'ESCANER'].map(tipo => {
                                const equipo = findEquipo(tipo);
                                return (
                                    <tr key={tipo}>
                                        <td className="border-r border-b border-black p-1 bg-gray-200 font-bold w-1/6">{tipo}:</td>
                                        <td className="border-r border-b border-black p-1 w-1/3"><span className="font-bold">Modelo:</span> {equipo.modelo}</td>
                                        <td className="border-r border-b border-black p-1 w-1/3"><span className="font-bold">Serial:</span> {equipo.serial}</td>
                                        <td className="border-b border-black p-1 w-1/6"><span className="font-bold">Placa:</span> {equipo.placa}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                <table className="w-full border-collapse border border-black mb-2 text-[9px]">
                    <tbody>
                        <tr>
                            <td className="border-r border-black p-1 bg-gray-200 font-bold w-1/6">Componentes</td>
                            <td className="p-1">
                                {Object.entries(componentes).map(([key, value]) => (
                                    <span key={key} className="mr-3">{key} [{renderCheckbox(value)}]</span>
                                ))}
                            </td>
                        </tr>
                        <tr className="h-10">
                            <td className="border-r border-black p-1 bg-gray-200 font-bold align-top">NOVEDAD ENCONTRADA:</td>
                            <td className="p-1 align-top">{acta.novedadEncontrada}</td>
                        </tr>
                    </tbody>
                </table>
                <div className="flex-grow">
                    <TaskTable title="HARDWARE - SOFTWARE" tasks={hardwareSoftwareTasksList} data={acta.hardwareSoftwareTasks} />
                    <TaskTable title="CONECTIVIDAD - DATACENTER" tasks={conectividadTasksList} data={acta.conectividadTasks} />
                    <TaskTable title="CAPACITACION Y ORIENTACION" tasks={capacitacionTasksList} data={acta.capacitacionTasks} />
                </div>
                <Footer />
            </div>

            {/* --- PAGE 2 --- */}
            <div className="max-w-4xl mx-auto border-2 border-black p-2 min-h-[95vh] flex flex-col print-break-before">
                <Header />
                <div className="flex-grow">
                  <TaskTable title="EVIDENCIAS" tasks={evidenciasTasksList} data={acta.evidenciasTasks} />
                  <div className="mt-2">
                      <h3 className="bg-gray-800 text-white font-bold text-center text-sm p-1">OBSERVACIONES</h3>
                      <div className="border-l border-r border-b border-black p-1 min-h-[100px]">
                          <p>{acta.observaciones}</p>
                      </div>
                  </div>
                </div>

                <div className="mt-auto pt-8">
                    <div className="grid grid-cols-2 gap-8">
                        <div className="text-center">
                            <div className="h-28 flex items-center justify-center">
                                {acta.firmaRecibiFirma && <Image src={acta.firmaRecibiFirma} alt="Firma Recibe" width={250} height={100} className="object-contain" />}
                            </div>
                            <p className="border-t border-black mt-2 pt-1 text-xs">{acta.firmaRecibiNombre}</p>
                            <p className="font-bold text-xs">Recibí a conformidad</p>
                        </div>
                        <div className="text-center">
                            <div className="h-28 flex items-center justify-center">
                                {acta.firmaEntregaFirma && <Image src={acta.firmaEntregaFirma} alt="Firma Entrega" width={250} height={100} className="object-contain" />}
                            </div>
                            <p className="border-t border-black mt-2 pt-1 text-xs">{acta.firmaEntregaNombre}</p>
                            <p className="font-bold text-xs">Entregué a conformidad</p>
                        </div>
                    </div>
                    <Footer />
                </div>
            </div>
        </div>
    );
}
