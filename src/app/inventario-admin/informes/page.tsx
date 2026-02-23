"use client";

import InventoryReportsComponent from '@/components/inventario-admin/informes-component';
import { AppShell } from '@/components/app-shell';
import { InventoryProvider } from '@/contexts/inventory-context';

export default function InventoryReportsPage() {
    return (
        <AppShell>
            <InventoryProvider>
                <InventoryReportsComponent />
            </InventoryProvider>
        </AppShell>
    );
}