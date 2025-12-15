'use server';

import { NextResponse } from 'next/server';
import { getViaticos } from '@/lib/actions';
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
    const { searchParams } = new URL(request.url);
    const estado = searchParams.get('estado') || undefined;
    const regional = searchParams.get('regional') || undefined;
    const q = searchParams.get('q')?.toLowerCase() || undefined;

    const allViaticos = await getViaticos();

    const filteredData = allViaticos.filter(v => {
        const estadoMatch = !estado || v.status === estado;
        const regionalMatch = !regional || v.regional === regional;
        const queryMatch = !q || 
            v.consecutivo?.toLowerCase().includes(q) ||
            v.nombreTrabajador?.toLowerCase().includes(q) ||
            v.items?.some(item => item.destino?.toLowerCase().includes(q));
        
        return estadoMatch && regionalMatch && queryMatch;
    });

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