
"use-client";

import DevolucionesComponent from "@/components/inventario-admin/devoluciones-component";
import { InventoryProvider } from "@/contexts/inventory-context";

export default function DevolucionesPage() {
  return (
    <InventoryProvider>
        <DevolucionesComponent />
    </InventoryProvider>
  );
}
