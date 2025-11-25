"use client";

import React from 'react';
import { InventoryProvider } from '@/contexts/inventory-context';
import { InventarioPageComponent } from '@/components/inventario-page-component';

function TelecomInventoryPage() {
  return <InventarioPageComponent categoryFilter="Telecomunicaciones" pageTitle="Inventario de Telecomunicaciones" pageDescription="Gestiona todos los activos de red como switches, routers y firewalls." />;
}

export default function TelecomPage() {
    return (
        <InventoryProvider>
            <TelecomInventoryPage />
        </InventoryProvider>
    );
}
