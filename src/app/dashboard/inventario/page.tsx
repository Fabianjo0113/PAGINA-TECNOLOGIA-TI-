
"use client";

import React from 'react';
import { InventoryProvider } from '@/contexts/inventory-context';
import InventarioDashboardPageComponent from '@/components/dashboard/inventario/page';

export default function InventarioDashboardPage() {
    return (
        <InventoryProvider>
            <InventarioDashboardPageComponent />
        </InventoryProvider>
    );
}
