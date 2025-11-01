
"use client";

import { useInventory, InventoryProvider } from '@/contexts/inventory-context';
import StockInComponent from '@/components/inventario-admin/stock-in-component';

export default function EntradasPage() {
    return (
        <InventoryProvider>
            <StockInComponent />
        </InventoryProvider>
    );
}
