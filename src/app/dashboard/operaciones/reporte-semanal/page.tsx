"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { getActas } from '@/lib/actions/actas';
import { getSatisfaccionSurveys } from '@/lib/actions/surveys';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Trophy, CheckCircle, Star, Users, Loader2 } from 'lucide-react';
import { subDays, isWithinInterval } from 'date-fns';
import type { ActaData, SatisfaccionMantenimientoData } from '@/lib/schema';
import { getInitials } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { AppShell } from '@/components/app-shell';


interface Stats {
  completedActs: number;
  avgRating: number;
  topTechnician: { name: string; count: number };
}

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

function ReporteSemanalPageComponent() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const today = new Date();
      const oneWeekAgo = subDays(today, 7);

      const [actas, encuestas] = await Promise.all([
        getActas(),
        getSatisfaccionSurveys(),
      ]);

      const recentActas = actas.filter(acta => 
        acta.status === 'Finalizado' && 
        acta.fechaMantenimiento && 
        isWithinInterval(new Date(acta.fechaMantenimiento as string), { start: oneWeekAgo, end: today })
      );

      const completedActs = recentActas.length;

      const recentSurveys = encuestas.filter(encuesta => 
        encuesta.fechaCreacion && 
        isWithinInterval(new Date(encuesta.fechaCreacion as string), { start: oneWeekAgo, end: today })
      );
      
      const avgRating = recentSurveys.length > 0
        ? recentSurveys.reduce((sum, s) => sum + (s.calidad || 0), 0) / recentSurveys.length
        : 0;

      const techPerformance: Record<string, number> = {};
      recentActas.forEach(acta => {
        const techName = acta.firmaEntregaNombre || 'Desconocido';
        techPerformance[techName] = (techPerformance[techName] || 0) + 1;
      });

      const topTechnician = Object.entries(techPerformance).reduce(
        (top, [name, count]) => (count > top.count ? { name, count } : top),
        { name: 'N/A', count: 0 }
      );
      
      setStats({ completedActs, avgRating, topTechnician });
      setLoading(false);
    }

    fetchData();
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Reporte Semanal de Eficiencia TI"
        description="Un resumen del rendimiento y las actividades clave de la última semana."
      />

      {loading ? (
        <div className="flex justify-center items-center h-64">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
        </div>
      ) : stats ? (
        <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <StatCard title="Equipos Certificados (Actas)" value={stats.completedActs} icon={CheckCircle} />
                <StatCard title="Calificación Promedio" value={`${stats.avgRating.toFixed(2)} / 5.0`} icon={Star} />
                <StatCard title="Técnicos Activos" value={Object.keys(stats.topTechnician.name !== 'N/A' ? { [stats.topTechnician.name]: 1 } : {}).length} icon={Users} />
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Trophy className="text-yellow-500"/>
                        Técnico Destacado de la Semana
                    </CardTitle>
                </CardHeader>
                <CardContent className="flex items-center gap-4">
                     <Avatar className="h-16 w-16">
                        <AvatarFallback className="text-xl">{getInitials(stats.topTechnician.name)}</AvatarFallback>
                    </Avatar>
                    <div>
                        <p className="text-xl font-bold">{stats.topTechnician.name}</p>
                        <p className="text-muted-foreground">{stats.topTechnician.count} mantenimientos completados</p>
                    </div>
                </CardContent>
            </Card>

            <Card className="bg-slate-800 text-white">
                <CardHeader>
                     <CardTitle className="text-lg">📊 REPORTE SEMANAL DE EFICIENCIA TI</CardTitle>
                </CardHeader>
                <CardContent className="font-mono text-sm space-y-2">
                    <p className="border-b border-slate-600 pb-2">---------------------------------------</p>
                    <p>✅ Equipos Certificados: <span className="font-bold text-green-400">{stats.completedActs}</span></p>
                    <p>⭐ Calificación Promedio Usuarios: <span className="font-bold text-yellow-400">{stats.avgRating.toFixed(2)} / 5.0</span></p>
                    <Separator className="bg-slate-600 my-2" />
                    <p>🏆 <span className="italic">Técnico Destacado:</span> <span className="font-bold text-cyan-400">{stats.topTechnician.name}</span></p>
                    <Separator className="bg-slate-600 my-2" />
                    <p className="text-xs text-slate-400 italic pt-2">"La excelencia técnica es nuestra prioridad."</p>
                </CardContent>
            </Card>
        </>
      ) : (
        <p>No se pudieron cargar las estadísticas.</p>
      )}
    </div>
  );
}


export default function ReporteSemanalPage() {
    return (
        <AppShell>
            <ReporteSemanalPageComponent />
        </AppShell>
    );
}
