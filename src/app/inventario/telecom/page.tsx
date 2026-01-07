"use client";

import React from 'react';
import { InventarioPageComponent } from '@/components/inventario-page-component';
import { AppShell } from '@/components/app-shell';

// Componente Wrapper para la página de Telecomunicaciones
function TelecomInventoryPage() {
  return <InventarioPageComponent categoryFilter="Telecomunicaciones" pageTitle="Inventario de Telecomunicaciones" pageDescription="Gestiona todos los activos de red como switches, routers y firewalls." />;
}

// Componente principal que exportamos
export default function TelecomPage() {
    return (
        <AppShell>
            <TelecomInventoryPage />
        </AppShell>
    );
}
