
"use client";

import { AuthProvider } from '@/hooks/use-auth';
import { FirebaseProvider } from '@/firebase/provider';
import { ThemeProvider } from './theme-provider';
import { type ReactNode } from 'react';
import { Toaster } from './ui/toaster';
import { CartProvider } from '@/context/cart-context';
import { InventoryProvider } from '@/contexts/inventory-context';
import { AppShell } from './app-shell';
import { ElabInventoryProvider } from '@/hooks/use-elab-inventory';


export function AppProviders({ children }: { children: ReactNode }) {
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
