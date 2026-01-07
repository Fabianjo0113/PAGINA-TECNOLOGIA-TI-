
"use client";

import { ProductosPageComponent } from "@/components/inventario-admin/productos/page";
import { AppShell } from "@/components/app-shell";

export default function ProductosPage() {
    return (
        <AppShell>
            <ProductosPageComponent />
        </AppShell>
    );
}
