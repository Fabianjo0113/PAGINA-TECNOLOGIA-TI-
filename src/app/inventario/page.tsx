"use client";

import React from 'react';
import { InventarioPageComponent } from '@/components/inventario-page-component';
import { AppShell } from '@/components/app-shell';
import { InventoryProvider } from '@/contexts/inventory-context';

export default function InventarioPage() {
    return (
        <AppShell>
            <InventoryProvider>
                <InventarioPageComponent 
                    pageTitle="Inventario General de Equipos"
                    pageDescription="Visualiza, gestiona y exporta todos los activos de TI de la organización."
                />
            </InventoryProvider>
        </AppShell>
    );
}
