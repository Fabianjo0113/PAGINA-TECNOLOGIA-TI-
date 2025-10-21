
"use client";

import React from 'react';

export function MantenimientoPreview() {
  return (
    <div className="bg-[#f5f7fa] p-10 font-['Helvetica_Neue',_sans-serif] text-[#2c3e50]">
      <div className="container max-w-4xl mx-auto bg-white p-10 rounded-xl shadow-[0_0_20px_rgba(0,0,0,0.05)]">
        <h1 className="text-center text-3xl text-[#005baa] mb-8 pb-2 border-b-2 border-gray-200">
          🛠️ Acta de Mantenimiento Preventivo – Sede ACHÍ
        </h1>

        <div className="mb-10">
          <h2 className="text-xl text-[#005baa] mb-2 pb-1 border-b border-gray-300">
            📋 Información General
          </h2>
          <table className="w-full border-collapse mt-2">
            <tbody>
              <tr>
                <th className="p-3 border border-gray-200 text-left bg-gray-100 font-semibold">Fecha:</th>
                <td className="p-3 border border-gray-200 text-left">16/10/2025</td>
              </tr>
              <tr>
                <th className="p-3 border border-gray-200 text-left bg-gray-100 font-semibold">Usuario:</th>
                <td className="p-3 border border-gray-200 text-left">BELEN MARIA HERNANDEZ MARTINEZ</td>
              </tr>
              <tr>
                <th className="p-3 border border-gray-200 text-left bg-gray-100 font-semibold">Cédula:</th>
                <td className="p-3 border border-gray-200 text-left">52766602</td>
              </tr>
              <tr>
                <th className="p-3 border border-gray-200 text-left bg-gray-100 font-semibold">Cargo:</th>
                <td className="p-3 border border-gray-200 text-left">Coordinador Atención al Usuario Nivel 2</td>
              </tr>
              <tr>
                <th className="p-3 border border-gray-200 text-left bg-gray-100 font-semibold">Sede:</th>
                <td className="p-3 border border-gray-200 text-left">ACHÍ – Piso 1</td>
              </tr>
              <tr>
                <th className="p-3 border border-gray-200 text-left bg-gray-100 font-semibold">Teléfono:</th>
                <td className="p-3 border border-gray-200 text-left">322 6745979</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mb-10">
          <h2 className="text-xl text-[#005baa] mb-2 pb-1 border-b border-gray-300">
            💻 Equipos Intervenidos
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
              <tr>
                <td className="p-3 border border-gray-200 text-left">Escritorio</td>
                <td className="p-3 border border-gray-200 text-left">OPTIPLEX 3040 SFF</td>
                <td className="p-3 border border-gray-200 text-left">4KS8DH2</td>
                <td className="p-3 border border-gray-200 text-left">014245</td>
              </tr>
              <tr>
                <td className="p-3 border border-gray-200 text-left">Monitor</td>
                <td className="p-3 border border-gray-200 text-left">DELL E1916Hf</td>
                <td className="p-3 border border-gray-200 text-left">CN-0XJ5TR-72872-66G-CE6B-A00</td>
                <td className="p-3 border border-gray-200 text-left">14584</td>
              </tr>
              <tr>
                <td className="p-3 border border-gray-200 text-left">Impresora</td>
                <td className="p-3 border border-gray-200 text-left">HP LaserJet Pro M15W</td>
                <td className="p-3 border border-gray-200 text-left">VNB3D14242</td>
                <td className="p-3 border border-gray-200 text-left">COMODATO</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mb-10">
          <h2 className="text-xl text-[#005baa] mb-2 pb-1 border-b border-gray-300">
            🔧 Componentes Revisados
          </h2>
          <p>
            <span className="inline-block bg-[#005baa] text-white px-2 py-1 rounded-md text-sm mr-2">✔ Disco</span>
            <span className="inline-block bg-[#005baa] text-white px-2 py-1 rounded-md text-sm mr-2">✔ Memoria</span>
            <span className="inline-block bg-[#005baa] text-white px-2 py-1 rounded-md text-sm mr-2">✔ Teclado</span>
            <span className="inline-block bg-[#005baa] text-white px-2 py-1 rounded-md text-sm mr-2">✔ Mouse</span>
            <span className="inline-block bg-[#005baa] text-white px-2 py-1 rounded-md text-sm mr-2">✔ Base</span>
            <span className="inline-block bg-[#005baa] text-white px-2 py-1 rounded-md text-sm mr-2">✔ Adaptador</span>
            <span className="inline-block bg-[#005baa] text-white px-2 py-1 rounded-md text-sm mr-2">✔ Otros</span>
          </p>
          <h3 className="text-lg mt-4">Novedades</h3>
          <ul className="list-disc pl-5">
            <li>Escáner ausente (enviado a sede central).</li>
            <li>Equipo con 8 GB RAM y acumulación de suciedad.</li>
            <li>Cableado interno y externo desorganizado (riesgo operativo).</li>
          </ul>
        </div>

        <div className="mb-10">
          <h2 className="text-xl text-[#005baa] mb-2 pb-1 border-b border-gray-300">
            🛠️ Actividades Técnicas
          </h2>
          <ul className="list-disc pl-5">
            <li>Limpieza física y lógica del equipo</li>
            <li>Configuración de periféricos</li>
            <li>Revisión de aplicaciones y antivirus</li>
            <li>Actualización de inventario</li>
          </ul>
        </div>

        <div className="mb-10">
          <h2 className="text-xl text-[#005baa] mb-2 pb-1 border-b border-gray-300">
            🌐 Capacitación y Conectividad
          </h2>
          <ul className="list-disc pl-5">
            <li>Verificación de telecomunicaciones</li>
            <li>Capacitación en seguridad y respaldo</li>
            <li>Explicación de autoservicio y JSM</li>
            <li>Resolución de dudas del usuario</li>
          </ul>
        </div>

        <div className="mb-10">
          <h2 className="text-xl text-[#005baa] mb-2 pb-1 border-b border-gray-300">
            📸 Evidencias y Seguimiento
          </h2>
          <ul className="list-disc pl-5">
            <li>Registro fotográfico en OneDrive</li>
            <li>Documentación en herramienta de proyectos</li>
            <li>Formato de viáticos firmado</li>
            <li>Solicitud de ampliación a 16 GB RAM</li>
          </ul>
        </div>

        <div className="mb-10">
          <h2 className="text-xl text-[#005baa] mb-2 pb-1 border-b border-gray-300">
            🗒️ Conformidad
          </h2>
          <div className="flex justify-between mt-8">
            <div className="w-[48%] bg-gray-100 p-4 rounded-lg border border-gray-300">
              <strong>Recibí a conformidad:</strong><br />BELEN MARIA HERNANDEZ MARTINEZ
            </div>
            <div className="w-[48%] bg-gray-100 p-4 rounded-lg border border-gray-300">
              <strong>Entregué a conformidad:</strong><br />FABIAN JOSE CARBAL GONZALEZ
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
