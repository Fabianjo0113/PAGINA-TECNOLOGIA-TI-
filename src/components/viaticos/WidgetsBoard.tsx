
"use client";

import React, { useMemo } from 'react';
import type { ViaticosData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency } from '@/lib/utils';
import { DollarSign, Plane, Clock, CheckCircle } from 'lucide-react';

const calculateTotal = (items: ViaticosData['items']) => {
    if (!items) return 0;
    return items.reduce((total, item) => total + (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0), 0);
};

const StatCard = ({ title, value, icon: Icon }: { title: string; value: string | number; icon: React.ElementType }) => (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            <Icon className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
            <div className="text-2xl font-bold">{value}</div>
        </CardContent>
    </Card>
);

interface WidgetsBoardProps {
  rows: (ViaticosData & { id: string })[];
}

export function WidgetsBoard({ rows }: WidgetsBoardProps) {
    const stats = useMemo(() => {
        const approvedOrPaid = rows.filter(v => v.status === 'Pagado' || v.status === 'Programado' || v.status === 'Aprobado por Gerencia');
        const totalSpent = approvedOrPaid.reduce((acc, v) => acc + calculateTotal(v.items), 0);
        const pendingCount = rows.filter(v => v.status === 'Pendiente' || v.status === 'Aprobado por Lider').length;
        const totalTrips = rows.length;
        const completedTrips = rows.filter(v => v.status === 'Pagado').length;
        return { totalSpent, pendingCount, totalTrips, completedTrips };
    }, [rows]);

    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Total Gastado (Aprobado)" value={formatCurrency(stats.totalSpent)} icon={DollarSign} />
            <StatCard title="Solicitudes Pendientes" value={stats.pendingCount} icon={Clock} />
            <StatCard title="Total Viajes Registrados" value={stats.totalTrips} icon={Plane} />
            <StatCard title="Viajes Completados (Pagados)" value={stats.completedTrips} icon={CheckCircle} />
        </div>
    );
}
