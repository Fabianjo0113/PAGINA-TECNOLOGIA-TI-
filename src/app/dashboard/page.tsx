
"use client";

import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import { Loader2, Calendar as CalendarIcon, ArrowUp, ArrowDown, ExternalLink } from "lucide-react";
import { PendingApprovalPage } from "@/components/pending-approval-page";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { type DateRange } from "react-day-picker";
import { addDays, format } from "date-fns";
import { es } from 'date-fns/locale';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  RadialBarChart,
  RadialBar,
  Legend,
} from 'recharts';
import { cn } from "@/lib/utils";

const kpiData = [
    { title: "OTs en Proceso", value: "2", change: "+1", changeType: "increase" },
    { title: "OTs en Revisión", value: "0", change: "0", changeType: "neutral" },
    { title: "OTs Finalizadas", value: "11", change: "+5", changeType: "increase" },
    { title: "Tareas Pendientes con Atraso", value: "4", change: "+1", changeType: "decrease" },
    { title: "Fallas Causaron Daños", value: "0", change: "0", changeType: "neutral" },
    { title: "Equipos Detenidos", value: "0", change: "0", changeType: "neutral" },
    { title: "Paradas Planificadas", value: "0", change: "0", changeType: "neutral" },
    { title: "Paradas no planificadas", value: "0", change: "0", changeType: "neutral" },
];

const ordenesTrabajoData = [
  { name: 'OTs Creadas', value: 18, fill: 'hsl(var(--primary))' },
  { name: 'OTs Finalizadas', value: 15, fill: 'hsl(var(--chart-3))' },
  { name: 'OTs Pendientes', value: 2, fill: 'hsl(var(--chart-2))' },
];

const cumplimientoData = [{ name: 'cumplimiento', value: 84.6 }];
const COLORS = ['hsl(var(--primary))', 'hsl(var(--muted))'];

const prioridadesData = [
    { name: 'Alta', value: 12.3, fill: 'hsl(var(--destructive))' },
    { name: 'Media', value: 87.7, fill: 'hsl(var(--chart-3))' }
];

const KpiCard = ({ title, value, change, changeType }: { title: string; value: string; change: string, changeType: 'increase' | 'decrease' | 'neutral' }) => {
    const ChangeIcon = changeType === 'increase' ? ArrowUp : ArrowDown;
    const colorClass = changeType === 'increase' ? 'text-green-500' : changeType === 'decrease' ? 'text-red-500' : 'text-muted-foreground';

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
                 <Button variant="ghost" size="icon" className="h-6 w-6">
                    <ExternalLink className="h-4 w-4 text-muted-foreground" />
                </Button>
            </CardHeader>
            <CardContent>
                <div className="text-4xl font-bold">{value}</div>
                <p className="text-xs text-muted-foreground flex items-center">
                    <span className={cn("flex items-center", colorClass)}>
                        {changeType !== 'neutral' && <ChangeIcon className="h-4 w-4 mr-1" />}
                        {change}
                    </span>
                     <span className="ml-1">vs ayer</span>
                </p>
            </CardContent>
        </Card>
    );
};

export default function DashboardPage() {
  const { userProfile, loading } = useAuth();
  const [date, setDate] = useState<DateRange | undefined>({
    from: addDays(new Date(), -30),
    to: new Date(),
  });

  if (loading) {
    return <div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  if (userProfile?.role === 'usuario') {
    return <PendingApprovalPage />;
  }
  
  return (
    <div className="w-full space-y-6">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <h1 className="text-2xl font-bold">Dashboard</h1>
            <div className="flex items-center gap-2">
                <DateRangePicker date={date} setDate={setDate} />
            </div>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {kpiData.slice(0, 4).map(item => <KpiCard key={item.title} {...item} />)}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="lg:col-span-1">
                <CardHeader><CardTitle className="text-base">Tareas Planificadas vs No Planificadas</CardTitle></CardHeader>
                <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                        <PieChart>
                             <Pie data={[{name: 'Planificadas', value: 100}]} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={60} fill="hsl(var(--primary))" labelLine={false} label={({ cx, cy, midAngle, innerRadius, outerRadius, value }) => {
                                const RADIAN = Math.PI / 180;
                                const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                                const x = cx + radius * Math.cos(-midAngle * RADIAN);
                                const y = cy + radius * Math.sin(-midAngle * RADIAN);
                                return (<text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" className="font-bold">{`${value}%`}</text>);
                            }}>
                                <Cell key="planificadas" fill="hsl(var(--primary))" />
                            </Pie>
                            <Tooltip />
                            <Legend iconType="circle" />
                        </PieChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
            <Card className="lg:col-span-1">
                <CardHeader><CardTitle className="text-base">Porcentaje de Cumplimiento</CardTitle></CardHeader>
                <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                         <RadialBarChart innerRadius="70%" outerRadius="85%" barSize={20} data={cumplimientoData} startAngle={90} endAngle={-270}>
                            <RadialBar background dataKey='value' cornerRadius={10} fill="hsl(var(--primary))" />
                            <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" className="text-3xl font-bold fill-foreground">{`${cumplimientoData[0].value}%`}</text>
                            <Legend iconSize={10} layout="vertical" verticalAlign="middle" align="right" wrapperStyle={{ right: '10%', top: '50%', transform: 'translateY(-50%)' }} payload={[{value: 'OTs Finalizadas', type: 'circle', color: 'hsl(var(--primary))'}]} />
                        </RadialBarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
            <Card className="lg:col-span-1">
                <CardHeader><CardTitle className="text-base">Órdenes de Trabajo</CardTitle></CardHeader>
                <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={ordenesTrabajoData} layout="vertical" margin={{ left: 10 }}>
                            <XAxis type="number" hide />
                            <YAxis dataKey="name" type="category" hide />
                            <Tooltip cursor={{ fill: 'hsl(var(--muted))' }} contentStyle={{backgroundColor: 'hsl(var(--background))'}}/>
                            <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={20} />
                        </BarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
             {kpiData.slice(4).map(item => <KpiCard key={item.title} {...item} />)}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="lg:col-span-1">
                <CardHeader><CardTitle className="text-base">Prioridades en Tareas</CardTitle></CardHeader>
                <CardContent>
                     <ResponsiveContainer width="100%" height={200}>
                        <PieChart>
                            <Pie data={prioridadesData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={70} outerRadius={85} paddingAngle={2} labelLine={false} label>
                                {prioridadesData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.fill} />)}
                            </Pie>
                            <Tooltip />
                            <Legend iconType="circle" />
                        </PieChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
            <Card className="lg:col-span-1 flex flex-col">
                <CardHeader><CardTitle className="text-base">Solicitudes de Trabajo</CardTitle></CardHeader>
                <CardContent className="flex-grow flex items-center justify-center flex-col text-muted-foreground">
                    <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center"><svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400"><path d="M12 20V10"/><path d="M18 20V4"/><path d="M6 20V16"/></svg></div>
                    <p className="mt-4 text-sm">Sin datos para mostrar</p>
                </CardContent>
            </Card>
            <Card className="lg:col-span-1 flex flex-col">
                <CardHeader><CardTitle className="text-base">Severidad de las Fallas</CardTitle></CardHeader>
                <CardContent className="flex-grow flex items-center justify-center flex-col text-muted-foreground">
                    <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center"><svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg></div>
                    <p className="mt-4 text-sm">Sin datos para mostrar</p>
                </CardContent>
            </Card>
        </div>
    </div>
  );
}

