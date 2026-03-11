"use client";

import React, { Suspense } from 'react';
import { InventarioPageComponent } from '@/components/inventario-page-component';
import { AppShell } from '@/components/app-shell';
import { Skeleton } from '@/components/ui/skeleton';

function TelecomInventoryPageContent() {
  return <InventarioPageComponent categoryFilter="Telecomunicaciones" pageTitle="Inventario de Telecomunicaciones" pageDescription="Gestiona todos los activos de red como switches, routers y firewalls." />;
}

export default function TelecomPage() {
    return (
        <AppShell>
            <Suspense fallback={<Skeleton className="h-[600px] w-full" />}>
                <TelecomInventoryPageContent />
            </Suspense>
        </AppShell>
    );
}
