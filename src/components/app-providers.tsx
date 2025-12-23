
"use client";

import { AuthProvider } from '@/hooks/use-auth';
import { FirebaseProvider } from '@/firebase/provider';
import { ThemeProvider } from './theme-provider';
import { type ReactNode, useEffect } from 'react';
import { Toaster } from './ui/toaster';
import { CartProvider } from '@/context/cart-context';
import { InventoryProvider } from '@/contexts/inventory-context';
import { AppShell } from './app-shell';
import { ElabInventoryProvider } from '@/hooks/use-elab-inventory';
import { initializeInventoryStore } from '@/store/inventory-store';


export function AppProviders({ children }: { children: ReactNode }) {
    
    useEffect(() => {
        // Initialize the Zustand store on the client side.
        initializeInventoryStore();
    }, []);

    return (
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
            <FirebaseProvider>
                <AuthProvider>
                    <CartProvider>
                        <InventoryProvider>
                           <ElabInventoryProvider>
                               <AppShell>
                                  {children}
                               </AppShell>
                           </ElabInventoryProvider>
                           <Toaster />
                        </InventoryProvider>
                    </CartProvider>
                </AuthProvider>
            </FirebaseProvider>
        </ThemeProvider>
    );
}
