
"use client";

import { useInventory, InventoryProvider } from "@/contexts/inventory-context";
import { ProductosPageComponent } from "@/components/inventario-admin/productos/page";

export default function ProductosPage() {
    return (
        <InventoryProvider>
            <ProductosPageComponent />
        </InventoryProvider>
    );
}
