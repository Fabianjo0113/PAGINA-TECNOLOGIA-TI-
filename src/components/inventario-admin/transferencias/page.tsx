
"use client";

import React, { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/skeleton';
import { TransferenciasComponent } from '../transfer-stock-component';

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
        <Suspense fallback={<TransferenciasLoadingSkeleton />}>
            <TransferenciasComponent />
        </Suspense>
    );
}
