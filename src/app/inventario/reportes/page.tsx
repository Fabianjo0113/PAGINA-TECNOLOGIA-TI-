"use client";

import { useEffect, useMemo, useState } from 'react';
import { getInventarioEquipos } from '@/app/actions';
import type { InventarioEquipoData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import InventoryReportsLoading from './loading';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

interface ChartData {
  name: string; // City/Ubicacion
  equipos: number;
}

interface RegionalData {
  [key: string]: ChartData[];
}

export default function InventoryReportsPage() {
  const [inventory, setInventory] = useState<(InventarioEquipoData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      const data = await getInventarioEquipos();
      setInventory(data);
      setLoading(false);
    }
    fetchData();
  }, []);

  const dataByRegional = useMemo(() => {
    if (inventory.length === 0) return {};

    const grouped = inventory.reduce((acc, item) => {
      const regional = item.regional || 'Sin Regional';
      const ubicacion = item.ubicacion || 'Sin Ubicación';

      if (!acc[regional]) {
        acc[regional] = {};
      }
      if (!acc[regional][ubicacion]) {
        acc[regional][ubicacion] = { name: ubicacion, equipos: 0 };
      }
      acc[regional][ubicacion].equipos++;

      return acc;
    }, {} as Record<string, Record<string, ChartData>>);

    const finalData: RegionalData = {};
    for (const regional in grouped) {
      finalData[regional] = Object.values(grouped[regional]).sort((a,b) => b.equipos - a.equipos);
    }

    return finalData;
  }, [inventory]);

  if (loading) {
    return <InventoryReportsLoading />;
  }

  const regionColors = [
    'hsl(var(--chart-1))',
    'hsl(var(--chart-2))',
    'hsl(var(--chart-3))',
    'hsl(var(--chart-4))',
    'hsl(var(--chart-5))',
  ];

  return (
    <div className="w-full space-y-6">
       <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Reportes de Inventario</h1>
        <Button asChild variant="outline">
          <Link href="/inventario">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Inventario
          </Link>
        </Button>
      </div>

      {Object.keys(dataByRegional).length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-center text-muted-foreground">
            No hay datos de inventario para generar reportes.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {Object.entries(dataByRegional).map(([regional, data], index) => (
            <Card key={regional}>
              <CardHeader>
                <CardTitle>{regional}</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={data} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis dataKey="name" type="category" width={120} />
                    <Tooltip
                      formatter={(value) => [`${value} equipos`, 'Cantidad']}
                      cursor={{fill: 'hsl(var(--muted))'}}
                    />
                    <Legend />
                    <Bar dataKey="equipos" name="Cantidad de Equipos" fill={regionColors[index % regionColors.length]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
