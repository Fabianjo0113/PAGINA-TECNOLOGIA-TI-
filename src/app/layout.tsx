
"use client";

import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import AppShell from '@/components/app-shell';
import { CartProvider } from '@/context/cart-context';
import { usePathname } from 'next/navigation';
import { CartSidePanel } from '@/components/cart-side-panel';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { HomePageHeader } from '@/components/home-page-header';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const publicRoutes = ['/login', '/signup', '/forgot-password'];
  const isPublicRoute = publicRoutes.includes(pathname);
  
  // Define routes that should NOT use the main AppShell
  const noShellRoutes = [
    '/curso-induccion',
    '/tutoriales',
    '/presentacion', // Presentation routes have their own headers
    '/', // The main page has a different header
  ];

  const isNoShellRoute = noShellRoutes.some(route => {
    if (route === '/') return pathname === '/';
    return pathname.startsWith(route);
  });
  
  useEffect(() => {
    if (!loading && !user && !isPublicRoute) {
        router.push('/login');
    }
  }, [loading, user, isPublicRoute, router]);
  
  if (loading) {
      return (
          <html lang="es">
              <body className="font-body antialiased">
                  <div className="flex items-center justify-center min-h-screen">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                  </div>
              </body>
          </html>
      );
  }

  const shouldShowAppShell = !isPublicRoute && !isNoShellRoute;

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
          ) : shouldShowAppShell ? (
            <AppShell>{children}</AppShell>
          ) : (
            <>
              {pathname === '/' && <HomePageHeader />}
              <main className="p-4 sm:p-6 md:p-8">{children}</main>
            </>
          )}
          <CartSidePanel />
        </CartProvider>
        <Toaster />
      </body>
    </html>
  );
}
