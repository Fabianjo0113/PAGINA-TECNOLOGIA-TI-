"use client";

import { InventoryProvider } from "@/contexts/inventory-context";
import DevolucionesComponent from "@/components/inventario-admin/devoluciones-component";

export default function DevolucionesPage() {
    return (
        <InventoryProvider>
            <DevolucionesComponent />
        </InventoryProvider>
    );
}
