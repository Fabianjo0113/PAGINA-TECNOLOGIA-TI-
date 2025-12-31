
"use client";

import { AuthProvider } from "@/hooks/use-auth";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "./theme-provider";
import { FirebaseProvider } from "@/firebase/provider";
import { CartProvider } from "@/context/cart-context";
import { useEffect } from "react";
import { initializeInventoryStore } from "@/store/inventory-store";

export function ClientProviders({ children }: { children: React.ReactNode }) {

    useEffect(() => {
        // Initialize the Zustand store with data from the database
        initializeInventoryStore();
    }, []);


    return (
        <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
        >
            <FirebaseProvider>
                <AuthProvider>
                    <CartProvider>
                        {children}
                        <Toaster />
                    </CartProvider>
                </AuthProvider>
            </FirebaseProvider>
        </ThemeProvider>
    );
}
