
"use client";

import { AuthProvider } from '@/hooks/use-auth';
import { FirebaseProvider } from '@/firebase/provider';
import { CartProvider } from '@/context/cart-context';
import { InventoryProvider } from '@/contexts/inventory-context';
import { type ReactNode } from 'react';

export function AppProviders({ children }: { children: ReactNode }) {
    return (
        <FirebaseProvider>
            <AuthProvider>
                <InventoryProvider>
                    <CartProvider>
                        {children}
                    </CartProvider>
                </InventoryProvider>
            </AuthProvider>
        </FirebaseProvider>
    );
}
