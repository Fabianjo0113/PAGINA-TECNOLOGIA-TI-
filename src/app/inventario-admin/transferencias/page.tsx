"use client";

import React, { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { InventoryProvider } from "@/contexts/inventory-context";
import { Skeleton } from '@/components/ui/skeleton';

const TransferenciasComponent = dynamic(
  () => import("@/components/inventario-admin/transfer-stock-component").then(mod => mod.TransferenciasComponent),
  { 
    ssr: false,
    loading: () => <TransferenciasLoadingSkeleton />
  }
);

function TransferenciasLoadingSkeleton() {
    return (
        <div className="space-y-4">
            <Skeleton className="h-12 w-1/3" />
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-[400px] w-full" />
        </div>
    );
}

export default function TransferenciasPage() {
    return (
        <InventoryProvider>
            <Suspense fallback={<TransferenciasLoadingSkeleton />}>
                <TransferenciasComponent />
            </Suspense>
        </InventoryProvider>
    );
}
