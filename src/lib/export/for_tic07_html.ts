// src/lib/export/for_tic07_html.ts
import type { EntregaRetiroActaData, EquipoItemSchema } from '@/lib/schema';
import { z } from 'zod';

type EquipoItem = z.infer<typeof EquipoItemSchema>;


const css = String.raw`
:root{ --brand:#1984c8; --ink:#0f172a; --muted:#475569; --line:#cfd8e3; --line2:#94a3b8; --paper:#ffffff; --bg:#eef2f7 }
*{box-sizing:border-box}
html,body{height:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:12px/1.25 system-ui,-apple-system,Segoe UI,Roboto,Ubuntu,'Helvetica Neue',Arial,sans-serif}
.wrap{max-width:900px;margin:18px auto;padding:0 12px}
.topbar{background:var(--brand);color:#fff;border-radius:8px 8px 0 0;padding:10px 12px;display:flex;align-items:center;gap:10px}
.logo{width:44px;height:44px;border-radius:8px;background:linear-gradient(135deg,#e0f2fe,#ecfeff);display:grid;place-items:center;color:#0369a1;font-weight:800;border:1px solid #a8c5db}
.title h1{margin:0;font-size:16px}
.title small{display:block;color:#e6f4ff}
.ncase{margin-left:auto;padding:6px 10px;border:1px solid rgba(255,255,255,.4);border-radius:999px}
.sheet{background:var(--paper);border:1px solid var(--line2);border-top:none;border-radius:0 0 8px 8px;box-shadow:0 8px 24px rgba(2,6,23,.06)}
.band{background:#e9f2fb;color:#1f2937;border-top:1px solid var(--line2);border-bottom:1px solid var(--line2);padding:6px 10px;font-weight:700}
.band small{font-weight:400;color:#475569}
table{width:100%;border-collapse:collapse}
th,td{border:1px solid var(--line2);padding:6px 8px;vertical-align:middle}
th{background:#f3f6fb;text-align:left}
.tbl-thin td,.tbl-thin th{padding:5px 6px}
.row{display:flex;gap:10px}
.col{flex:1}
.muted{color:#475569}
.note{padding:8px 10px;border:1px dashed var(--line2);background:#f9fbff;border-radius:6px}
.check{display:inline-flex;align-items:center;gap:6px}
.box{width:12px;height:12px;border:1px solid var(--line2);display:inline-block;vertical-align:middle}
.box.on{background:#16a34a;border-color:#0d8a36}
.actions{display:flex;justify-content:flex-end;gap:8px;padding:10px}
.btn{border:1px solid #93c5fd;background:linear-gradient(180deg,#e0f2fe,#eff6ff);color:#0b5f9a;border-radius:8px;padding:8px 12px;font-weight:600;cursor:pointer}
.btn.sec{border-color:#cbd5e1;background:#fff;color:#0f172a}
@media print{body{background:#fff}.wrap{max-width:100%;margin:0;padding:0}.actions{display:none}.topbar{border-radius:0}.sheet{border-radius:0;box-shadow:none;border-top:1px solid var(--line2)}@page{size:A4;margin:10mm}}
`;

function esc(s?: string) {
  return (s ?? '')
    .replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

export function buildFOR_TIC07_HTML(acta: EntregaRetiroActaData): string {
    const items = (acta.equiposEntregados || []).filter(it =>
        it && (it.tipo || it.placa || it.marca || it.modelo || it.serial)
    );

  const filasEquipos = items.map(it => {
    // Nota: El esquema de equiposEntregados no incluye 'accesorios'.
    // Si los accesorios deben mostrarse, el esquema y la fuente de datos deben actualizarse.
    return `<tr>
      <td>${esc(it.tipo)}</td>
      <td>${esc(it.placa)}</td>
      <td>${esc(it.marca)}</td>
      <td>${esc(it.modelo)}</td>
      <td>${esc(it.serial)}</td>
      <td class="muted"></td>
    </tr>`;
  }).join('');

  const tablaEquipos = items.length ? `
    <table class="tbl-thin">
      <thead>
        <tr>
          <th style="width:12%">Equipo</th>
          <th style="width:12%">Placa</th>
          <th style="width:14%">Marca</th>
          <th style="width:18%">Modelo</th>
          <th style="width:18%">S/N</th>
          <th>Accesorios</th>
        </tr>
      </thead>
      <tbody>${filasEquipos}</tbody>
    </table>` : '';
    
    // El esquema para softwareInstalado es un array de strings.
    const sw = (acta.softwareInstalado ?? [])
      .map(s => `<tr><td>${esc(s)}</td><td></td><td></td></tr>`)
      .join('');

    const chkEntrega = acta.tipo === 'ENTREGA' ? 'box on' : 'box';
    const chkRetiro  = acta.tipo === 'RETIRO'  ? 'box on' : 'box';
    // Nombre de propiedad corregido
    const chkBajo    = acta.tipo === 'RETIRO' && acta.retiro?.formateoBajoNivel
      ? 'box on' : 'box';
      
    // Usar 'datosFuncionario' para los nombres
    const entregadoPor = acta.datosFuncionario?.entrega?.nombre || '';
    const recibidoPor = acta.datosFuncionario?.recibe?.nombre || '';
    const fechaFirma = acta.fechaCreacion ? new Date(acta.fechaCreacion as string).toLocaleDateString('es-CO') : '';


  const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>FORMATO ACTA DE ENTREGA O RETIRO DE EQUIPOS DE CÓMPUTO · Vista previa</title>
<style>${css}</style>
</head>
<body>
  <div class="wrap">
    <div class="topbar">
      <div class="logo">MS</div>
      <div class="title">
        <h1>FORMATO ACTA DE ENTREGA O RETIRO DE EQUIPOS DE CÓMPUTO</h1>
        <small>Vista previa dinámica: solo se muestran los equipos realmente agregados.</small>
      </div>
      <div class="ncase"><b>No Caso:</b> ${esc(acta.noCaso)}</div>
    </div>

    <div class="sheet">
      <div class="band">DATOS EQUIPO</div>
      <table class="tbl-thin">
        <tr>
          <th style="width:16%">Fecha</th>
          <td style="width:20%">${esc(acta.fecha)}</td>
          <th style="width:16%">Ubicación</th>
          <td style="width:22%">${esc(acta.ubicacion?.sede)}</td>
          <th style="width:12%" class="muted">ENTREGA</th>
          <td style="width:7%"><span class="${chkEntrega}"></span></td>
          <th style="width:12%" class="muted">RETIRO</th>
          <td style="width:7%"><span class="${chkRetiro}"></span></td>
        </tr>
      </table>

      <table class="tbl-thin">
        <tr>
          <th>Nombre del usuario</th>
          <td>${esc(acta.nombreUsuario)}</td>
          <th>C.C</th>
          <td>${esc(acta.cedulaUsuario)}</td>
          <th>Teléfono</th>
          <td>${esc(acta.tel)}</td>
        </tr>
        <tr>
          <th>Sede</th>
          <td>${esc(acta.ubicacion?.sede)}</td>
          <th>Piso</th>
          <td>${esc(acta.piso)}</td>
          <th>Puesto</th>
          <td>${esc(acta.puesto)}</td>
        </tr>
        <tr>
          <th>ID usuario en la red</th>
          <td>${esc(acta.idUsuarioRed)}</td>
          <th>Nombre de Equipo</th>
          <td>${esc(acta.nombreEquipo)}</td>
          <th>OT</th>
          <td>—</td>
        </tr>
        <tr>
          <th>Responsable</th>
          <td colspan="5">${esc(acta.responsable)}</td>
        </tr>
      </table>

      ${tablaEquipos}

      <div class="band"><small>SE ENTREGA EQUIPO DE CÓMPUTO</small></div>

      <div style="padding:8px 10px">
        <div class="row" style="gap:12px">
          <div class="col">
            <div class="note"><b>OBSERVACIONES:</b><br/>${esc(acta.observacionesActa || '—')}</div>
          </div>
          <div style="width:260px">
            <table class="tbl-thin">
              <tr>
                <th style="width:45%">FORMATO DISCO</th>
                <td><span class="check"><span class="${chkBajo}"></span> BAJO NIVEL</span></td>
              </tr>
            </table>
          </div>
        </div>
      </div>

      <div class="band">SOFTWARE INSTALADO</div>
      <table class="tbl-thin">
        <thead><tr><th style="width:40%">Software</th><th style="width:20%">Versión</th><th>Observación</th></tr></thead>
        <tbody>${sw}</tbody>
      </table>

      <div class="row" style="gap:12px;padding:10px">
        <div class="col">
          <div class="note">
            El equipo de cómputo, accesorios y disco duro externo que se asignen relacionados anteriormente no deberán ser objeto de uso indebido
            o factor de riesgo informático; de ser evidenciado cualquier anomalía se iniciará investigación que se reportará a la Gerencia de TI de MUTUAL SER EPS.
          </div>
        </div>
      </div>

      <table class="tbl-thin">
        <tr>
          <th style="width:25%">Entregado por:</th>
          <td style="width:35%">${esc(entregadoPor)}</td>
          <th style="width:15%">Firma:</th>
          <td style="width:25%" rowspan="2"></td>
        </tr>
        <tr>
          <th>Recibido a conformidad por:</th>
          <td>${esc(recibidoPor)}</td>
          <th>Fecha:</th>
          <td>${esc(fechaFirma)}</td>
        </tr>
      </table>

      <div class="row" style="justify-content:space-between;color:#2563eb;padding:10px">
        <div>FOR-TIC-07 Versión 02 · Aprobado 2019-09-27</div>
        <div>Aprobó: Junta Directiva</div>
      </div>
    </div>
  </div>
</body>
</html>