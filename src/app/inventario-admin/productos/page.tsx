
"use client";

import { ProductosPageComponent } from "@/components/inventario-admin/productos/page";
import { InventoryProvider } from "@/contexts/inventory-context";
import { AppShell } from "@/components/app-shell";

export default function ProductosPage() {
    return (
        <AppShell>
            <InventoryProvider>
                <ProductosPageComponent />
            </InventoryProvider>
        </AppShell>
    );
}
