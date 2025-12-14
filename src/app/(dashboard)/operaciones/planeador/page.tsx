
"use client";

import React from 'react';
import dynamic from 'next/dynamic';
import { KpiCard } from "@/components/operaciones/kpi-card";
import { WeeklyPlanner } from "@/components/operaciones/weekly-planner";
import { RouteManager } from "@/components/operaciones/route-manager";
import { ActivityLog } from "@/components/operaciones/activity-log";
import { ViaticosManager } from "@/components/operaciones/viaticos-manager";
import { Reports } from "@/components/operaciones/reports";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from '@/components/ui/skeleton';
import { GeolocationTracker } from '@/components/operaciones/geolocation-tracker';
import { useAuth } from '@/hooks/use-auth';

const MapSection = dynamic(() => import('@/components/operaciones/map-section'), {
  ssr: false,
  loading: () => <Skeleton className="h-[400px] w-full" />,
});

export default function PlaneadorOperativoPage() {
  const { userProfile } = useAuth();
  const isTechnician = userProfile?.role?.includes('tecnico');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Planeador Operativo"
        description="Vista integral para la gestión de técnicos, rutas, actividades y viáticos."
      />

      {isTechnician && (
        <GeolocationTracker />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <KpiCard />
      </div>

      <WeeklyPlanner />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RouteManager />
        <MapSection />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ActivityLog />
        <ViaticosManager />
      </div>

      <Reports />
    </div>
  );
}
