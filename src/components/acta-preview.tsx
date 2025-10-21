
"use client";

import React from 'react';
import type { ActaData } from '@/lib/schema';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface ActaPreviewProps {
  acta: ActaData & { id: string };
}

export function ActaPreview({ acta }: ActaPreviewProps) {
  const equipos = Array.isArray(acta.equipos) ? acta.equipos : [];
  
  const actividadesTecnicas = [
    "Limpieza interna y externa del equipo",
    "Limpieza de dispositivos Digiturno",
    "Configuración y limpieza de periféricos",
    "Limpieza lógica y tabla de homogenización",
    "Revisión y desinstalación de apps no homologadas",
    "Validación de accesos y funcionamiento de aplicaciones",
    "Verificación y actualización de antivirus",
    "Actualización de inventario"
  ];

  const capacitacionYConectividad = [
    "Verificación de dispositivos de telecomunicaciones",
    "Capacitación en seguridad de la información y respaldo en OneDrive",
    "Explicación de cambio de contraseñas vía autoservicio",
    "Orientación sobre uso de JSM y canales de contacto",
    "Resolución de dudas e inquietudes del usuario"
  ];

  const evidenciasYSeguimiento = [
    "Registro fotográfico en OneDrive",
    "Actividad documentada en herramienta de proyectos",
    "Formato de viáticos firmado"
  ];

  const allNovedades = acta.novedadEncontrada ? acta.novedadEncontrada.split('\n').filter(n => n.trim() !== '') : [];

  return (
    <div className="bg-white p-10 font-sans text-gray-800">
      <div className="max-w-4xl mx-auto bg-white p-10 rounded-xl shadow-2xl border border-gray-200">
        <h1 className="text-center text-2xl font-bold text-blue-800 mb-6 border-b-2 pb-4">
          🛠️ Acta de Mantenimiento Preventivo – Sede {acta.sede}
        </h1>

        <div className="mb-10">
          <h2 className="text-lg font-semibold text-blue-800 mb-2 border-b pb-2">📅 Información General</h2>
          <table className="w-full">
            <tbody>
              <tr><td className="font-semibold p-2">Fecha:</td><td className="p-2">{acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento), 'PPP', { locale: es }) : 'N/A'}</td></tr>
              <tr><td className="font-semibold p-2">Usuario:</td><td className="p-2">{acta.nombreUsuario}</td></tr>
              <tr><td className="font-semibold p-2">Cédula:</td><td className="p-2">{acta.cedula}</td></tr>
              <tr><td className="font-semibold p-2">Cargo:</td><td className="p-2">{acta.cargo}</td></tr>
              <tr><td className="font-semibold p-2">Sede:</td><td className="p-2">{acta.sede} – Piso {acta.piso}</td></tr>
              <tr><td className="font-semibold p-2">Teléfono:</td><td className="p-2">{acta.tel}</td></tr>
            </tbody>
          </table>
        </div>

        <div className="mb-10">
          <h2 className="text-lg font-semibold text-blue-800 mb-2 border-b pb-2">💻 Equipos Intervenidos</h2>
          <table className="w-full">
            <thead>
              <tr className="bg-blue-50">
                <th className="p-2 font-semibold">Tipo</th>
                <th className="p-2 font-semibold">Modelo</th>
                <th className="p-2 font-semibold">Serial</th>
                <th className="p-2 font-semibold">Placa</th>
              </tr>
            </thead>
            <tbody>
              {equipos.map((equipo, index) => (
                <tr key={index}>
                  <td className="p-2">{equipo.tipo}</td>
                  <td className="p-2">{equipo.modelo || 'N/A'}</td>
                  <td className="p-2">{equipo.serial || 'N/A'}</td>
                  <td className="p-2">{equipo.placa || 'N/A'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mb-10">
          <h2 className="text-lg font-semibold text-blue-800 mb-2 border-b pb-2">🔧 Componentes Revisados y Novedades</h2>
          <div className="my-2">
            {acta.componentes && Object.entries(acta.componentes).filter(([, value]) => value).map(([key]) => (
                <span key={key} className="inline-block bg-blue-800 text-white py-1 px-3 rounded-full text-xs font-semibold mr-2 mb-2">
                  ✔ {key}
                </span>
            ))}
          </div>
          {allNovedades.length > 0 && (
            <>
              <h3 className="font-semibold mt-4">Novedades Detectadas:</h3>
              <ul className="list-disc list-inside mt-2 space-y-1">
                {allNovedades.map((novedad, index) => <li key={index}>{novedad}</li>)}
              </ul>
            </>
          )}
        </div>

        <div className="mb-10">
          <h2 className="text-lg font-semibold text-blue-800 mb-2 border-b pb-2">🛠️ Actividades Técnicas</h2>
          <ul className="list-none p-0 space-y-2">
            {actividadesTecnicas.map((actividad) => <li key={actividad} className="flex items-center"><span className="text-green-500 font-bold mr-2">☑</span> {actividad}</li>)}
          </ul>
        </div>
        
        <div className="mb-10">
          <h2 className="text-lg font-semibold text-blue-800 mb-2 border-b pb-2">🌐 Capacitación y Conectividad</h2>
          <ul className="list-none p-0 space-y-2">
            {capacitacionYConectividad.map((item) => <li key={item} className="flex items-center"><span className="text-green-500 font-bold mr-2">☑</span> {item}</li>)}
          </ul>
        </div>
        
        <div className="mb-10">
          <h2 className="text-lg font-semibold text-blue-800 mb-2 border-b pb-2">📸 Evidencias y Seguimiento</h2>
          <ul className="list-none p-0 space-y-2">
            {evidenciasYSeguimiento.map((item) => <li key={item} className="flex items-center"><span className="text-green-500 font-bold mr-2">☑</span> {item}</li>)}
          </ul>
        </div>

        <div className="mb-10">
          <h2 className="text-lg font-semibold text-blue-800 mb-2 border-b pb-2">🗒️ Conformidad</h2>
          <div className="flex justify-between mt-4">
            <div className="w-[48%] bg-gray-50 p-4 border rounded-lg">
              <strong>Recibí a conformidad:</strong><br/>{acta.firmaRecibiNombre}
            </div>
            <div className="w-[48%] bg-gray-50 p-4 border rounded-lg">
              <strong>Entregué a conformidad:</strong><br/>{acta.firmaEntregaNombre}
            </div>
          </div>
        </div>

        <div className="text-center text-xs text-gray-500 mt-10 pt-4 border-t">
          FOR-TIC-02 Versión 02(03) Aprobado 2019-09-27 | Aprueba: Junta Directiva
        </div>
      </div>
    </div>
  );
}
