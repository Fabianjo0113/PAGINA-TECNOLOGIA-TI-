
"use client";

import InventoryReportsComponent from '@/components/inventario-admin/informes-component';
import { InventoryProvider } from '@/contexts/inventory-context';

export default function InventoryReportsPage() {
    return (
        <InventoryProvider>
            <InventoryReportsComponent />
        </InventoryProvider>
    );
}
