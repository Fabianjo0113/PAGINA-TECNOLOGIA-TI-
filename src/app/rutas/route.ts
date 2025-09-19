'use server';

import { NextResponse } from 'next/server';

const viaticosData = {
  "rutas": [
    {
      "fecha_salida": "04/03/2025",
      "fecha_retorno": "",
      "origen": "Magangué",
      "destino": "Simití",
      "transporte_intermunicipal": 155000,
      "transporte_urbano": 40000,
      "viatico_pernoctado": 400000,
      "viatico_sin_pernoctar": 0,
      "alimentacion": 120000,
      "total": 715000
    },
    {
      "fecha_salida": "08/03/2025",
      "fecha_retorno": "",
      "origen": "Simití",
      "destino": "Magangué",
      "transporte_intermunicipal": 155000,
      "transporte_urbano": 0,
      "viatico_pernoctado": 0,
      "viatico_sin_pernoctar": 30000,
      "alimentacion": 0,
      "total": 185000
    },
    {
      "fecha_salida": "17/03/2025",
      "fecha_retorno": "19/03/2025",
      "origen": "Magangué",
      "destino": "Cicuco",
      "transporte_intermunicipal": 30000,
      "transporte_urbano": 20000,
      "viatico_pernoctado": 200000,
      "viatico_sin_pernoctar": 0,
      "alimentacion": 60000,
      "total": 310000
    },
    {
      "fecha_salida": "19/03/2025",
      "fecha_retorno": "",
      "origen": "Cicuco",
      "destino": "Talaigua",
      "transporte_intermunicipal": 30000,
      "transporte_urbano": 20000,
      "viatico_pernoctado": 200000,
      "viatico_sin_pernoctar": 0,
      "alimentacion": 60000,
      "total": 310000
    },
    {
      "fecha_salida": "21/03/2025",
      "fecha_retorno": "",
      "origen": "Talaigua",
      "destino": "Magangué",
      "transporte_intermunicipal": 30000,
      "transporte_urbano": 0,
      "viatico_pernoctado": 0,
      "viatico_sin_pernoctar": 30000,
      "alimentacion": 0,
      "total": 60000
    },
    {
      "fecha_salida": "25/03/2025",
      "fecha_retorno": "",
      "origen": "Magangué",
      "destino": "Mompox",
      "transporte_intermunicipal": 35000,
      "transporte_urbano": 30000,
      "viatico_pernoctado": 300000,
      "viatico_sin_pernoctar": 0,
      "alimentacion": 90000,
      "total": 455000
    },
    {
      "fecha_salida": "28/03/2025",
      "fecha_retorno": "",
      "origen": "Mompox",
      "destino": "Magangué",
      "transporte_intermunicipal": 35000,
      "transporte_urbano": 0,
      "viatico_pernoctado": 0,
      "viatico_sin_pernoctar": 30000,
      "alimentacion": 0,
      "total": 65000
    }
  ],
  "resumen": {
    "transporte_intermunicipal": 470000,
    "transporte_urbano": 110000,
    "viaticos_pernoctados": 1100000,
    "viaticos_sin_pernoctar": 90000,
    "alimentacion": 330000,
    "total_general": 2100000,
    "total_letras": "DOS MILLONES CIEN MIL PESOS M/C"
  }
};

export async function GET() {
  return NextResponse.json(viaticosData);
}
