"use client";

import React, { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/skeleton';
import { AppShell } from '@/components/app-shell';
import { Loader2 } from 'lucide-react';

const InventarioPageComponent = dynamic(
  () => import('@/components/inventario-page-component').then(mod => mod.InventarioPageComponent),
  {
    ssr: false,
    loading: () => <InventarioPageLoadingSkeleton />
  }
);

function InventarioPageLoadingSkeleton() {
    return (
        <div className="flex items-center justify-center h-[calc(100vh-200px)]">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
        </div>
    );
}

export default function InventarioPage() {
  return (
    <AppShell>
        <Suspense fallback={<InventarioPageLoadingSkeleton />}>
            <InventarioPageComponent />
        </Suspense>
    </AppShell>
  );
}
