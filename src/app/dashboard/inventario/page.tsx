
"use client";

import React from 'react';
import InventarioDashboardPageComponent from '@/components/dashboard/inventario/page';
import { AppShell } from '@/components/app-shell';
import { InventoryProvider } from '@/contexts/inventory-context';

export default function InventarioDashboardPage() {
    return (
        <AppShell>
            <InventoryProvider>
                <InventarioDashboardPageComponent />
            </InventoryProvider>
        </AppShell>
    );
}
