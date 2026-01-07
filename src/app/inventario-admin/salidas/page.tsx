
"use client";

import React, { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/skeleton';
import { InventoryProvider } from '@/contexts/inventory-context';
import { AppShell } from '@/components/app-shell';

const StockOutComponent = dynamic(
  () => import('@/components/inventario-admin/stock-out-component').then(mod => mod.default),
  {
    ssr: false,
    loading: () => <SalidasLoadingSkeleton />
  }
);


function SalidasLoadingSkeleton() {
    return (
        <div className="space-y-4">
            <Skeleton className="h-12 w-1/3" />
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-[400px] w-full" />
        </div>
    );
}


export default function SalidasPage() {
    return (
        <AppShell>
            <InventoryProvider>
                <Suspense fallback={<SalidasLoadingSkeleton />}>
                    <StockOutComponent />
                </Suspense>
            </InventoryProvider>
        </AppShell>
    );
}
