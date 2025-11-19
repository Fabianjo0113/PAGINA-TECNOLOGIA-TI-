
"use client";

import { InventoryProvider } from "@/contexts/inventory-context";
import TransferStockComponent from "@/components/inventario-admin/transfer-stock-component";

export default function TransferenciasPage() {
    return (
        <InventoryProvider>
            <TransferStockComponent />
        </InventoryProvider>
    );
}
