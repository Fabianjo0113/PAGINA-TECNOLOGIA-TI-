
"use client";

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface AreaChartReportProps {
    data: any[];
    xDataKey: string;
    yDataKey1: string;
    yDataKey2?: string;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="p-2 bg-background/90 backdrop-blur-sm border rounded-lg shadow-lg">
        <p className="label font-bold text-foreground">{`${label}`}</p>
        {payload.map((pld: any, index: number) => (
            <p key={index} style={{ color: pld.stroke }}>{`${pld.name}: ${pld.dataKey === 'Ingresos' ? '$' : ''}${pld.value.toLocaleString('es-CO')}`}</p>
        ))}
      </div>
    );
  }
  return null;
};


export function AreaChartReport({ data, xDataKey, yDataKey1, yDataKey2 }: AreaChartReportProps) {
    return (
        <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={data} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                 <defs>
                    <linearGradient id="colorIngresos" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0}/>
                    </linearGradient>
                    {yDataKey2 && <linearGradient id="colorPedidos" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0}/>
                    </linearGradient>}
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey={xDataKey} tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
                <YAxis yAxisId="left" orientation="left" stroke="hsl(var(--chart-1))" tick={{fontSize: 12}} axisLine={false} tickLine={false} tickFormatter={(value) => `$${Number(value)/1000}k`} />
                {yDataKey2 && <YAxis yAxisId="right" orientation="right" stroke="hsl(var(--chart-2))" tick={{fontSize: 12}} axisLine={false} tickLine={false} />}
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Area yAxisId="left" type="monotone" dataKey={yDataKey1} stroke="hsl(var(--chart-1))" fillOpacity={1} fill="url(#colorIngresos)" strokeWidth={2} name="Ingresos" />
                {yDataKey2 && <Area yAxisId="right" type="monotone" dataKey={yDataKey2} stroke="hsl(var(--chart-2))" fillOpacity={1} fill="url(#colorPedidos)" strokeWidth={2} name="Pedidos" />}
            </AreaChart>
        </ResponsiveContainer>
    );
}
