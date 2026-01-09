
"use client";

import React from 'react';
import { InventarioPageComponent } from '@/components/inventario-page-component';
import { AppShell } from '@/components/app-shell';
import { InventoryProvider } from '@/contexts/inventory-context';

function TelecomInventoryPage() {
  return <InventarioPageComponent categoryFilter="Telecomunicaciones" pageTitle="Inventario de Telecomunicaciones" pageDescription="Gestiona todos los activos de red como switches, routers y firewalls." />;
}

export default function TelecomPage() {
    return (
        <AppShell>
             <InventoryProvider>
                <TelecomInventoryPage />
            </InventoryProvider>
        </AppShell>
    );
}
