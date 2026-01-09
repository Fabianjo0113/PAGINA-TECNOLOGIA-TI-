
"use client";

import React from 'react';
import { InventoryProvider } from '@/contexts/inventory-context';
import InventarioDashboardPageComponent from '@/components/dashboard/inventario/page';
import { ElabInventoryProvider } from '@/hooks/use-elab-inventory';
import { AppShell } from '@/components/app-shell';

export default function InventarioDashboardPage() {
    return (
        <AppShell>
            <InventoryProvider>
                <ElabInventoryProvider>
                    <InventarioDashboardPageComponent />
                </ElabInventoryProvider>
            </InventoryProvider>
        </AppShell>
    );
}
