
"use client";

import React, { type ReactNode, Suspense } from 'react';
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from '@/hooks/use-auth';
import { CartProvider } from '@/context/cart-context';
import { CartSidePanel } from '@/components/cart-side-panel';
import { TooltipProvider } from '@/components/ui/tooltip';
import { LanguageProvider } from '@/context/language-context';
import { ElabInventoryProvider } from '@/hooks/use-elab-inventory';
import { InventoryProvider } from '@/contexts/inventory-context';
import { Loader } from './loader';


export function ClientProviders({ children }: { children: ReactNode }) {
    return (
        <Suspense fallback={<Loader />}>
            <ThemeProvider
                attribute="class"
                defaultTheme="system"
                enableSystem
                disableTransitionOnChange
            >
                <LanguageProvider>
                    <TooltipProvider>
                        <AuthProvider>
                            <InventoryProvider>
                                <ElabInventoryProvider>
                                    <CartProvider>
                                        {children}
                                        <CartSidePanel />
                                        <Toaster />
                                    </CartProvider>
                                </ElabInventoryProvider>
                            </InventoryProvider>
                        </AuthProvider>
                    </TooltipProvider>
                </LanguageProvider>
            </ThemeProvider>
        </Suspense>
    );
}
