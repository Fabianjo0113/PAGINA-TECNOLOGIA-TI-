
"use client";

import React from 'react';
import { InventoryProvider } from '@/contexts/inventory-context';
import { InventarioPageComponent } from '@/components/inventario-page-component';

export default function InventarioPage() {
    return (
        <InventoryProvider>
            <InventarioPageComponent />
        </InventoryProvider>
    );
}
