"use client";

import React from 'react';
import AppShell from '@/components/app-shell';
import { usePathname } from 'next/navigation';
import { CartProvider } from '@/context/cart-context';

export function AppLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const isStoreRoute = pathname.startsWith('/elab') || pathname.startsWith('/cart') || pathname.startsWith('/checkout');

    return (
        <CartProvider>
            <AppShell>
                {children}
            </AppShell>
        </CartProvider>
    );
}
