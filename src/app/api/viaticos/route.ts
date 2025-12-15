
'use server';

import { NextResponse } from 'next/server';
import { getViaticos, getViaticosForApi } from '@/lib/actions';
import { formatCurrency } from '@/lib/utils';
import type { ViaticosData } from '@/lib/schema';

const calculateTotal = (items: ViaticosData['items']) => {
    if (!items) return 0;
    return items.reduce((total, item) => {
      return total + 
        (Number(item.transporteIntermunicipal) || 0) +
        (Number(item.transporteUrbano) || 0) +
        (Number(item.viaticoPernoctado) || 0) +
        (Number(item.viaticosSinPernotar) || 0) +
        (Number(item.alimentacion) || 0);
    }, 0);
};

export async function GET(request: Request) {
  try {
    const filteredData = await getViaticosForApi(request);

    const responseData = filteredData.map(v => ({
      id: v.id,
      fecha: v.fecha,
      solicitante: v.nombreTrabajador,
      regional: v.regional,
      total: calculateTotal(v.items),
      estado: v.status
    }));

    return NextResponse.json(responseData);
  } catch (error) {
    console.error("Error in viaticos API route:", error);
    return NextResponse.json({ error: 'Failed to fetch viaticos data' }, { status: 500 });
  }
}
