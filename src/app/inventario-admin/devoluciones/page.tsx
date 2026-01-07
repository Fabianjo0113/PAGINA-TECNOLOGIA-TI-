
"use client";

import React, { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/skeleton';
import { InventoryProvider } from '@/contexts/inventory-context';
import { AppShell } from '@/components/app-shell';

const DevolucionesComponent = dynamic(
  () => import("@/components/inventario-admin/devoluciones-component"),
  {
    ssr: false,
    loading: () => <DevolucionesLoadingSkeleton />
  }
);

function DevolucionesLoadingSkeleton() {
    return (
        <div className="space-y-4">
            <Skeleton className="h-12 w-1/3" />
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-[400px] w-full" />
        </div>
    );
}

export default function DevolucionesPage() {
  return (
    <AppShell>
        <InventoryProvider>
            <Suspense fallback={<DevolucionesLoadingSkeleton />}>
                <DevolucionesComponent />
            </Suspense>
        </InventoryProvider>
    </AppShell>
  );
}
