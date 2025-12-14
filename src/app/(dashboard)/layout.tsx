"use client";

import { CartProvider } from "@/context/cart-context";
import { InventoryProvider } from "@/contexts/inventory-context";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return (
        <InventoryProvider>
            <CartProvider>
                {children}
            </CartProvider>
        </InventoryProvider>
    );
}
