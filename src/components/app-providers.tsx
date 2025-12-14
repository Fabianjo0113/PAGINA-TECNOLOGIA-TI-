
"use client";

import { AuthProvider } from '@/hooks/use-auth';
import { FirebaseProvider } from '@/firebase/provider';
import { type ReactNode } from 'react';
import { InventoryProvider } from '@/contexts/inventory-context';
import { CartProvider } from '@/context/cart-context';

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
