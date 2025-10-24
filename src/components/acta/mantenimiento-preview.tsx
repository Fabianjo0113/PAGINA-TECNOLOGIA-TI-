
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
        <h3 className="bg-gray-800 text-white font-bold text-center text-[9px] p-1">{title}</h3>
        <table className="w-full border-collapse border border-black text-[9px]">
            <thead>
                <tr className="bg-gray-200">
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

const Header = () => (
     <div className="w-full mb-2">
        <Image src="https://i.ibb.co/gMPKRrc7/ECABEZADO-TABLA-DE-VIATICOS.png" alt="Encabezado" width={1200} height={150} className="w-full h-auto object-contain" />
    </div>
);

const Footer = () => (
    <div className="w-full mt-auto pt-2">
        <Image src="https://i.ibb.co/3yZHWdwP/PIE-DE-PAGINA-VIATICOS.png" alt="Pie de página" width={1200} height={60} className="w-full h-auto object-contain" />
    </div>
);

export function MantenimientoPreview({ acta }: MantenimientoPreviewProps) {
    const equipos = acta.equipos || [];
    const componentes = acta.componentes || {};
    
    const findEquipo = (tipo: string) => equipos.find(e => e.tipo === tipo) || { modelo: '', serial: '', placa: '' };

    return (
      <>
        {/* Page 1 */}
        <div id="acta-page-1" className="bg-white p-4 font-sans text-black w-[210mm] min-h-[297mm] mx-auto flex flex-col shadow-lg border border-black">
            <Header />
            <div className="text-center text-[10px] font-bold my-2">
                <p>FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS</p>
            </div>
             <div className="flex gap-2 mb-2 text-[9px]">
                <table className="w-1/4 border-collapse border border-black">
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
                            <td className="border border-black p-1 text-center h-6">{formatDatePart(acta.fechaMantenimiento, 'year')}</td>
                            <td className="border border-black p-1 text-center">{formatDatePart(acta.fechaMantenimiento, 'month')}</td>
                            <td className="border border-black p-1 text-center">{formatDatePart(acta.fechaMantenimiento, 'day')}</td>
                        </tr>
                        <tr className="bg-gray-200">
                            <th colSpan={3} className="border border-black p-0.5 text-left font-bold">Semestre</th>
                        </tr>
                        <tr>
                            <td colSpan={3} className="border border-black p-1 text-center h-6">{acta.semestre}</td>
                        </tr>
                    </tbody>
                </table>
                <table className="w-3/4 border-collapse border border-black">
                    <tbody>
                        <tr>
                            <td className="border border-black p-1 bg-gray-200 font-bold w-[25%]">Nombre de Usuario:</td>
                            <td className="border border-black p-1">{acta.nombreUsuario}</td>
                            <td className="border border-black p-1 bg-gray-200 font-bold w-[12%]">Cédula:</td>
                            <td className="border border-black p-1 w-[20%]">{acta.cedula}</td>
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
                            <td colSpan={2} className="border border-black p-1"></td>
                            <td className="border border-black p-1 bg-gray-200 font-bold">Tel:</td>
                            <td className="border border-black p-1">{acta.tel}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
             <div className="mb-2 prevent-split">
                <h3 className="bg-gray-800 text-white font-bold text-center text-[9px] p-1">Datos del Equipo y dispositivos</h3>
                <table className="w-full border-collapse border border-black text-[9px]">
                    <tbody>
                        {['PORTATIL', 'MONITOR', 'IMPRESORA', 'ESCRITORIO', 'ESCANER'].map(tipo => {
                            const equipo = findEquipo(tipo);
                                return (
                                    <tr key={tipo}>
                                        <td className="border-r border-b border-black p-1 bg-gray-200 font-bold w-[12%]">{tipo}:</td>
                                        <td className="border-r border-b border-black p-1 w-[38%]"><span className="font-bold">Modelo:</span> {equipo.modelo}</td>
                                        <td className="border-r border-b border-black p-1 w-[35%]"><span className="font-bold">Serial:</span> {equipo.serial}</td>
                                        <td className="border-b border-black p-1 w-[15%]"><span className="font-bold">Placa:</span> {equipo.placa}</td>
                                    </tr>
                                );
                        })}
                    </tbody>
                </table>
                 <table className="w-full border-collapse border-x border-b border-black text-[9px]">
                   <tbody>
                      <tr>
                        <td className="border-r border-b border-black p-1 bg-gray-200 font-bold w-[12%]">Componentes</td>
                        <td className="p-1 border-b border-black">
                            {Object.entries(componentes).map(([key, value]) => (
                                <span key={key} className="mr-3">{key} {renderCheckbox(value)}</span>
                            ))}
                        </td>
                      </tr>
                      <tr className="h-10">
                          <td className="border-r border-black p-1 bg-gray-200 font-bold align-top">NOVEDAD ENCONTRADA:</td>
                          <td className="p-1 align-top">{acta.novedadEncontrada}</td>
                      </tr>
                    </tbody>
                </table>
            </div>
            <div className="flex-grow space-y-4">
                 <TaskTable title="HARDWARE - SOFTWARE" tasks={hardwareSoftwareTasksList} data={acta.hardwareSoftwareTasks} />
                 <TaskTable title="CONECTIVIDAD - DATACENTER" tasks={conectividadTasksList} data={acta.conectividadTasks} />
                 <TaskTable title="CAPACITACION Y ORIENTACION" tasks={capacitacionTasksList} data={acta.capacitacionTasks} />
            </div>
            <Footer />
        </div>

        {/* Page 2 */}
        <div id="acta-page-2" className="bg-white p-4 font-sans text-black w-[210mm] min-h-[297mm] mx-auto flex flex-col shadow-lg border border-black print-break-before">
            <Header />
            <div className="flex-grow">
                 <TaskTable title="EVIDENCIAS" tasks={evidenciasTasksList} data={acta.evidenciasTasks} />
                 <div className="mt-2 prevent-split">
                     <h3 className="bg-gray-800 text-white font-bold text-center text-[9px] p-1">OBSERVACIONES</h3>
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
