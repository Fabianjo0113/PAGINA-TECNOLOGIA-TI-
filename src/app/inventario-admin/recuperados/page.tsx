
"use client";

import React, { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/skeleton';
import { InventoryProvider } from '@/contexts/inventory-context';
import { AppShell } from '@/components/app-shell';

const SalvageStockComponent = dynamic(
  () => import("@/components/inventario-admin/salvage-stock-component"),
  {
    ssr: false,
    loading: () => <RecuperadosLoadingSkeleton />
  }
);

function RecuperadosLoadingSkeleton() {
    return (
        <div className="space-y-4">
            <Skeleton className="h-12 w-1/3" />
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-[400px] w-full" />
        </div>
    );
}

export default function RecuperadosPage() {
    return (
        <AppShell>
            <InventoryProvider>
                <Suspense fallback={<RecuperadosLoadingSkeleton />}>
                    <SalvageStockComponent />
                </Suspense>
            </InventoryProvider>
        </AppShell>
    );
}
