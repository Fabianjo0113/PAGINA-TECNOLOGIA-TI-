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
    <div className="bg-white p-4 sm:p-10 font-sans text-gray-800">
        <style jsx global>{`
            body {
                font-family: 'Helvetica Neue', sans-serif;
                background-color: #f5f7fa;
                color: #2c3e50;
            }
            .container-preview {
                max-width: 960px;
                margin: auto;
                background: #ffffff;
                padding: 20px sm:40px;
                border-radius: 12px;
                box-shadow: 0 0 20px rgba(0,0,0,0.05);
            }
            .preview-h1 {
                text-align: center;
                font-size: 1.5em; /* Adjusted for better fit */
                color: #005baa;
                margin-bottom: 20px;
                border-bottom: 2px solid #e0e0e0;
                padding-bottom: 10px;
            }
            .section {
                margin-bottom: 30px;
            }
            .section h2 {
                font-size: 1.1em; /* Adjusted */
                color: #005baa;
                margin-bottom: 10px;
                border-bottom: 1px solid #ccc;
                padding-bottom: 5px;
            }
            .preview-table {
                width: 100%;
                border-collapse: collapse;
                margin-top: 10px;
                font-size: 0.8rem; /* Adjusted */
            }
            .preview-table th, .preview-table td {
                padding: 8px; /* Adjusted */
                border: 1px solid #e0e0e0;
                text-align: left;
            }
            .preview-table th {
                background-color: #f0f4f8;
                font-weight: 600;
            }
            .preview-ul {
                margin: 0;
                padding-left: 20px;
                font-size: 0.8rem; /* Adjusted */
            }
            .preview-ul li {
                margin-bottom: 4px; /* Adjusted */
            }
            .badge {
                display: inline-block;
                background-color: #005baa;
                color: #fff;
                padding: 3px 8px; /* Adjusted */
                border-radius: 6px;
                font-size: 0.75em; /* Adjusted */
                margin-right: 6px;
                margin-bottom: 4px; /* Added for wrap */
            }
            .conformidad {
                display: flex;
                flex-direction: column;
                gap: 15px; /* Added gap */
                sm:flex-direction: row;
                justify-content: space-between;
                margin-top: 20px;
            }
            .conformidad div {
                width: 100%;
                sm:width: 48%;
                background-color: #f9f9f9;
                padding: 10px; /* Adjusted */
                border-radius: 8px;
                border: 1px solid #ccc;
                font-size: 0.85em; /* Adjusted */
            }
            .footer {
                text-align: center;
                font-size: 0.75em; /* Adjusted */
                color: #777;
                margin-top: 30px;
            }
        `}</style>
        <div className="container-preview">
            <h1 className="preview-h1">🛠️ Acta de Mantenimiento Preventivo – Sede {acta.sede}</h1>

            <div className="section">
                <h2>📋 Información General</h2>
                <table className="preview-table">
                    <tbody>
                        <tr><td><strong>Fecha:</strong></td><td>{acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento), 'PPP', { locale: es }) : 'N/A'}</td></tr>
                        <tr><td><strong>Usuario:</strong></td><td>{acta.nombreUsuario}</td></tr>
                        <tr><td><strong>Cédula:</strong></td><td>{acta.cedula}</td></tr>
                        <tr><td><strong>Cargo:</strong></td><td>{acta.cargo}</td></tr>
                        <tr><td><strong>Sede:</strong></td><td>{acta.sede} – Piso {acta.piso}</td></tr>
                        <tr><td><strong>Teléfono:</strong></td><td>{acta.tel}</td></tr>
                    </tbody>
                </table>
            </div>

            <div className="section">
                <h2>💻 Equipos Intervenidos</h2>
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
                <h2>🔧 Componentes Revisados y Novedades</h2>
                <p>
                    {acta.componentes && Object.entries(acta.componentes).filter(([, value]) => value).map(([key]) => (
                        <span key={key} className="badge">✔ {key}</span>
                    ))}
                </p>
                {allNovedades.length > 0 && (
                    <>
                        <h3 className="font-semibold mt-4">Novedades Detectadas:</h3>
                        <ul className="preview-ul list-disc">
                            {allNovedades.map((novedad, index) => <li key={index}>{novedad}</li>)}
                        </ul>
                    </>
                )}
            </div>

            <div className="section">
                <h2>🛠️ Actividades Técnicas</h2>
                <ul className="preview-ul">
                    {actividadesTecnicas.map((actividad) => <li key={actividad}>✔ {actividad}</li>)}
                </ul>
            </div>
            
            <div className="section">
                <h2>🌐 Capacitación y Conectividad</h2>
                <ul className="preview-ul">
                    {capacitacionYConectividad.map((item) => <li key={item}>✔ {item}</li>)}
                </ul>
            </div>
            
            <div className="section">
                <h2>📸 Evidencias y Seguimiento</h2>
                <ul className="preview-ul">
                    {evidenciasYSeguimiento.map((item) => <li key={item}>✔ {item}</li>)}
                </ul>
            </div>

            <div className="section">
                <h2>🗒️ Conformidad</h2>
                <div className="conformidad">
                    <div><strong>Recibí a conformidad:</strong><br/>{acta.firmaRecibiNombre}</div>
                    <div><strong>Entregué a conformidad:</strong><br/>{acta.firmaEntregaNombre}</div>
                </div>
            </div>

            <div className="footer">
                FOR-TIC-02 Versión 02(03) Aprobado 2019-09-27 | Aprueba: Junta Directiva
            </div>
        </div>
    </div>
  );
}
