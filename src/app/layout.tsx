
"use client";

import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import AppShell from '@/components/app-shell';
import { CartProvider } from '@/context/cart-context';
import { usePathname } from 'next/navigation';
import { CartSidePanel } from '@/components/cart-side-panel';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const publicRoutes = ['/login', '/signup', '/forgot-password'];
  const isPublicRoute = publicRoutes.includes(pathname);
  const isHomePage = pathname === '/';

  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=PT+Sans:wght@400;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <CartProvider>
          {isPublicRoute ? (
            children
          ) : isHomePage ? (
            <AppShell>
              {children}
            </AppShell>
          ) : (
            <AppShell>
              {children}
            </AppShell>
          )}
          <CartSidePanel />
        </CartProvider>
        <Toaster />
      </body>
    </html>
  );
}
