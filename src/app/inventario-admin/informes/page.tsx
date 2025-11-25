"use client";

import { InventoryProvider } from '@/contexts/inventory-context';
import InventoryReportsComponent from '@/components/inventario-admin/informes-component';

export default function InventoryReportsPage() {
    return (
        <InventoryProvider>
            <InventoryReportsComponent />
        </InventoryProvider>
    );
}
