
"use client";

import React from 'react';
import dynamic from 'next/dynamic';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from '@/components/ui/skeleton';

// Dynamically import the MapComponent to ensure it only runs on the client side.
const MapComponent = dynamic(() => import('@/components/operaciones/map-component'), {
  ssr: false,
  loading: () => <Skeleton className="h-[480px] w-full" />,
});

export default function MapSection() {
    return (
        <Card>
            <CardHeader>
                <CardTitle>🗺️ Mapa de Operaciones</CardTitle>
                <CardDescription>Visualización geográfica de las rutas y asignaciones de los técnicos.</CardDescription>
            </CardHeader>
            <CardContent>
                <div id="map-container" className="h-[480px] rounded-lg border">
                    <MapComponent />
                </div>
            </CardContent>
        </Card>
    );
}

