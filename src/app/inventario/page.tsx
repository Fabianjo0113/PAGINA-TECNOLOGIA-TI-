"use client";

import React, { Suspense } from 'react';
import { InventarioPageComponent } from '@/components/inventario-page-component';
import { AppShell } from '@/components/app-shell';
import { Skeleton } from '@/components/ui/skeleton';

function InventarioPageContent() {
    return (
        <InventarioPageComponent 
            pageTitle="Inventario General de Equipos"
            pageDescription="Visualiza, gestiona y exporta todos los activos de TI de la organización."
        />
    )
}

export default function InventarioPage() {
    return (
        <AppShell>
            <Suspense fallback={<Skeleton className="h-[600px] w-full" />}>
                <InventarioPageContent />
            </Suspense>
        </AppShell>
    );
}
