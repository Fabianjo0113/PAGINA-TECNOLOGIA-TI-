
"use client";

import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';

const NomenclaturaSection = ({ title, headers, data, example, exampleDescription }: { title: string; headers: string[]; data: { text: string; color: string }[]; example: string; exampleDescription?: React.ReactNode }) => (
  <div className="space-y-3">
    <h3 className="font-semibold text-lg text-center text-foreground">{title}</h3>
    <div className="border rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted">
            {headers.map((header, index) => (
              <TableHead key={index} className="text-center font-bold text-card-foreground">{header}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            {data.map((cell, index) => (
              <TableCell key={index} className="text-center" style={{ backgroundColor: cell.color }}>{cell.text}</TableCell>
            ))}
          </TableRow>
        </TableBody>
      </Table>
    </div>
    <div className="bg-gray-100 p-2 rounded-md text-center font-mono text-sm">
      {example}
    </div>
    {exampleDescription && (
        <div className="bg-blue-50 text-blue-800 p-2 rounded-md text-center font-mono text-sm">
            {exampleDescription}
        </div>
    )}
  </div>
);

const nomenclatureData = [
    { item: 1, cargo: "ANALISTA DE TI", nom: "ANA-DTI" },
    { item: 2, cargo: "ANALISTA DE CONTABILIDAD", nom: "ANA-CON" },
    { item: 3, cargo: "AUXILIAR DE OPERACIONES", nom: "AUX-OPE" },
    { item: 4, cargo: "DIRECTOR DE OPERACIONES", nom: "DIR-OPR" },
    { item: 5, cargo: "AUXILIAR DE ATENCION AL USUARIO", nom: "ATU-" },
    { item: 6, cargo: "DIRECTOR DEL DEPARTAMENTO CONTABILIDAD", nom: "DIR-CON" },
    { item: 7, cargo: "ANALISTA DE AUDITORIA INTERNA", nom: "ANA-AUD" },
    { item: 8, cargo: "AUXILIAR ADMINISTRATIVO SERVICIO GENERAL", nom: "AUX-ADM-" },
    { item: 9, cargo: "AUDITOR DE GESTION DE CALIDAD", nom: "AUD-CAL" },
    { item: 10, cargo: "ANALISTA DE CONCILIACION DE CUENTAS", nom: "ANA-CUE" },
    { item: 11, cargo: "COORDINADOR DE DATOS E INFORMACION", nom: "COR-DTI" },
    { item: 12, cargo: "REVISOR DE FACTURA", nom: "REV-FAC" },
    { item: 13, cargo: "ANALISTA DE OPERACIONES", nom: "ANA-OPE" },
    { item: 14, cargo: "GERENTE DE GESTION DEL RIESGO", nom: "GER-RIES" },
    { item: 15, cargo: "COORDINADOR CARTERA PRESUPUESTO MAXIMO", nom: "COR-CART" },
    { item: 16, cargo: "ANALISTA FINANCIERO", nom: "ANA-FIN" },
    { item: 17, cargo: "GESTOR DE CALIDAD", nom: "GES-CAL" },
    { item: 18, cargo: "DIRECTOR DE DATOS E INFORMACION", nom: "DIR-DTI-DAT" },
    { item: 19, cargo: "AUXILIAR DE SERVICIO TI", nom: "AUX-DTI" },
    { item: 20, cargo: "AUDITOR DE ALTO COSTO", nom: "AUD-ACOS" },
    { item: 21, cargo: "ANALISTA DE SERVICIOS DE SALUD", nom: "ANA-SER" },
    { item: 22, cargo: "DIRECTOR DEL DEPARTAMENTO DE PAGADURIA", nom: "DIR-PAG-" },
    { item: 23, cargo: "COORDINADOR ATENCION AL USUARIO", nom: "COR-ATU-" },
    { item: 24, cargo: "GESTOR DEL RIESGO EN SALUD", nom: "GES-RIAS" },
    { item: 25, cargo: "GERENTE GENERAL", nom: "GER-GEN-" },
    { item: 26, cargo: "GERENTE REGIONAL", nom: "GER-REG-" },
    { item: 27, cargo: "DIRECTOR DE AUDITORIA INTERNA", nom: "DIR-AUD" },
    { item: 28, cargo: "COORDINADOR SIAU Y PARTICIPACION SOCIAL", nom: "COR-SIA" },
    { item: 29, cargo: "ASISTENTE ADMINISTRATIVO", nom: "ASI-ADM" },
    { item: 30, cargo: "SECRETARIO (A) AUXILIAR GEST DOCUMENTAL", nom: "AUX-GDO-" },
    { item: 31, cargo: "COORDINADOR REGIONAL DE SERVICIO", nom: "COR-REG-" },
    { item: 32, cargo: 'COORDINADOR DE CONCILIACION DE CUENTAS', nom: 'COR-CUE' },
    { item: 33, cargo: 'DIRECTOR COMERCIAL', nom: 'DIR-COM' },
    { item: 34, cargo: 'SECRETARIA RECEPCIONISTA', nom: 'SEC-RCP' },
    { item: 35, cargo: 'ANALISTA DE CUENTAS POR PAGAR', nom: 'ANA-CTA' },
    { item: 36, cargo: 'DIRECTOR DPTO DE GESTION DOCUMENTAL', nom: 'DIR-GDO' },
    { item: 37, cargo: 'DIRECTOR DE GESTION DE LA INFORMACION', nom: 'DIR-GINF-' },
    { item: 38, cargo: 'DIRECTOR DE PROMOCION Y PREVENCION', nom: 'DIR-PYP-' },
    { item: 39, cargo: 'ASISTENTE DE CONTRATACION', nom: 'ASI-CON' },
    { item: 40, cargo: 'SECRETARIO (A) AUXILIAR- REGIONAL', nom: 'SEC-AUX-' },
    { item: 41, cargo: "ASISTENTE DE GERENCIA REGIONAL", nom: "ASI-GER" },
    { item: 42, cargo: "AUXILIAR DE ARCHIVO", nom: "AUX-ARC" },
    { item: 43, cargo: "GESTOR CALIDAD CONTRATACION", nom: "GES-CNT" },
    { item: 44, cargo: "SECRETARIO(A) AUXILIAR GESTION DEL RIESG", nom: "SEC-RIA" },
    { item: 45, cargo: "DIRECTOR DE ACCESO SERVICIOS DE SALUD", nom: "DIR-SVS" },
    { item: 46, cargo: "ASISTENTE DEPARTAMENTO DE PAGADURIA", nom: "ASI-PAG" },
    { item: 47, cargo: "COORDINADOR GEST CONOCIMIENTO E INNOVAC", nom: "COR-GCO" },
    { item: 48, cargo: "COORDINADOR OPERATIVO RED DE SERVICIOS", nom: "COR-RSE" },
    { item: 49, cargo: "ANALISTA DE GESTION MIPRES", nom: "ANA-MPR" },
    { item: 50, cargo: "ANALISTA DE NOMINA", nom: "ANA-NOM" },
    { item: 51, cargo: "GESTOR DE SERVICIOS COMPLEMENTARIOS", nom: "GES-SVC" },
    { item: 52, cargo: "DIRECTOR DE ALTO COSTO", nom: "DIR-ACO" },
    { item: 53, cargo: "DIRECTOR JURIDICO", nom: "DIR-JUR" },
    { item: 54, cargo: "DIRECTOR DPTO DE GESTION HUMANA", nom: "DIR-GTH" },
    { item: 55, cargo: "ANALISTA DE RECAUDO", nom: "ANA-RCA" },
    { item: 56, cargo: "ASISTENTE DEPARTAMENTO DE CONTABILIDAD", nom: "ASI-CON" },
    { item: 57, cargo: "ASISTENTE ORGAN DIREC CONTROL Y COMITES", nom: "ASI-CTR" },
    { item: 58, cargo: "COORDINADOR OPERATIVO PRESUPUESTO MAXIMO", nom: "COR-PRE" },
    { item: 59, cargo: "SECRETARIO (A) AUXILIAR PAGADURIA", nom: "AUX-PAG" },
    { item: 60, cargo: "COORDINADOR DE GESTION JURIDICA", nom: "COR-JUR" },
    { item: 61, cargo: "DIRECTOR PLANEACION Y GESTION INTEGRAL", nom: "DIR-PLA" },
    { item: 62, cargo: "GERENTE DE EXPE Y FIDELIZ DEL CLIENTE", nom: "GER-EXP" },
    { item: 63, cargo: "GERENTE DE MERCADEO Y OPERACIONES", nom: "GER-MER" },
    { item: 64, cargo: "DIRECTOR DE AUDITORIA", nom: "DIR-AUD" },
    { item: 65, cargo: "ADMINISTRADOR DE RIESGO FINANCIERO", nom: "ADM-RFI" },
    { item: 66, cargo: "DIRECTOR DE VIGILANCIA EN SALUD PUBLICA", nom: "DIR-SLP" },
    { item: 67, cargo: "DIRECTOR DE MEDICAMENTOS Y TECNOLOGIA EN", nom: "DIR-MED" },
    { item: 68, cargo: "ANALISTA DE CONTRATACION", nom: "ANA-CONT" },
    { item: 69, cargo: "GERENTE DE REDES INTEGRALES", nom: "GER-RINT" },
    { item: 70, cargo: "DIRECTOR CIENTIFICO", nom: "DIR-CIEN" },
    { item: 71, cargo: "COORDINADOR CLOUD Y SERVICIOS TI", nom: "COR-DTI-" },
    { item: 72, cargo: 'GERENTE FINANCIERO', nom: 'GER-FIN-' },
    { item: 73, cargo: 'AUDITOR PRESTAC ECONOMICAS Y MEDICINA LA', nom: 'AUD-PEC' },
    { item: 74, cargo: 'APRENDIZ SENA', nom: 'APR-SEN' },
    { item: 75, cargo: 'PROJECT MANAGER', nom: 'PRO-MAN' },
    { item: 76, cargo: 'GERENTE DE TECNOLOGIA DE LA INFORMACION', nom: 'GER-DTI' },
    { item: 77, cargo: 'ESTUDIANTE', nom: 'EST-XXX-' },
    { item: 78, cargo: 'ANALISTA GESTION DE LA EXP DEL CLIENTE', nom: 'ANA-EXP' },
    { item: 79, cargo: 'ASESOR JURIDICO JUNIOR', nom: 'ASE-JUR-' },
    { item: 80, cargo: 'ANALISTA DE INFORMACION Y ESTADISTICA', nom: 'ANA-INF-' },
    { item: 81, cargo: 'AUXILIAR ADMINISTRATIVO- FACTURACION', nom: 'AUX-FAC' },
    { item: 82, cargo: 'AUXILIAR DE ATENCION AL USUARIO-SIAU', nom: 'AUX-SIAU' },
    { item: 83, cargo: 'ASISTENTE DEL DEPARTAMENTO DE RECAUDO', nom: 'ASI-REC' },
    { item: 84, cargo: 'AUX. ACCESO A LOS SERVICIOS DE LA SALUD', nom: 'AUX-SRS' },
    { item: 85, cargo: 'ASISTENTE DE RIESGO LABORAL', nom: 'ASI-RGL' },
    { item: 86, cargo: 'GESTOR DE REDES DE SERVICIO DE SALUD', nom: 'GES-SVS' },
    { item: 87, cargo: 'ANALISTA DE GASTO ADMINISTRATIVO', nom: 'ANA-GAD' },
    { item: 88, cargo: 'EPIDEMIOLOGO', nom: 'EPI-' },
    { item: 89, cargo: 'SECRETARIO(A) AUXILIAR - JURIDICA', nom: 'SEC-JUR' },
    { item: 90, cargo: 'COORDINADOR DE DESARROLLO Y EVOLUCION', nom: 'COR-DTI-DYE' },
    { item: 91, cargo: 'GESTOR DE AUTORIZACIONES', nom: 'GES-AUT-' },
    { item: 92, cargo: 'COORDINADOR DE DESARROLLO NEGOCIOS CONT', nom: 'COR-NGC' },
    { item: 93, cargo: 'ASISTENTE DE CUMPLIMIENTO', nom: 'ASI-CUM' },
    { item: 94, cargo: 'ANALISTA DE OPERACIONES BDUA', nom: 'ANA-OPE' },
    { item: 95, cargo: 'ANALISTA DE GESTION INTEGRAL', nom: 'ANA-GIN' },
    { item: 96, cargo: 'OFICIAL DE CUMPLIMIENTO', nom: 'OFI-CUM' },
    { item: 97, cargo: 'ASISTENTE DE AMBIENTE FISICO', nom: 'ASI-AFI' },
    { item: 98, cargo: 'ASESOR JURIDICO', nom: 'ASE-JUR' },
    { item: 99, cargo: 'COORDINADOR ACCESO A SERVICIOS DE SALUD', nom: 'COO-SVS' },
    { item: 100, cargo: 'GESTOR CUENTA DE ALTO COSTO', nom: 'GES-ACO' },
    { item: 101, cargo: 'DIRECTOR DEL DEPARTAMENTO DE RECAUDO', nom: 'DIR-REC' },
    { item: 102, cargo: 'SECRETARIO(A) AUX GESTION HUMANA', nom: 'SEC-GTH' },
    { item: 103, cargo: 'AUXILIAR DE SERVICIOS COMPLEMENTARIOS', nom: 'AUX-SCO' },
    { item: 104, cargo: 'COORDINADOR DE PROYECTOS GERENCIALES', nom: 'COO-PRY' },
    { item: 105, cargo: 'ASISTENTE ALTO COSTO', nom: 'ASI-ACO' },
    { item: 106, cargo: 'ASISTENTE DE GESTION DEL RIESGO', nom: 'ASI-RIA' },
    { item: 107, cargo: 'COORDINADOR AMBIENTE FISICO Y RIESGO LAB', nom: 'COO-SST' },
    { item: 108, cargo: 'COORD. PRESTACIONES ECONOMICAS Y MEDICIN', nom: 'COO-PEC' },
    { item: 109, cargo: 'AUXILIAR DE GESTION DEL RIESGO', nom: 'AUX-RIA' },
    { item: 110, cargo: 'ACTUARIO', nom: 'ACT-' },
    { item: 111, cargo: 'DIRECTOR DE REFERENCIA Y CONTRAREFERENCI', nom: 'DIR-REF' },
    { item: 112, cargo: 'ASISTENTE DPTO AFILIACION Y REGISTRO I', nom: 'ASI-AFI' },
    { item: 113, cargo: 'SECRETARIA AUX DE G. HUMANA NOMINA Y CON', nom: 'SEC-GTH' },
    { item: 114, cargo: 'DIRECTOR DE COMUNICACIONES', nom: 'DIR-COM' },
    { item: 115, cargo: 'ANALISTA DE SELECCION', nom: 'ANA-SEL' },
    { item: 116, cargo: 'ANALISTA DE COMPRAS', nom: 'ANA-COM' },
    { item: 117, cargo: 'AUDITOR FINANCIERO', nom: 'AUD-FIN' },
    { item: 118, cargo: 'SECRETARIO(A) AUX GESTION ADMINISTRATIVA', nom: 'SEC-GAD' },
    { item: 119, cargo: 'ANALISTA DE PLANEACION', nom: 'ANA-PLA' },
    { item: 120, cargo: 'ASISTENTE DE PLANEACION', nom: 'ASI-PLA' },
    { item: 121, cargo: 'AUXILIAR ADMINISTRATIVO-COMUNICACIONES', nom: 'AUX-COM' },
    { item: 122, cargo: 'ANALISTA DE CONTROL INTERNO', nom: 'ANA-CTR' },
    { item: 123, cargo: 'ASISTENTE DE COORDINACION DE FACTURACION', nom: 'ASI-FAC' },
    { item: 124, cargo: 'COORDINADOR DE GESTION INTEGRAL', nom: 'COO-GIN' },
    { item: 125, cargo: 'ASISTENTE DE GERENCIA FINANCIERA', nom: 'ASI-FIN' },
    { item: 126, cargo: 'EQUIPO DE SOPORTE', nom: 'SOP-XXX-' },
];

const regionalData = [
  { departamento: 'ATLANTICO', municipio: 'ATLANTICO', nom: 'ATL' },
  { departamento: 'ATLANTICO', municipio: 'BARANOA', nom: 'BAA' },
  { departamento: 'ATLANTICO', municipio: 'BARRANQUILLA', nom: 'BAQ' },
  { departamento: 'ATLANTICO', municipio: 'CAMPO DE LA CRUZ', nom: 'CLC' },
  { departamento: 'ATLANTICO', municipio: 'CANDELARIA', nom: 'CDL' },
  { departamento: 'ATLANTICO', municipio: 'GALAPA', nom: 'GAL' },
  { departamento: 'ATLANTICO', municipio: 'JUAN DE ACOSTA', nom: 'JUA' },
  { departamento: 'ATLANTICO', municipio: 'LURUACO', nom: 'LRC' },
  { departamento: 'ATLANTICO', municipio: 'MALAMBO', nom: 'MMB' },
  { departamento: 'ATLANTICO', municipio: 'MANATI', nom: 'MTI' },
  { departamento: 'ATLANTICO', municipio: 'PALMAR DE VARELA', nom: 'PDV' },
  { departamento: 'ATLANTICO', municipio: 'PIOJO', nom: 'PIO' },
  { departamento: 'ATLANTICO', municipio: 'POLO NUEVO', nom: 'PNV' },
  { departamento: 'ATLANTICO', municipio: 'PONEDERA', nom: 'PON' },
  { departamento: 'ATLANTICO', municipio: 'PUERTO COLOMBIA', nom: 'PCO' },
  { departamento: 'ATLANTICO', municipio: 'REPELON', nom: 'REP' },
  { departamento: 'ATLANTICO', municipio: 'SABANAGRANDE', nom: 'SGR' },
  { departamento: 'ATLANTICO', municipio: 'SABANALARGA', nom: 'SBG' },
  { departamento: 'ATLANTICO', municipio: 'SANTA LUCIA', nom: 'STL' },
  { departamento: 'ATLANTICO', municipio: 'SANTO TOMAS', nom: 'STO' },
  { departamento: 'ATLANTICO', municipio: 'SOLEDAD', nom: 'SOL' },
  { departamento: 'ATLANTICO', municipio: 'SUAN', nom: 'SUN' },
  { departamento: 'ATLANTICO', municipio: 'TUBARA', nom: 'TUB' },
  { departamento: 'ATLANTICO', municipio: 'USIACURI', nom: 'USI' },
  { departamento: 'CORDOBA', municipio: 'CORDOBA', nom: 'COR' },
  { departamento: 'CORDOBA', municipio: 'AYAPEL', nom: 'AYA' },
  { departamento: 'CORDOBA', municipio: 'BUENAVISTA', nom: 'BVI' },
  { departamento: 'CORDOBA', municipio: 'CANALETE', nom: 'CAN' },
  { departamento: 'CORDOBA', municipio: 'CERETE', nom: 'CEE' },
  { departamento: 'CORDOBA', municipio: 'CHIMA', nom: 'CHM' },
  { departamento: 'CORDOBA', municipio: 'CHINU', nom: 'CHU' },
  { departamento: 'CORDOBA', municipio: 'CIENAGA DE ORO', nom: 'DE' },
  { departamento: 'CORDOBA', municipio: 'COTORRA', nom: 'CTR' },
  { departamento: 'CORDOBA', municipio: 'LA APARTADA', nom: 'LAA' },
  { departamento: 'CORDOBA', municipio: 'LORICA', nom: 'LOR' },
  { departamento: 'CORDOBA', municipio: 'LOS CORDOBAS', nom: 'LCO' },
  { departamento: 'CORDOBA', municipio: 'MOMIL', nom: 'MOM' },
  { departamento: 'CORDOBA', municipio: 'MONTELIBANO', nom: 'MLB' },
  { departamento: 'CORDOBA', municipio: 'MONTERIA', nom: 'MTR' },
  { departamento: 'CORDOBA', municipio: 'MOÑITOS', nom: 'MTS' },
  { departamento: 'CORDOBA', municipio: 'PLANETA RICA', nom: 'PLR' },
  { departamento: 'CORDOBA', municipio: 'PUEBLO NUEVO', nom: 'PNU' },
  { departamento: 'CORDOBA', municipio: 'PUERTO ESCONDIDO', nom: 'PTE' },
  { departamento: 'CORDOBA', municipio: 'PUERTO LIBERTADOR', nom: 'PLB' },
  { departamento: 'CORDOBA', municipio: 'PURISIMA', nom: 'PUR' },
  { departamento: 'CORDOBA', municipio: 'SAHAGUN', nom: 'SAH' },
  { departamento: 'CORDOBA', municipio: 'SAN ANDRES SOTAVENTO', nom: 'SASO' },
  { departamento: 'CORDOBA', municipio: 'SAN ANTERO', nom: 'SANT' },
  { departamento: 'CORDOBA', municipio: 'SAN CARLOS', nom: 'SCA' },
  { departamento: 'CORDOBA', municipio: 'SAN PELAYO', nom: 'SPY' },
  { departamento: 'CORDOBA', municipio: 'TIERRALTA', nom: 'TIE' },
  { departamento: 'CORDOBA', municipio: 'VALENCIA', nom: 'VAL' },
  { departamento: 'BOLIVAR', municipio: 'BOLIVAR', nom: 'BOL' },
  { departamento: 'BOLIVAR', municipio: 'BOLIVAR NORTE', nom: 'BNT' },
  { departamento: 'BOLIVAR', municipio: 'BOLIVAR CENTRO', nom: 'BCT' },
  { departamento: 'BOLIVAR', municipio: 'BOLIVAR SUR', nom: 'BSR' },
  { departamento: 'BOLIVAR', municipio: 'ACHI', nom: 'AHI' },
  { departamento: 'BOLIVAR', municipio: 'ALTOS DEL ROSARIO', nom: 'ALR' },
  { departamento: 'BOLIVAR', municipio: 'ARENAL', nom: 'ARE' },
  { departamento: 'BOLIVAR', municipio: 'ARJONA', nom: 'ARJ' },
  { departamento: 'BOLIVAR', municipio: 'ARROYOHONDO', nom: 'ARR' },
  { departamento: 'BOLIVAR', municipio: 'BARRANCO DE LOBA', nom: 'DE' },
  { departamento: 'BOLIVAR', municipio: 'CALAMAR', nom: 'CLM' },
  { departamento: 'BOLIVAR', municipio: 'CANTAGALLO', nom: 'CGL' },
  { departamento: 'BOLIVAR', municipio: 'CARTAGENA', nom: 'CTG' },
  { departamento: 'BOLIVAR', municipio: 'CICUCO', nom: 'CIC' },
  { departamento: 'BOLIVAR', municipio: 'CLEMENCIA', nom: 'CLE' },
  { departamento: 'BOLIVAR', municipio: 'CORDOBA', nom: 'CDB' },
  { departamento: 'BOLIVAR', municipio: 'EL CARMEN DE BOLIVAR', nom: 'ELC' },
  { departamento: 'BOLIVAR', municipio: 'EL GUAMO', nom: 'ELG' },
  { departamento: 'BOLIVAR', municipio: 'EL PEÑON', nom: 'ELP' },
  { departamento: 'BOLIVAR', municipio: 'HATILLO DE LOBA', nom: 'HAT' },
  { departamento: 'BOLIVAR', municipio: 'MAGANGUE', nom: 'MGG' },
  { departamento: 'BOLIVAR', municipio: 'MAHATES', nom: 'MAH' },
  { departamento: 'BOLIVAR', municipio: 'MARGARITA', nom: 'MAG' },
  { departamento: 'BOLIVAR', municipio: 'MARIA LA BAJA', nom: 'MBJ' },
  { departamento: 'BOLIVAR', municipio: 'MOMPOS', nom: 'MPS' },
  { departamento: 'BOLIVAR', municipio: 'MONTECRISTO', nom: 'MTC' },
  { departamento: 'BOLIVAR', municipio: 'MORALES', nom: 'MRL' },
  { departamento: 'BOLIVAR', municipio: 'PINILLOS', nom: 'PNL' },
  { departamento: 'BOLIVAR', municipio: 'REGIDOR', nom: 'REG' },
  { departamento: 'BOLIVAR', municipio: 'RIO VIEJO', nom: 'RVJ' },
  { departamento: 'BOLIVAR', municipio: 'SAN CRISTOBAL', nom: 'SCR' },
  { departamento: 'BOLIVAR', municipio: 'SAN ESTANISLAO', nom: 'SST' },
  { departamento: 'BOLIVAR', municipio: 'SAN FERNANDO', nom: 'SFE' },
  { departamento: 'BOLIVAR', municipio: 'SAN JACINTO', nom: 'JCT' },
  { departamento: 'BOLIVAR', municipio: 'SAN JACINTO DEL CAUCA', nom: 'JAC' },
  { departamento: 'BOLIVAR', municipio: 'SAN JUAN NEPOMUCENO', nom: 'JUAN' },
  { departamento: 'BOLIVAR', municipio: 'SAN MARTIN DE LOBA', nom: 'SML' },
  { departamento: 'BOLIVAR', municipio: 'SAN PABLO', nom: 'SPA' },
  { departamento: 'BOLIVAR', municipio: 'SANTA CATALINA', nom: 'CAT' },
  { departamento: 'BOLIVAR', municipio: 'SANTA ROSA', nom: 'SRO' },
  { departamento: 'BOLIVAR', municipio: 'SIMITI', nom: 'SII' },
  { departamento: 'BOLIVAR', municipio: 'SOPLAVIENTO', nom: 'SPV' },
  { departamento: 'BOLIVAR', municipio: 'TALAIGUA NUEVO', nom: 'TAL' },
  { departamento: 'BOLIVAR', municipio: 'TIQUISIO', nom: 'TIQ' },
  { departamento: 'BOLIVAR', municipio: 'TURBACO', nom: 'TBC' },
  { departamento: 'BOLIVAR', municipio: 'TURBANA', nom: 'TBN' },
  { departamento: 'BOLIVAR', municipio: 'VILLANUEVA', nom: 'VIL' },
  { departamento: 'BOLIVAR', municipio: 'ZAMBRANO', nom: 'ZAM' },
  { departamento: 'MAGDALENA', municipio: 'MAGDALENA', nom: 'MAG' },
  { departamento: 'MAGDALENA', municipio: 'ALGARROBO', nom: 'ALG' },
  { departamento: 'MAGDALENA', municipio: 'ARACATACA', nom: 'ARC' },
  { departamento: 'MAGDALENA', municipio: 'ARIGUANI', nom: 'ARI' },
  { departamento: 'MAGDALENA', municipio: 'CERRO SAN ANTONIO', nom: 'CER' },
  { departamento: 'MAGDALENA', municipio: 'CHIVOLO', nom: 'CVL' },
  { departamento: 'MAGDALENA', municipio: 'CIENAGA', nom: 'CIE' },
  { departamento: 'MAGDALENA', municipio: 'CONCORDIA', nom: 'CCD' },
  { departamento: 'MAGDALENA', municipio: 'EL BANCO', nom: 'EBA' },
  { departamento: 'MAGDALENA', municipio: 'EL PEÑON', nom: 'EPI' },
  { departamento: 'MAGDALENA', municipio: 'EL RETEN', nom: 'ERE' },
  { departamento: 'MAGDALENA', municipio: 'FUNDACION', nom: 'FUD' },
  { departamento: 'MAGDALENA', municipio: 'GUAMAL', nom: 'GUM' },
  { departamento: 'MAGDALENA', municipio: 'NUEVA GRANADA', nom: 'NGR' },
  { departamento: 'MAGDALENA', municipio: 'PEDRAZA', nom: 'PED' },
  { departamento: 'MAGDALENA', municipio: 'PIJIÑO DEL CARMEN', nom: 'PIJ' },
  { departamento: 'MAGDALENA', municipio: 'PIVIJAY', nom: 'PIV' },
  { departamento: 'MAGDALENA', municipio: 'PLATO', nom: 'PLA' },
  { departamento: 'MAGDALENA', municipio: 'PUEBLOVIEJO', nom: 'PVI' },
  { departamento: 'MAGDALENA', municipio: 'REMOLINO', nom: 'REO' },
  { departamento: 'MAGDALENA', municipio: 'SABANAS DE SAN ANGEL', nom: 'SSA' },
  { departamento: 'MAGDALENA', municipio: 'SALAMINA', nom: 'SLM' },
  { departamento: 'MAGDALENA', municipio: 'SAN SEBASTIAN DE BUENAVISTA', nom: 'SSB' },
  { departamento: 'SUCRE', municipio: 'SUCRE', nom: 'SCR' },
  { departamento: 'SUCRE', municipio: 'CAIMITO', nom: 'CTO' },
  { departamento: 'SUCRE', municipio: 'CHALAN', nom: 'CHN' },
  { departamento: 'SUCRE', municipio: 'COLOSO', nom: 'CLS' },
  { departamento: 'SUCRE', municipio: 'COROZAL', nom: 'CZL' },
  { departamento: 'SUCRE', municipio: 'COVEÑAS', nom: 'CVS' },
  { departamento: 'SUCRE', municipio: 'EL ROBLE', nom: 'RBL' },
  { departamento: 'SUCRE', municipio: 'GALERAS', nom: 'GLR' },
  { departamento: 'SUCRE', municipio: 'GUARANDA', nom: 'GDA' },
  { departamento: 'SUCRE', municipio: 'LA UNION', nom: 'LUN' },
  { departamento: 'SUCRE', municipio: 'LOS PALMITOS', nom: 'PMT' },
  { departamento: 'SUCRE', municipio: 'MAJAGUAL', nom: 'MAJ' },
  { departamento: 'SUCRE', municipio: 'MORROA', nom: 'MOR' },
  { departamento: 'SUCRE', municipio: 'OVEJAS', nom: 'OVE' },
  { departamento: 'SUCRE', municipio: 'PALMITO', nom: 'PLM' },
  { departamento: 'SUCRE', municipio: 'SAMPUES', nom: 'SAP' },
  { departamento: 'SUCRE', municipio: 'SAN BENITO ABAD', nom: 'SBA' },
  { departamento: 'SUCRE', municipio: 'SAN MARCOS', nom: 'MRC' },
  { departamento: 'SUCRE', municipio: 'SAN ONOFRE', nom: 'SON' },
  { departamento: 'SUCRE', municipio: 'SAN PEDRO', nom: 'PDR' },
  { departamento: 'SUCRE', municipio: 'SINCE', nom: 'SIN' },
  { departamento: 'SUCRE', municipio: 'SINCELEJO', nom: 'SCL' },
  { departamento: 'SUCRE', municipio: 'SUCRE', nom: 'SRE' },
  { departamento: 'SUCRE', municipio: 'TOLU', nom: 'TLU' },
  { departamento: 'SUCRE', municipio: 'TOLUVIEJO', nom: 'TVJ' },
  { departamento: 'BOGOTA', municipio: 'BOGOTA', nom: 'BGT' },
  { departamento: 'CENTRAL', municipio: 'CENTRAL', nom: 'CTR' },
  { departamento: 'RONDA P1', municipio: 'RONDA P1', nom: 'RD1' },
  { departamento: 'RONDA P2', municipio: 'RONDA P2', nom: 'RD2' },
  { departamento: 'RONDA P7', municipio: 'RONDA P7', nom: 'RD7' },
  { departamento: 'CANAPOTE', municipio: 'CANAPOTE', nom: 'CPT' },
  { departamento: 'SAN FERNANDO', municipio: 'SAN FERNANDO', nom: 'SFE' },
  { departamento: 'MAGDALENA', municipio: 'SAN ZENON', nom: 'SZN' },
  { departamento: 'MAGDALENA', municipio: 'SANTA ANA', nom: 'SANA' },
  { departamento: 'MAGDALENA', municipio: 'SANTA BARABARA DE PINTO', nom: 'SBP' },
  { departamento: 'MAGDALENA', municipio: 'SANTA MARTA', nom: 'SMT' },
  { departamento: 'MAGDALENA', municipio: 'SITIONUEVO', nom: 'SNV' },
  { departamento: 'MAGDALENA', municipio: 'TENERIFE', nom: 'TEE' },
  { departamento: 'MAGDALENA', municipio: 'ZAPAYAN', nom: 'ZPY' },
];


const NomenclatureTable = ({ data, title }: { data: typeof nomenclatureData, title: string }) => (
    <div className="space-y-2">
        {title && <h4 className="font-medium text-center">{title}</h4>}
        <div className="border rounded-lg overflow-hidden">
            <Table>
                <TableHeader>
                    <TableRow className="bg-muted">
                        <TableHead className="w-16 text-center font-bold text-card-foreground">ITEM</TableHead>
                        <TableHead className="text-center font-bold text-card-foreground">CARGOS</TableHead>
                        <TableHead className="text-center font-bold text-card-foreground">NOM</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {data.map(({ item, cargo, nom }) => (
                        <TableRow key={item}>
                            <TableCell className="text-center font-medium">{item}</TableCell>
                            <TableCell>{cargo}</TableCell>
                            <TableCell className="text-center">{nom}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    </div>
);

const RegionalTable = ({ data, title }: { data: { departamento: string, municipio: string, nom: string }[], title: string }) => {
  const half = Math.ceil(data.length / 2);
  const firstHalf = data.slice(0, half);
  const secondHalf = data.slice(half);

  if (data.length === 0) return null;

  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-xl text-center text-foreground">{title}</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {[firstHalf, secondHalf].map((columnData, colIndex) => (
          columnData.length > 0 && (
            <div key={colIndex} className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted">
                    <TableHead className="text-center font-bold text-card-foreground">DEPARTAMENTO</TableHead>
                    <TableHead className="text-center font-bold text-card-foreground">MUNICIPIO</TableHead>
                    <TableHead className="text-center font-bold text-card-foreground">NOM</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {columnData.map(({ departamento, municipio, nom }, rowIndex) => (
                    <TableRow key={rowIndex}>
                      <TableCell className="text-center">{departamento}</TableCell>
                      <TableCell className="text-center">{municipio}</TableCell>
                      <TableCell className="text-center font-medium">{nom}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )
        ))}
      </div>
    </div>
  );
};


export default function NomenclaturaPage() {
    const [searchTerm, setSearchTerm] = useState('');

    const filteredNomenclatureData = useMemo(() => {
        if (!searchTerm) return nomenclatureData;
        const lowercasedFilter = searchTerm.toLowerCase();
        return nomenclatureData.filter(item =>
            item.cargo.toLowerCase().includes(lowercasedFilter) ||
            item.nom.toLowerCase().includes(lowercasedFilter) ||
            String(item.item).toLowerCase().includes(lowercasedFilter)
        );
    }, [searchTerm]);
    
    const filteredRegionalData = useMemo(() => {
      if (!searchTerm) return regionalData;
      const lowercasedFilter = searchTerm.toLowerCase();
      return regionalData.filter(item =>
        item.departamento.toLowerCase().includes(lowercasedFilter) ||
        item.municipio.toLowerCase().includes(lowercasedFilter) ||
        item.nom.toLowerCase().includes(lowercasedFilter)
      );
    }, [searchTerm]);

    const firstHalf = filteredNomenclatureData.slice(0, Math.ceil(filteredNomenclatureData.length / 2));
    const secondHalf = filteredNomenclatureData.slice(Math.ceil(filteredNomenclatureData.length / 2));

  return (
    <div className="w-full space-y-8">
      <header className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">ESTANDAR PARA NOMBRAR LAS ESTACIONES DE TRABAJO DE USUARIO FINAL</h1>
        <p className="text-muted-foreground">
          Utilizamos un sistema de nomenclatura estandarizado para identificar y clasificar a nuestros equipos de trabajo. Este sistema facilita una rápida identificación de los equipos que hacen parte de nuestro parque tecnológico.
        </p>
      </header>

      <div className="relative w-full max-w-md">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Buscar cargo, nomenclatura o municipio..."
          className="pl-8"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">1. Estructura General de la Nomenclatura</CardTitle>
          <CardDescription>La nomenclatura de los equipos sigue la siguiente estructura:</CardDescription>
        </CardHeader>
        <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <NomenclaturaSection 
                    title="USUARIOS GERENCIAS"
                    headers={["CARGO", "AREA", "INICIALES USUARIO", "REGIONAL"]}
                    data={[
                        { text: 'AUX', color: '#a5f3fc' },
                        { text: 'FIN', color: '#bbf7d0' },
                        { text: 'EMO', color: '#f0abfc' },
                        { text: 'BNT', color: '#bfdbfe' }
                    ]}
                    example="EJEMPLO: AUX-FIN-EMO-BNT"
                    exampleDescription={(
                        <span>
                            <span style={{color: '#00BFFF'}}>AUXILIAR</span> <span style={{color: '#32CD32'}}>FINACIERO</span> <span style={{color: '#DA70D6'}}>EMORALES</span> <span style={{color: '#6495ED'}}>BOLIVAR NORTE</span>
                        </span>
                    )}
                />
                <NomenclaturaSection 
                    title="EQUIPOS SOPORTE"
                    headers={["TIPO EQUIPO", "CONSECUTIVO", "CIUDAD/MUNICIPIO", "REGIONAL"]}
                    data={[
                        { text: 'SOP', color: '#a5f3fc' },
                        { text: '1', color: '#bbf7d0' },
                        { text: 'TUR', color: '#fde047' },
                        { text: 'BNT', color: '#bfdbfe' }
                    ]}
                    example="EJEMPLO: SOP-001-TUR-BNT"
                />
                <NomenclaturaSection 
                    title="USUARIOS ATUS"
                    headers={["CARGO", "MODULO", "CIUDAD/MUNICIPIO", "REGIONAL"]}
                    data={[
                        { text: 'ATU', color: '#a5f3fc' },
                        { text: 'UNO', color: '#bbf7d0' },
                        { text: 'TUR', color: '#f0abfc' },
                        { text: 'BNT', color: '#bfdbfe' }
                    ]}
                    example="EJEMPLO: ATU-UNO-TUR-BNT"
                />
            </div>
        </CardContent>
      </Card>
      
      <Card>
          <CardHeader>
              <CardTitle className="text-xl">2. Nomenclaturas de cargos</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {firstHalf.length > 0 ? <NomenclatureTable data={firstHalf} title="" /> : <p className="text-muted-foreground">No se encontraron cargos.</p>}
              {secondHalf.length > 0 && <NomenclatureTable data={secondHalf} title="" />}
          </CardContent>
      </Card>

      <Card>
        <CardHeader>
            <CardTitle className="text-xl">3. Nomenclaturas de Regional</CardTitle>
        </CardHeader>
        <CardContent>
           <RegionalTable data={filteredRegionalData} title="" />
           {filteredRegionalData.length === 0 && <p className="text-muted-foreground text-center">No se encontraron regionales.</p>}
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
            <CardTitle className="text-xl">4. Propósitos de la Nomenclatura</CardTitle>
        </CardHeader>
        <CardContent>
            <p>El uso de esta nomenclatura tiene como objetivos principales:</p>
            <ul className="list-disc list-inside mt-2 space-y-1">
                <li>Claridad organizacional.</li>
                <li>Facilidad de reporte y análisis.</li>
                <li>Rápida identificación.</li>
            </ul>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
            <CardTitle className="text-xl">5. Actualización y Uso Correcto</CardTitle>
        </CardHeader>
        <CardContent>
            <p>
                Cada miembro del equipo de soporte es responsable de mantener actualizado el nombre y estado del equipo en los sistemas corporativos e inventarios. Es fundamental utilizar correctamente la nomenclatura en plataformas de gestión y documentos, para garantizar consistencia y transparencia.
            </p>
        </CardContent>
      </Card>

    </div>
  );
}

    

    