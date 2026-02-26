
"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface BarChartReportProps {
    data: any[];
    yDataKey: string;
    xDataKey: string;
}

const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

const CustomizedYAxisTick = (props: any) => {
  const { x, y, payload } = props;
  const maxChars = 20; // Max characters to show before truncating
  const tickValue = payload.value.length > maxChars
    ? `${payload.value.substring(0, maxChars)}...`
    : payload.value;

  return (
    <g transform={`translate(${x},${y})`}>
      <title>{payload.value}</title>
      <text x={0} y={0} dy={4} textAnchor="end" fill="hsl(var(--muted-foreground))" fontSize={11}>
        {tickValue}
      </text>
    </g>
  );
};

export function BarChartReport({ data, yDataKey, xDataKey }: BarChartReportProps) {
    return (
        <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data} layout="vertical" margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                <XAxis type="number" tick={{fontSize: 12}} stroke="hsl(var(--muted-foreground))" axisLine={false} tickLine={false} />
                <YAxis dataKey={yDataKey} type="category" tickLine={false} axisLine={false} width={100} tick={<CustomizedYAxisTick />} />
                <Tooltip cursor={{fill: 'hsl(var(--muted))'}} />
                <Bar dataKey={xDataKey} name="Unidades" radius={[0, 8, 8, 0]} barSize={25}>
                    {data.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                </Bar>
            </BarChart>
        </ResponsiveContainer>
    );
}
