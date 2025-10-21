
"use client";

import React from 'react';
import type { ActaData } from '@/lib/schema';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList } from '@/lib/schema';

interface ActaPreviewProps {
  acta: ActaData & { id: string };
}

const InfoRow: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
    <tr>
        <td className="font-bold p-2 border border-slate-300">{label}</td>
        <td className="p-2 border border-slate-300">{value || 'N/A'}</td>
    </tr>
);

const TaskSection: React.FC<{ title: string; tasks: string[]; data: any }> = ({ title, tasks, data }) => (
    <div className="section mt-4">
        <h2 className="text-lg font-bold text-[#005baa] border-b-2 border-slate-300 pb-1 mb-2">{title}</h2>
        <ul className="list-none p-0">
            {tasks.map(task => {
                const taskKey = task.replace(/[^a-zA-Z0-9_]/g, '_').toUpperCase();
                const taskData = data?.[taskKey];
                if (taskData?.aplica) {
                    return <li key={task} className="before:content-['☑_'] before:text-green-600 before:font-bold">{task}</li>;
                }
                return null;
            })}
        </ul>
    </div>
);

export function ActaPreview({ acta }: ActaPreviewProps) {
  const allComponentes = acta.componentes ? Object.entries(acta.componentes).filter(([, value]) => value).map(([key]) => key).join(', ') : '';

  return (
    <div className="bg-white p-6 rounded-lg shadow-lg border border-slate-200">
        <header className="text-center mb-6">
            <h1 className="text-2xl font-bold text-[#005baa]">🛠️ Acta de Mantenimiento Preventivo – Sede {acta.sede}</h1>
        </header>

        <div className="section">
            <h2 className="text-xl font-bold text-[#005baa] border-b-2 border-slate-300 pb-1 mb-3">📅 Información General</h2>
            <table className="w-full border-collapse text-sm">
                <tbody>
                    <InfoRow label="Fecha" value={acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento), 'PPP', { locale: es }) : 'N/A'} />
                    <InfoRow label="Usuario" value={acta.nombreUsuario} />
                    <InfoRow label="Cédula" value={acta.cedula} />
                    <InfoRow label="Cargo" value={acta.cargo} />
                    <InfoRow label="Sede" value={`${acta.sede || ''} – Piso ${acta.piso || ''}`} />
                    <InfoRow label="Teléfono" value={acta.tel} />
                </tbody>
            </table>
        </div>

        <div className="section">
            <h2 className="text-xl font-bold text-[#005baa] border-b-2 border-slate-300 pb-1 mb-3">💻 Equipos Intervenidos</h2>
            <table className="w-full border-collapse text-sm">
                <thead>
                    <tr className="bg-blue-50">
                        <th className="font-bold p-2 border border-slate-300">Tipo</th>
                        <th className="font-bold p-2 border border-slate-300">Modelo</th>
                        <th className="font-bold p-2 border border-slate-300">Serial</th>
                        <th className="font-bold p-2 border border-slate-300">Placa</th>
                    </tr>
                </thead>
                <tbody>
                    {acta.equipos && acta.equipos.length > 0 ? (
                        acta.equipos.map((equipo, index) => (
                            <tr key={index}>
                                <td className="p-2 border border-slate-300">{equipo.tipo}</td>
                                <td className="p-2 border border-slate-300">{equipo.modelo || 'N/A'}</td>
                                <td className="p-2 border border-slate-300">{equipo.serial || 'N/A'}</td>
                                <td className="p-2 border border-slate-300">{equipo.placa || 'N/A'}</td>
                            </tr>
                        ))
                    ) : (
                        <tr><td colSpan={4} className="p-2 border border-slate-300 text-center text-muted-foreground">No se registraron equipos.</td></tr>
                    )}
                </tbody>
            </table>
        </div>

        <div className="section">
            <h2 className="text-xl font-bold text-[#005baa] border-b-2 border-slate-300 pb-1 mb-3">🔧 Componentes y Novedades</h2>
            <p className="text-green-600 font-bold mb-2">☑ {allComponentes || 'Ninguno seleccionado'}</p>
            <h3 className="font-semibold text-md text-slate-800">📝 Novedades</h3>
            <p className="text-sm text-slate-600 whitespace-pre-wrap">{acta.novedadEncontrada || 'Sin novedades.'}</p>
        </div>

        <div className="section">
            <h2 className="text-xl font-bold text-[#005baa] border-b-2 border-slate-300 pb-1 mb-3">🛠️ Actividades Realizadas</h2>
            <TaskSection title="Hardware y Software" tasks={hardwareSoftwareTasksList} data={acta.hardwareSoftwareTasks} />
            <TaskSection title="Conectividad y Datacenter" tasks={conectividadTasksList} data={acta.conectividadTasks} />
            <TaskSection title="Capacitación y Orientación" tasks={capacitacionTasksList} data={acta.capacitacionTasks} />
        </div>
        
        <div className="section">
            <h2 className="text-xl font-bold text-[#005baa] border-b-2 border-slate-300 pb-1 mb-3">📸 Evidencias y Seguimiento</h2>
            <TaskSection title="" tasks={evidenciasTasksList} data={acta.evidenciasTasks} />
            {acta.observaciones && (
                <>
                    <h3 className="font-semibold text-md text-slate-800 mt-4">Observaciones Adicionales</h3>
                    <p className="text-sm text-slate-600 whitespace-pre-wrap">{acta.observaciones}</p>
                </>
            )}
        </div>

        <div className="section">
            <h2 className="text-xl font-bold text-[#005baa] border-b-2 border-slate-300 pb-1 mb-3">🗒️ Conformidad</h2>
            <div className="flex flex-col sm:flex-row justify-between gap-4 mt-4 text-sm">
                <div className="flex-1 p-3 border border-slate-300 bg-slate-50 rounded">
                    <strong>Recibí a conformidad:</strong><br/> {acta.firmaRecibiNombre || 'N/A'}
                </div>
                <div className="flex-1 p-3 border border-slate-300 bg-slate-50 rounded">
                    <strong>Entregué a conformidad:</strong><br/> {acta.firmaEntregaNombre || 'N/A'}
                </div>
            </div>
        </div>

        <footer className="mt-6 text-xs text-center text-slate-500">
            <p>FOR-TIC-02 Versión 02(03) Aprobado 2019-09-27 | Aprueba: Junta Directiva</p>
        </footer>
    </div>
  );
}
