
"use client";

import React from 'react';
import { InventoryProvider } from '@/contexts/inventory-context';
import { InventarioPageComponent } from '@/components/inventario-page-component';

// Componente Wrapper para la página de Telecomunicaciones
function TelecomInventoryPage() {
  return <InventarioPageComponent categoryFilter="Telecomunicaciones" pageTitle="Inventario de Telecomunicaciones" pageDescription="Gestiona todos los activos de red como switches, routers y firewalls." />;
}

// Componente principal que exportamos
export default function TelecomPage() {
    return (
        <InventoryProvider>
            <TelecomInventoryPage />
        </InventoryProvider>
    );
}

    