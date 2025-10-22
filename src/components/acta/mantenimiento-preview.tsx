"use client";

import React from 'react';
import type { ActaData } from '@/lib/schema';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface MantenimientoPreviewProps {
    acta: ActaData;
}

export function MantenimientoPreview({ acta }: MantenimientoPreviewProps) {
    
    const formatDate = (date: any) => {
        if (!date) return 'N/A';
        try {
            // Handle both Date objects and ISO strings
            const dateObj = typeof date === 'string' ? new Date(date) : date;
            return format(dateObj, 'dd/MM/yyyy', { locale: es });
        } catch {
            return 'Fecha inválida';
        }
    };
    
    const renderTasks = (tasks: Record<string, { aplica?: boolean; noAplica?: boolean }> | undefined) => {
        if (!tasks) return <li>No hay tareas definidas.</li>;
        return Object.entries(tasks)
            .filter(([, value]) => value.aplica)
            .map(([key]) => (
                <li key={key}>{key.replace(/_/g, ' ')}</li>
            ));
    };

  return (
    <div className="bg-[#f5f7fa] p-10 font-['Helvetica_Neue',_sans-serif] text-[#2c3e50]">
      <div className="container max-w-4xl mx-auto bg-white p-10 rounded-xl shadow-[0_0_20px_rgba(0,0,0,0.05)]">
        <h1 className="text-center text-3xl text-[#005baa] mb-8 pb-2 border-b-2 border-gray-200">
          Acta de Mantenimiento Preventivo – {acta.sede}
        </h1>

        <div className="mb-10">
          <h2 className="text-xl text-[#005baa] mb-2 pb-1 border-b border-gray-300">
            Información General
          </h2>
          <table className="w-full border-collapse mt-2">
            <tbody>
              <tr>
                <th className="p-3 border border-gray-200 text-left bg-gray-100 font-semibold">Fecha:</th>
                <td className="p-3 border border-gray-200 text-left">{formatDate(acta.fechaMantenimiento)}</td>
              </tr>
              <tr>
                <th className="p-3 border border-gray-200 text-left bg-gray-100 font-semibold">Usuario:</th>
                <td className="p-3 border border-gray-200 text-left">{acta.nombreUsuario}</td>
              </tr>
              <tr>
                <th className="p-3 border border-gray-200 text-left bg-gray-100 font-semibold">Cédula:</th>
                <td className="p-3 border border-gray-200 text-left">{acta.cedula}</td>
              </tr>
              <tr>
                <th className="p-3 border border-gray-200 text-left bg-gray-100 font-semibold">Cargo:</th>
                <td className="p-3 border border-gray-200 text-left">{acta.cargo}</td>
              </tr>
              <tr>
                <th className="p-3 border border-gray-200 text-left bg-gray-100 font-semibold">Sede:</th>
                <td className="p-3 border border-gray-200 text-left">{acta.sede} – Piso {acta.piso}</td>
              </tr>
              <tr>
                <th className="p-3 border border-gray-200 text-left bg-gray-100 font-semibold">Teléfono:</th>
                <td className="p-3 border border-gray-200 text-left">{acta.tel}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {acta.equipos && acta.equipos.length > 0 && (
          <div className="mb-10">
            <h2 className="text-xl text-[#005baa] mb-2 pb-1 border-b border-gray-300">
              Equipos Intervenidos
            </h2>
            <table className="w-full border-collapse mt-2">
              <thead>
                <tr>
                  <th className="p-3 border border-gray-200 text-left bg-gray-100 font-semibold">Tipo</th>
                  <th className="p-3 border border-gray-200 text-left bg-gray-100 font-semibold">Modelo</th>
                  <th className="p-3 border border-gray-200 text-left bg-gray-100 font-semibold">Serial</th>
                  <th className="p-3 border border-gray-200 text-left bg-gray-100 font-semibold">Placa</th>
                </tr>
              </thead>
              <tbody>
                {acta.equipos.map((equipo, index) => (
                  <tr key={index}>
                    <td className="p-3 border border-gray-200 text-left">{equipo.tipo}</td>
                    <td className="p-3 border border-gray-200 text-left">{equipo.modelo}</td>
                    <td className="p-3 border border-gray-200 text-left">{equipo.serial}</td>
                    <td className="p-3 border border-gray-200 text-left">{equipo.placa}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mb-10">
          <h2 className="text-xl text-[#005baa] mb-2 pb-1 border-b border-gray-300">
            Componentes Revisados
          </h2>
          <p>
            {Object.entries(acta.componentes || {}).map(([key, value]) => value && (
                <span key={key} className="inline-block bg-[#005baa] text-white px-2 py-1 rounded-md text-sm mr-2">✔ {key}</span>
            ))}
          </p>
          <h3 className="text-lg mt-4">Novedades</h3>
          <p className="whitespace-pre-wrap">{acta.novedadEncontrada || 'Ninguna.'}</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
            <div>
                <h2 className="text-xl text-[#005baa] mb-2 pb-1 border-b border-gray-300">Actividades Técnicas</h2>
                <ul className="list-disc pl-5 space-y-1">{renderTasks(acta.hardwareSoftwareTasks)}</ul>
            </div>
             <div>
                <h2 className="text-xl text-[#005baa] mb-2 pb-1 border-b border-gray-300">Capacitación y Conectividad</h2>
                <ul className="list-disc pl-5 space-y-1">{renderTasks(acta.capacitacionTasks)}</ul>
                 <ul className="list-disc pl-5 space-y-1">{renderTasks(acta.conectividadTasks)}</ul>
            </div>
        </div>

        <div className="mb-10">
          <h2 className="text-xl text-[#005baa] mb-2 pb-1 border-b border-gray-300">
            Evidencias y Seguimiento
          </h2>
          <ul className="list-disc pl-5 space-y-1">{renderTasks(acta.evidenciasTasks)}</ul>
        </div>
        
         <div className="mb-10">
          <h2 className="text-xl text-[#005baa] mb-2 pb-1 border-b border-gray-300">
            Observaciones Adicionales
          </h2>
          <p className="whitespace-pre-wrap">{acta.observaciones || 'Sin observaciones adicionales.'}</p>
        </div>


        <div className="mb-10">
          <h2 className="text-xl text-[#005baa] mb-2 pb-1 border-b border-gray-300">
            Conformidad
          </h2>
          <div className="flex justify-between mt-8">
            <div className="w-[48%] bg-gray-100 p-4 rounded-lg border border-gray-300">
              <p className="font-bold">Recibí a conformidad:</p>
              {acta.firmaRecibiFirma && <img src={acta.firmaRecibiFirma} alt="Firma Recibido" className="h-20 mx-auto" />}
              <p className="text-center mt-2 border-t pt-1">{acta.firmaRecibiNombre}</p>
            </div>
            <div className="w-[48%] bg-gray-100 p-4 rounded-lg border border-gray-300">
              <p className="font-bold">Entregué a conformidad:</p>
              {acta.firmaEntregaFirma && <img src={acta.firmaEntregaFirma} alt="Firma Entrega" className="h-20 mx-auto" />}
              <p className="text-center mt-2 border-t pt-1">{acta.firmaEntregaNombre}</p>
            </div>
          </div>
        </div>

        <div className="text-center text-xs text-gray-500 mt-10">
          FOR-TIC-02 Versión 02(03) Aprobado 2019-09-27 | Aprueba: Junta Directiva
        </div>
      </div>
    </div>
  );
}
