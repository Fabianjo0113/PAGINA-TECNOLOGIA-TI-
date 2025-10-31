
"use client";

import React from 'react';
import AppShell from '@/components/app-shell';
import { CartProvider } from '@/context/cart-context';

export function AppLayout({ children }: { children: React.ReactNode }) {
    return (
        <CartProvider>
            <AppShell>
                {children}
            </AppShell>
        </CartProvider>
    );
}

