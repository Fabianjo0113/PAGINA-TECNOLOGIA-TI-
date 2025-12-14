
"use client";

import React from 'react';
import dynamic from 'next/dynamic';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { KpiCard } from "@/components/operaciones/kpi-card";
import { WeeklyPlanner } from "@/components/operaciones/weekly-planner";
import { RouteManager } from "@/components/operaciones/route-manager";
import { ActivityLog } from "@/components/operaciones/activity-log";
import { ViaticosManager } from "@/components/operaciones/viaticos-manager";
import { Reports } from "@/components/operaciones/reports";
import { PageHeader } from "@/components/page-header";

// Dynamic import for the map component to avoid SSR issues with Leaflet
const MapSection = dynamic(() => import('@/components/operaciones/map-section'), {
  ssr: false,
  loading: () => <div className="h-[400px] bg-muted rounded-lg animate-pulse" />,
});

export default function PlaneadorOperativoPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="Planeador Operativo"
        description="Vista integral para la gestión de técnicos, rutas, actividades y viáticos."
      />

      <KpiCard />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <WeeklyPlanner />
        <RouteManager />
      </div>

      <MapSection />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ActivityLog />
        <ViaticosManager />
      </div>

      <Reports />
    </div>
  );
}
