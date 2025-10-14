"use client";

import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import AppShell from '@/components/app-shell';
import { ThemeProvider } from '@/components/theme-provider';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { AuthGuard } from '@/components/auth-guard';
import { usePathname } from 'next/navigation';
import { InventoryProvider } from '@/contexts/inventory-context';
import { CartProvider } from '@/context/cart-context';

// Metadata object cannot be exported from a client component.
// For now, we will comment it out, but a better approach would be to move it
// to a server component or handle it differently if needed.
// export const metadata: Metadata = {
//   title: 'StockFlow',
//   description: 'Inventory control application',
// };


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
                  <AppShell>
                    <ConditionalAuthGuardWrapper>
                      {children}
                    </ConditionalAuthGuardWrapper>
                  </AppShell>
                </InventoryProvider>
                <Toaster />
              </CartProvider>
            </FirebaseClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

// Wrapper component to use usePathname
function ConditionalAuthGuardWrapper({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const publicRoutes = ['/login', '/signup', '/forgot-password'];

    if (publicRoutes.includes(pathname)) {
        return <>{children}</>;
    }

    return (
        <AuthGuard>
            {children}
        </AuthGuard>
    );
}