
"use client";

import React, { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/skeleton';
import { InventoryProvider } from '@/contexts/inventory-context';

const StockInComponent = dynamic(
  () => import('@/components/inventario-admin/stock-in-component'),
  {
    ssr: false,
    loading: () => <EntradasLoadingSkeleton />
  }
);

function EntradasLoadingSkeleton() {
    return (
        <div className="space-y-4">
            <Skeleton className="h-12 w-1/3" />
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-[400px] w-full" />
        </div>
    );
}

export default function EntradasPage() {
    return (
        <InventoryProvider>
            <Suspense fallback={<EntradasLoadingSkeleton />}>
                <StockInComponent />
            </Suspense>
        </InventoryProvider>
    );
}
