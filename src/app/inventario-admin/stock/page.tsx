"use client";

import { InventoryProvider } from '@/contexts/inventory-context';
import StockFinalPageContent from '@/components/inventario-admin/stock-component';

export default function StockFinalPage() {
    return (
        <InventoryProvider>
            <StockFinalPageContent />
        </InventoryProvider>
    );
}
