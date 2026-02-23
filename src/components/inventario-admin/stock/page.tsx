"use client";

import StockFinalPageContent from '@/components/inventario-admin/stock-component';
import { AppShell } from '@/components/app-shell';
import { InventoryProvider } from '@/contexts/inventory-context';

export default function StockFinalPage() {
    return (
        <AppShell>
            <InventoryProvider>
                <StockFinalPageContent />
            </InventoryProvider>
        </AppShell>
    );
}