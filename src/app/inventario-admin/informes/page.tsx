
"use client";

import InventoryReportsComponent from '@/components/inventario-admin/informes-component';
import { InventoryProvider } from '@/contexts/inventory-context';
import { AppShell } from '@/components/app-shell';

export default function InventoryReportsPage() {
    return (
        <AppShell>
            <InventoryProvider>
                <InventoryReportsComponent />
            </InventoryProvider>
        </AppShell>
    );
}
