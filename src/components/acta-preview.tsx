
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
    "Actualizar inventario"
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
    <div className="bg-white p-4 sm:p-6 md:p-8 font-sans text-gray-900 shadow-lg rounded-lg border border-gray-200">
      <style jsx global>{`
        .preview-h1 {
          font-size: 1.25rem;
          color: #1a3a6e;
          padding-bottom: 0.5rem;
          border-bottom: 2px solid #e5e7eb;
          text-align: center;
          margin-bottom: 1rem;
        }
        .section h2 {
          font-size: 1rem;
          color: #1a3a6e;
          margin-bottom: 0.75rem;
          border-bottom: 1px solid #e5e7eb;
          padding-bottom: 0.25rem;
          font-weight: 600;
        }
        .preview-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 0.8rem;
        }
        .preview-table th, .preview-table td {
          padding: 0.5rem;
          border: 1px solid #e5e7eb;
          text-align: left;
        }
        .preview-table th {
          background-color: #f3f4f6;
          font-weight: 600;
        }
        .preview-ul {
          margin: 0;
          padding-left: 1.25rem;
          font-size: 0.8rem;
        }
        .preview-ul li {
          margin-bottom: 0.25rem;
        }
        .badge-preview {
          display: inline-block;
          background-color: #e0e7ff;
          color: #3730a3;
          padding: 0.25rem 0.6rem;
          border-radius: 9999px;
          font-size: 0.7rem;
          font-weight: 500;
          margin-right: 0.4rem;
          margin-bottom: 0.4rem;
        }
      `}</style>
      <div className="container-preview">
        <h1 className="preview-h1">Checklist de Mantenimiento Preventivo</h1>
        
        <div className="text-right mb-4">
            <p className="font-bold text-red-600 text-lg">Acta: {acta.consecutivo}</p>
        </div>

        <div className="section">
          <h2>Información General</h2>
          <table className="preview-table">
            <tbody>
              <tr>
                <th>Fecha Mantenimiento</th>
                <td>{acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento), 'PPP', { locale: es }) : 'N/A'}</td>
                <th>Usuario</th>
                <td>{acta.nombreUsuario}</td>
              </tr>
              <tr>
                <th>Cédula</th>
                <td>{acta.cedula}</td>
                <th>Cargo</th>
                <td>{acta.cargo}</td>
              </tr>
              <tr>
                <th>Sede</th>
                <td>{acta.sede}</td>
                <th>Piso</th>
                <td>{acta.piso}</td>
              </tr>
              <tr>
                <th>Teléfono</th>
                <td colSpan={3}>{acta.tel}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="section">
          <h2>Equipos Intervenidos</h2>
          <table className="preview-table">
            <thead>
              <tr><th>Tipo</th><th>Modelo</th><th>Serial</th><th>Placa</th></tr>
            </thead>
            <tbody>
              {equipos.map((equipo, index) => (
                <tr key={index}>
                  <td>{equipo.tipo}</td>
                  <td>{equipo.modelo || 'N/A'}</td>
                  <td>{equipo.serial || 'N/A'}</td>
                  <td>{equipo.placa || 'N/A'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="section">
          <h2>Componentes Revisados y Novedades</h2>
          <div className="p-2 border rounded-md bg-gray-50">
            {acta.componentes && Object.entries(acta.componentes).filter(([, value]) => value).length > 0 ? (
                Object.entries(acta.componentes).filter(([, value]) => value).map(([key]) => (
                    <span key={key} className="badge-preview">{key}</span>
                ))
            ) : (
                <p className="text-xs text-gray-500">No se seleccionaron componentes.</p>
            )}
          </div>
          {allNovedades.length > 0 && (
            <div className="mt-4">
              <h3 className="font-semibold text-sm">Novedades Detectadas:</h3>
              <ul className="preview-ul list-disc">
                {allNovedades.map((novedad, index) => <li key={index}>{novedad}</li>)}
              </ul>
            </div>
          )}
        </div>

        <div className="grid md:grid-cols-3 gap-6 section">
            <div>
              <h2>Actividades Técnicas</h2>
              <ul className="preview-ul">
                  {actividadesTecnicas.map((actividad) => <li key={actividad}>✔ {actividad}</li>)}
              </ul>
            </div>
             <div>
              <h2>Capacitación y Conectividad</h2>
              <ul className="preview-ul">
                  {capacitacionYConectividad.map((item) => <li key={item}>✔ {item}</li>)}
              </ul>
            </div>
             <div>
              <h2>Evidencias y Seguimiento</h2>
              <ul className="preview-ul">
                  {evidenciasYSeguimiento.map((item) => <li key={item}>✔ {item}</li>)}
              </ul>
            </div>
        </div>

        <div className="section">
            <h2>Observaciones</h2>
            <p className="text-sm p-3 border rounded-md bg-gray-50 min-h-[50px]">{acta.observaciones || 'No se registraron observaciones adicionales.'}</p>
        </div>

        <div className="section grid md:grid-cols-2 gap-6 items-start">
            <div>
              <h2 className="text-center">Firma de Entrega</h2>
              <div className="flex flex-col items-center mt-2">
                {acta.firmaEntregaFirma && <img src={acta.firmaEntregaFirma} alt="Firma Entrega" className="h-20 w-auto" />}
                <div className="border-t border-gray-400 w-full max-w-xs mt-2 pt-1 text-center">
                  <p>{acta.firmaEntregaNombre}</p>
                  <p className="text-xs text-gray-500">Entregué a conformidad</p>
                </div>
              </div>
            </div>
             <div>
              <h2 className="text-center">Firma de Recibido</h2>
               <div className="flex flex-col items-center mt-2">
                {acta.firmaRecibiFirma && <img src={acta.firmaRecibiFirma} alt="Firma Recibido" className="h-20 w-auto" />}
                <div className="border-t border-gray-400 w-full max-w-xs mt-2 pt-1 text-center">
                  <p>{acta.firmaRecibiNombre}</p>
                  <p className="text-xs text-gray-500">Recibí a conformidad</p>
                </div>
              </div>
            </div>
        </div>

        <div className="text-center text-xs text-gray-500 mt-6 pt-4 border-t">
          FOR-TIC-02 Versión 02(03) Aprobado 2019-09-27 | Aprueba: Junta Directiva
        </div>
      </div>
    </div>
  );
}
