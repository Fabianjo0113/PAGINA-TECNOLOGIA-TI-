"use client";

import { InventoryProvider } from "@/contexts/inventory-context";
import { TransferenciasComponent } from "@/components/inventario-admin/transfer-stock-component";

export default function TransferenciasPage() {
    return (
        <InventoryProvider>
            <TransferenciasComponent />
        </InventoryProvider>
    );
}
