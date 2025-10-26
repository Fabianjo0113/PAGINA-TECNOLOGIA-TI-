
"use client";

import React from 'react';
import { InventoryProvider } from '@/contexts/inventory-context';
import StockInComponent from '@/components/inventario-admin/stock-in-component'; // Adjusted path

export default function StockInPageWrapper() {
    return (
        <InventoryProvider>
            <StockInComponent />
        </InventoryProvider>
    );
}
