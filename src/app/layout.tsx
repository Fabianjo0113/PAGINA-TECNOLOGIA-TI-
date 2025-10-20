
"use client";

import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import AppShell from '@/components/app-shell';
import { ThemeProvider } from '@/components/theme-provider';
import { AuthGuard } from '@/components/auth-guard';
import { usePathname } from 'next/navigation';
import { InventoryProvider } from '@/contexts/inventory-context';
import { CartProvider } from '@/context/cart-context';
import { useAuth } from '@/hooks/use-auth';
import { Loader2 } from 'lucide-react';
import React, { useMemo } from 'react';
import { FirebaseClientProvider } from '@/firebase/client-provider';

function AppLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const { user, loading } = useAuth(); // useAuth now works because AuthProvider is a parent
    
    const publicRoutes = useMemo(() => ['/login', '/signup', '/forgot-password'], []);
    const isPublicRoute = publicRoutes.includes(pathname);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-background">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
            </div>
        );
    }
    
    if (isPublicRoute) {
        return <>{children}</>;
    }

    return (
        <AuthGuard>
            <AppShell>
                {children}
            </AppShell>
        </AuthGuard>
    );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange
        >
            <FirebaseClientProvider>
                <CartProvider>
                    <InventoryProvider>
                        <AppLayout>
                            {children}
                        </AppLayout>
                    </InventoryProvider>
                </CartProvider>
                <Toaster />
            </FirebaseClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
