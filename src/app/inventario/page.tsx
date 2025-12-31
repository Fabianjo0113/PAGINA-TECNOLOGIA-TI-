
"use client";

import React from 'react';
import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/skeleton';
import { InventarioPageComponent } from '@/components/inventario-page-component';
import { AppShell } from '@/components/app-shell';

// Dynamically import the component that uses client-side hooks/state
// const InventarioPageComponent = dynamic(
//   () => import('@/components/inventario-page-component').then(mod => mod.InventarioPageComponent),
//   { 
//     ssr: false,
//     loading: () => <InventarioPageLoadingSkeleton />
//   }
// );

function InventarioPageLoadingSkeleton() {
    return (
        <div className="space-y-4">
            <Skeleton className="h-12 w-1/3" />
            <div className="grid grid-cols-4 gap-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
            </div>
            <Skeleton className="h-[400px] w-full" />
        </div>
    );
}


export default function InventarioPage() {
    return (
        <AppShell>
            <InventarioPageComponent />
        </AppShell>
    );
}
