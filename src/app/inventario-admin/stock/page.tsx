
"use client";

import StockFinalPageContent from '@/components/inventario-admin/stock-component';
import { InventoryProvider } from '@/contexts/inventory-context';

export default function StockFinalPage() {
    return (
        <InventoryProvider>
            <StockFinalPageContent />
        </InventoryProvider>
    );
}
