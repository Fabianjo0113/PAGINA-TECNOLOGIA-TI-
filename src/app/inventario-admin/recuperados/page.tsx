
"use client";

import { useInventory, InventoryProvider } from "@/contexts/inventory-context";
import SalvageStockComponent from "@/components/inventario-admin/salvage-stock-component";

export default function RecuperadosPage() {
    return (
        <InventoryProvider>
            <SalvageStockComponent />
        </InventoryProvider>
    );
}
