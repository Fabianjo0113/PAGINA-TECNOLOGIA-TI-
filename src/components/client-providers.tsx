
"use client";

import React, { type ReactNode, Suspense } from 'react';
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from '@/hooks/use-auth';
import { FirebaseProvider } from '@/firebase/provider';
import { CartProvider } from '@/context/cart-context';
import { CartSidePanel } from '@/components/cart-side-panel';
import { TooltipProvider } from '@/components/ui/tooltip';
import { LanguageProvider } from '@/context/language-context';

export function ClientProviders({ children }: { children: ReactNode }) {
    return (
        <Suspense>
            <ThemeProvider
                attribute="class"
                defaultTheme="system"
                enableSystem
                disableTransitionOnChange
            >
                <LanguageProvider>
                    <TooltipProvider>
                        <FirebaseProvider>
                            <AuthProvider>
                                <CartProvider>
                                    {children}
                                    <CartSidePanel />
                                    <Toaster />
                                </CartProvider>
                            </AuthProvider>
                        </FirebaseProvider>
                    </TooltipProvider>
                </LanguageProvider>
            </ThemeProvider>
        </Suspense>
    );
}
