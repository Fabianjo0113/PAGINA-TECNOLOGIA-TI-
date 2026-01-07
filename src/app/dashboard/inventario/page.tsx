
"use client";

import React from 'react';
import { InventoryProvider } from '@/contexts/inventory-context';
import InventarioDashboardPageComponent from '@/components/dashboard/inventario/page';
import { ElabInventoryProvider } from '@/hooks/use-elab-inventory';

export default function InventarioDashboardPage() {
    return (
        <InventoryProvider>
            <ElabInventoryProvider>
                <InventarioDashboardPageComponent />
            </ElabInventoryProvider>
        </InventoryProvider>
    );
}
