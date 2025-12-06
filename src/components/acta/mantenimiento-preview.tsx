
"use client";

import React from 'react';
import type { ActaData } from '@/lib/schema';
import { format } from 'date-fns';
import Image from 'next/image';
import { hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList } from '@/lib/schema';

interface MantenimientoPreviewProps {
    acta: ActaData;
}

const formatDatePart = (date: any, part: 'year' | 'month' | 'day') => {
    if (!date) return ' ';
    try {
        const dateObj = typeof date === 'string' || date instanceof Date ? new Date(date) : date.toDate();
        if (isNaN(dateObj.getTime())) return ' ';
        if (part === 'year') return format(dateObj, 'yyyy');
        if (part === 'month') return format(dateObj, 'MM');
        if (part === 'day') return format(dateObj, 'dd');
    } catch {
        return ' ';
    }
    return ' ';
};

const renderCheckbox = (value: boolean | undefined) => (value ? '[X]' : '[ ]');

const TaskTable = ({ title, tasks, data }: { title: string, tasks: string[], data: Record<string, { aplica?: boolean; noAplica?: boolean }> | undefined }) => (
    <div className="mt-2 prevent-split">
        <h3 className="bg-[#1F2937] text-white font-bold text-center text-[9px] p-1">{title}</h3>
        <table className="w-full border-collapse border border-black text-[9px]">
            <thead>
                <tr className="bg-gray-100">
                    <th className="border border-black p-1 text-left">Descripción</th>
                    <th className="border border-black p-1 w-16 text-center">APLICA</th>
                    <th className="border border-black p-1 w-20 text-center">NO APLICA</th>
                </tr>
            </thead>
            <tbody>
                {tasks.map((task, index) => {
                    const taskKey = task.replace(/[^a-zA-Z0-9_]/g, '_').toUpperCase();
                    const taskData = data?.[taskKey];
                    return (
                        <tr key={`${task}-${index}`}>
                            <td className="border border-black p-1">{task}</td>
                            <td className="border border-black p-1 text-center font-bold text-xs">{taskData?.aplica ? 'X' : ''}</td>
                            <td className="border border-black p-1 text-center font-bold text-xs">{taskData?.noAplica ? 'X' : ''}</td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    </div>
);

const Footer = () => (
    <div className="w-full mt-auto pt-2 text-center text-[8px] font-bold">
        <p>FOR-TIC-02 Versión 02(03) Aprobado 2019-09-27 | Aprueba: Junta Directiva</p>
    </div>
);

export function MantenimientoPreview({ acta }: MantenimientoPreviewProps) {
    const equipos = acta.equipos || [];
    const componentes = acta.componentes || {};
    const equiposRegistrados = equipos.filter(e => e.tipo && (e.modelo || e.serial || e.placa));

    return (
      <>
        {/* Page 1 */}
        <div id="acta-page-1" className="bg-white p-4 font-sans text-black w-[210mm] min-h-[297mm] mx-auto flex flex-col shadow-lg border border-black">
             <div className="w-full mb-2 flex justify-between items-start">
                <div className="flex-1">
                    <Image src="https://i.ibb.co/LQrM2Th/image.png" alt="Icontec & IQNet" width={150} height={75} className="object-contain" data-ai-hint="company logo"/>
                </div>
                <div className="flex-1 text-center">
                     <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutual SER" width={200} height={80} className="object-contain mx-auto" data-ai-hint="company logo"/>
                </div>
                 <div className="flex-1"></div>
            </div>
            <div className="text-center text-[10px] font-bold my-2">
                <p>FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS</p>
            </div>
             <div className="flex gap-2 mb-2 text-[9px]">
                <table className="w-[25%] border-collapse border border-black">
                    <tbody>
                        <tr>
                            <td rowSpan={2} className="border border-black p-1 align-middle font-bold text-center bg-gray-100">FECHA</td>
                            <td className="border border-black p-0.5 text-center font-bold bg-gray-100">AÑO</td>
                            <td className="border border-black p-0.5 text-center font-bold bg-gray-100">MES</td>
                            <td className="border border-black p-0.5 text-center font-bold bg-gray-100">DIA</td>
                        </tr>
                         <tr>
                            <td className="border border-black p-1 text-center h-6">{formatDatePart(acta.fechaMantenimiento, 'year')}</td>
                            <td className="border border-black p-1 text-center">{formatDatePart(acta.fechaMantenimiento, 'month')}</td>
                            <td className="border border-black p-1 text-center">{formatDatePart(acta.fechaMantenimiento, 'day')}</td>
                        </tr>
                        <tr>
                            <td className="border border-black p-1 font-bold bg-gray-100">Semestre</td>
                            <td colSpan={3} className="border border-black p-1 text-center h-6">{acta.semestre}</td>
                        </tr>
                    </tbody>
                </table>
                <table className="w-[75%] border-collapse border border-black">
                    <tbody>
                        <tr>
                            <td className="border border-black p-1 font-bold bg-gray-100 w-[25%]">Nombre de Usuario:</td>
                            <td className="border border-black p-1">{acta.nombreUsuario}</td>
                            <td className="border border-black p-1 font-bold bg-gray-100 w-[12%]">Cedula:</td>
                            <td className="border border-black p-1 w-[20%]">{acta.cedula}</td>
                        </tr>
                         <tr>
                            <td className="border border-black p-1 font-bold bg-gray-100">Cargo:</td>
                            <td className="border border-black p-1">{acta.cargo}</td>
                             <td className="border border-black p-1 font-bold bg-gray-100">Nivel:</td>
                            <td className="border border-black p-1">{acta.nivel}</td>
                        </tr>
                         <tr>
                            <td className="border border-black p-1 font-bold bg-gray-100">Sede:</td>
                            <td className="border border-black p-1">{acta.sede}</td>
                            <td className="border border-black p-1 font-bold bg-gray-100">Piso:</td>
                            <td className="border border-black p-1">{acta.piso}</td>
                        </tr>
                        <tr>
                            <td colSpan={3} className="border-r border-black p-1 font-bold bg-gray-100">Teléfono:</td>
                            <td className="p-1">{acta.tel}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            
            <div className="mb-2 prevent-split">
                <table className="w-full border-collapse border border-black text-[9px]">
                    <thead>
                        <tr>
                            <th colSpan={4} className="bg-[#1F2937] text-white font-bold text-center p-1 border-b border-black">Datos del Equipo y dispositivos</th>
                        </tr>
                    </thead>
                     <tbody>
                        {equiposRegistrados.length > 0 && equiposRegistrados.map((equipo, index) => (
                            <tr key={`${equipo.serial || index}-${equipo.tipo}`}>
                                <td className="border-r border-b border-black p-1 bg-gray-100 font-bold w-[20%]">{equipo.tipo.replace('_', ' ')}</td>
                                <td className="border-r border-b border-black p-1 w-[30%]"><span className="font-bold">Modelo:</span> {equipo.modelo}</td>
                                <td className="border-r border-b border-black p-1 w-[30%]"><span className="font-bold">Serial:</span> {equipo.serial}</td>
                                <td className="border-b border-black p-1 w-[20%]"><span className="font-bold">Placa:</span> {equipo.placa}</td>
                            </tr>
                        ))}
                        <tr>
                            <td className="border-r border-b border-black p-1 bg-gray-100 font-bold">Componentes</td>
                            <td colSpan={3} className="p-1 border-b border-black">
                                {Object.entries(componentes).map(([key, value]) => (
                                    <span key={key} className="mr-3">{key} {renderCheckbox(value)}</span>
                                ))}
                            </td>
                        </tr>
                        <tr className="h-10">
                            <td className="border-r border-black p-1 bg-gray-100 font-bold align-top">NOVEDAD ENCONTRADA:</td>
                            <td colSpan={3} className="p-1 align-top">{acta.novedadEncontrada}</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div className="flex-grow space-y-4">
                 <TaskTable title="HARDWARE - SOFTWARE" tasks={hardwareSoftwareTasksList} data={acta.hardwareSoftwareTasks} />
                 <TaskTable title="CONECTIVIDAD - DATACENTER" tasks={conectividadTasksList} data={acta.conectividadTasks} />
            </div>
            <Footer />
        </div>

        {/* Page 2 */}
        <div id="acta-page-2" className="bg-white p-4 font-sans text-black w-[210mm] min-h-[297mm] mx-auto flex flex-col shadow-lg border border-black print-break-before">
             <div className="w-full mb-2 flex justify-between items-start">
                <div className="flex-1">
                    <Image src="https://i.ibb.co/LQrM2Th/image.png" alt="Icontec & IQNet" width={150} height={75} className="object-contain" data-ai-hint="company logo"/>
                </div>
                <div className="flex-1 text-center">
                     <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutual SER" width={200} height={80} className="object-contain mx-auto" data-ai-hint="company logo"/>
                </div>
                 <div className="flex-1"></div>
            </div>
            <div className="flex-grow">
                 <TaskTable title="CAPACITACION Y ORIENTACION" tasks={capacitacionTasksList} data={acta.capacitacionTasks} />
                 <TaskTable title="EVIDENCIAS" tasks={evidenciasTasksList} data={acta.evidenciasTasks} />
                 <div className="mt-2 prevent-split">
                     <h3 className="bg-[#1F2937] text-white font-bold text-center text-[9px] p-1">OBSERVACIONES</h3>
                    <div className="border border-black p-1 min-h-[120px] text-[9px]">
                        {acta.observaciones}
                    </div>
                </div>
                 <div className="mt-4 grid grid-cols-2 gap-4 prevent-split">
                    <div className="border border-black p-2 text-center text-[9px]">
                        <div className="h-28 flex items-center justify-center">
                            {acta.firmaRecibiFirma && <Image src={acta.firmaRecibiFirma} alt="Firma Recibe" width={150} height={75} className="object-contain"/>}
                        </div>
                        <p className="border-t border-black mt-2 pt-1">{acta.firmaRecibiNombre}</p>
                        <p className="font-bold">Recibí a conformidad</p>
                    </div>
                    <div className="border border-black p-2 text-center text-[9px]">
                         <div className="h-28 flex items-center justify-center">
                            {acta.firmaEntregaFirma && <Image src={acta.firmaEntregaFirma} alt="Firma Entrega" width={150} height={75} className="object-contain"/>}
                        </div>
                        <p className="border-t border-black mt-2 pt-1">{acta.firmaEntregaNombre}</p>
                        <p className="font-bold">Entregué a conformidad</p>
                    </div>
                </div>
            </div>
            <Footer />
        </div>
      </>
    );
}
