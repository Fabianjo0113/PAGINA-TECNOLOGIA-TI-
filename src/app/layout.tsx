
"use client";

import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import AppShell from '@/components/app-shell';
import { ThemeProvider } from '@/components/theme-provider';
import { AuthGuard } from '@/components/auth-guard';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { Loader2 } from 'lucide-react';
import React, { useMemo } from 'react';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { CartProvider } from '@/context/cart-context';

function AppLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const { user, loading } = useAuth();
    
    const publicRoutes = useMemo(() => ['/login', '/signup', '/forgot-password'], []);
    const isPublicRoute = publicRoutes.includes(pathname);

    // E-lab specific layout check
    const isElabLayout = useMemo(() => 
        pathname.startsWith('/elab') || 
        pathname.startsWith('/cart') || 
        pathname.startsWith('/checkout'), 
    [pathname]);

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

    const content = isElabLayout ? (
        <CartProvider>
            {children}
        </CartProvider>
    ) : children;

    return (
        <AuthGuard>
            <AppShell>
                {content}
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
                <AppLayout>
                    {children}
                </AppLayout>
                <Toaster />
            </FirebaseClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
