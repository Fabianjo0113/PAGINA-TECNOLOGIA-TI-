
"use client";

import { useInventory, InventoryProvider } from "@/contexts/inventory-context";
import StockOutComponent from "@/components/inventario-admin/stock-out-component";

export default function SalidasPage() {
    return (
        <InventoryProvider>
            <StockOutComponent />
        </InventoryProvider>
    );
}
