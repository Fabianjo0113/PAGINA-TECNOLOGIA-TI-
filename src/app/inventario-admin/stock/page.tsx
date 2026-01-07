
"use client";

import StockFinalPageContent from '@/components/inventario-admin/stock-component';
import { InventoryProvider } from '@/contexts/inventory-context';
import { AppShell } from '@/components/app-shell';

export default function StockFinalPage() {
    return (
        <AppShell>
            <InventoryProvider>
                <StockFinalPageContent />
            </InventoryProvider>
        </AppShell>
    );
}
