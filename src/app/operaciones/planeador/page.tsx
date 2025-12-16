"use client";

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RouteManager } from '@/components/operaciones/route-manager';
import { ViaticosManager } from '@/components/operaciones/viaticos-manager';
import { ActivityLog } from '@/components/operaciones/activity-log';
import MapSection from '@/components/operaciones/map-section';
import { Reports } from '@/components/operaciones/reports';
import { GeolocationTracker } from '@/components/operaciones/geolocation-tracker';
import { WeeklyPlanner } from '@/components/operaciones/weekly-planner';
import { PageHeader } from '@/components/page-header';

export default function PlaneadorPage() {
  return (
    <div className="space-y-6">
      <PageHeader 
        title="Planeador de Operaciones y Mantenimiento"
        description="Planifica, asigna y visualiza las rutas y tareas del equipo técnico."
      />
      <GeolocationTracker />
      <Tabs defaultValue="planner" className="w-full">
        <TabsList>
          <TabsTrigger value="planner">Planeador Semanal</TabsTrigger>
          <TabsTrigger value="map">Mapa de Operaciones</TabsTrigger>
          <TabsTrigger value="routes">Gestor de Rutas</TabsTrigger>
        </TabsList>
        <TabsContent value="planner" className="mt-4">
          <WeeklyPlanner />
        </TabsContent>
        <TabsContent value="map" className="mt-4">
          <MapSection />
        </TabsContent>
        <TabsContent value="routes" className="mt-4">
           <RouteManager />
        </TabsContent>
      </Tabs>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ViaticosManager />
        <ActivityLog />
      </div>
      <Reports />
    </div>
  );
}